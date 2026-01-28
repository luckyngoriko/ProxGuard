#!/usr/bin/env bash
# ProxGuard Integrity Failure Tests (T-407)
# Validates: reject on tampered packages, no apply ok on integrity failures
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_DIR="$REPO_ROOT/deploy/dev"
API_URL="http://localhost:8081/api/v1"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

get_audit_count_ok() {
    local rel_id="$1"
    docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT count(*) FROM prod.audit_event WHERE release_id='$rel_id' AND result='ok';"
}

get_audit_count_reject() {
    local rel_id="$1"
    docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT count(*) FROM prod.audit_event WHERE release_id='$rel_id' AND result='reject';"
}

wait_for_api() {
    local max_attempts=30
    local attempt=0
    while [[ $attempt -lt $max_attempts ]]; do
        if curl -sS --connect-timeout 1 "$API_URL/health" > /dev/null 2>&1; then
            return 0
        fi
        sleep 1
        attempt=$((attempt + 1))
    done
    fail "API not available after $max_attempts seconds"
}

# ==========================================================================
# SETUP: Start fresh stack
# ==========================================================================
log "Setting up fresh stack..."
(cd "$COMPOSE_DIR" && docker compose down -v 2>/dev/null || true)
(cd "$COMPOSE_DIR" && docker compose up --build -d)
wait_for_api

# ==========================================================================
# TEST 0: Golden Path - valid package applies correctly
# ==========================================================================
log "TEST 0: Golden Path (valid package)"

RUN_RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
RUN_ID=$(echo "$RUN_RESP" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$RUN_ID" ]]; then fail "No run_id"; fi

REL_RESP=$(curl -sS -X POST "$API_URL/releases" \
    -H "Content-Type: application/json" \
    -d "{\"run_id\":\"$RUN_ID\"}")
REL_ID=$(echo "$REL_RESP" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$REL_ID" ]]; then fail "No release_id"; fi

curl -sS -X POST "$API_URL/releases/$REL_ID/submit" > /dev/null
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
if [[ "$COUNT_OK" != "1" ]]; then fail "Valid package: expected 1 ok, got $COUNT_OK"; fi
pass "Golden Path valid package applied (ok=1)"

# ==========================================================================
# HELPER: Python-based tampering (more reliable than sed via docker exec)
# ==========================================================================
tamper_verdict() {
    local filename="$1"
    docker exec proxguard-orchestrator python3 -c "
import json
with open('$filename') as f:
    d = json.load(f)
d['manifest']['verdict'] = 'TAMPERED'
with open('$filename', 'w') as f:
    json.dump(d, f, sort_keys=True, indent=2)
"
}

tamper_add_field() {
    local filename="$1"
    docker exec proxguard-orchestrator python3 -c "
import json
with open('$filename') as f:
    d = json.load(f)
d['INJECTED_FIELD'] = 'bad_value'
with open('$filename', 'w') as f:
    json.dump(d, f, sort_keys=True, indent=2)
"
}

tamper_remove_manifest_hash() {
    local filename="$1"
    docker exec proxguard-orchestrator python3 -c "
import json
with open('$filename') as f:
    d = json.load(f)
del d['manifest_hash']
with open('$filename', 'w') as f:
    json.dump(d, f, sort_keys=True, indent=2)
"
}

# ==========================================================================
# HELPER: Create and verify reject
# ==========================================================================
test_reject() {
    local test_name="$1"
    local tamper_func="$2"
    
    log "$test_name: Stopping production..."
    docker stop proxguard-production > /dev/null 2>&1
    sleep 2
    
    log "$test_name: Creating release..."
    local run_resp=$(curl -sS -X POST "$API_URL/runs" \
        -H "Content-Type: application/json" \
        -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
    local run_id=$(echo "$run_resp" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
    
    local rel_resp=$(curl -sS -X POST "$API_URL/releases" \
        -H "Content-Type: application/json" \
        -d "{\"run_id\":\"$run_id\"}")
    local rel_id=$(echo "$rel_resp" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
    
    if [[ -z "$rel_id" ]]; then
        docker start proxguard-production > /dev/null 2>&1
        fail "$test_name: No release_id"
    fi
    
    log "$test_name: Submitting ($rel_id)..."
    curl -sS -X POST "$API_URL/releases/$rel_id/submit" > /dev/null
    sleep 1
    
    local inbox_file="/inbox/$rel_id.json"
    if ! docker exec proxguard-orchestrator test -f "$inbox_file"; then
        docker start proxguard-production > /dev/null 2>&1
        fail "$test_name: Inbox file not found"
    fi
    
    log "$test_name: Tampering..."
    $tamper_func "$inbox_file"
    
    log "$test_name: Starting production..."
    docker start proxguard-production > /dev/null 2>&1
    sleep 8
    
    local count_ok=$(get_audit_count_ok "$rel_id")
    local count_rej=$(get_audit_count_reject "$rel_id")
    
    log "$test_name: Results - ok=$count_ok, reject=$count_rej"
    
    if [[ "$count_ok" != "0" ]]; then
        fail "$test_name: Expected 0 ok, got $count_ok"
    fi
    if [[ "$count_rej" != "1" ]]; then
        fail "$test_name: Expected 1 reject, got $count_rej"
    fi
    
    pass "$test_name: correctly rejected"
}

# ==========================================================================
# TEST 1: manifest_hash mismatch
# ==========================================================================
log "TEST 1: manifest_hash mismatch"
test_reject "manifest_hash_mismatch" "tamper_verdict"

# ==========================================================================
# TEST 2: package_hash mismatch
# ==========================================================================
log "TEST 2: package_hash mismatch"
test_reject "package_hash_mismatch" "tamper_add_field"

# ==========================================================================
# TEST 3: schema_invalid
# ==========================================================================
log "TEST 3: schema_invalid"
test_reject "schema_invalid" "tamper_remove_manifest_hash"

# ==========================================================================
# Show DB evidence
# ==========================================================================
log "Reject events from DB:"
docker exec proxguard-db psql -U postgres -d proxguard -c \
    "SELECT release_id, result, details->>'reason' as reason FROM prod.audit_event WHERE result='reject' ORDER BY ts DESC LIMIT 5;"

# ==========================================================================
# SUMMARY
# ==========================================================================
echo ""
echo "=========================================="
echo "  INTEGRITY FAILURE TESTS PASSED"
echo "=========================================="
echo "  TEST 0: Valid package → ok"
echo "  TEST 1: manifest_hash mismatch → reject"
echo "  TEST 2: package_hash mismatch → reject"
echo "  TEST 3: schema_invalid → reject"
echo "=========================================="
exit 0
