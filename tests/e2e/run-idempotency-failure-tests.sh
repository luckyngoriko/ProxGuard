#!/usr/bin/env bash
# ProxGuard Idempotency + Failure Injection Tests
# Validates crash-safety: restart during apply must not cause duplicates
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_DIR="$REPO_ROOT/deploy/dev"
API_URL="http://localhost:8081/api/v1"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

cleanup_env() {
    # Remove failure injection env vars from docker-compose override
    rm -f "$COMPOSE_DIR/docker-compose.override.yml" 2>/dev/null || true
}

set_fail_mode() {
    local mode="$1"
    if [[ "$mode" == "none" ]]; then
        cleanup_env
    else
        cat > "$COMPOSE_DIR/docker-compose.override.yml" <<EOF
services:
  production:
    environment:
      - $mode=1
EOF
    fi
}

get_audit_count() {
    local rel_id="$1"
    docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT count(*) FROM prod.audit_event WHERE release_id='$rel_id' AND result='ok';"
}

# --- Cleanup on exit ---
trap cleanup_env EXIT

# ==========================================================================
# TEST 1: Baseline - Golden Path must work
# ==========================================================================
log "TEST 1: Baseline Golden Path"
cleanup_env
(cd "$COMPOSE_DIR" && docker compose down -v 2>/dev/null || true)
(cd "$COMPOSE_DIR" && docker compose up --build -d)
sleep 8

# Create a run and release
RUN_RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
RUN_ID=$(echo "$RUN_RESP" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$RUN_ID" ]]; then fail "No run_id in response"; fi
pass "Run created: $RUN_ID"

REL_RESP=$(curl -sS -X POST "$API_URL/releases" \
    -H "Content-Type: application/json" \
    -d "{\"run_id\":\"$RUN_ID\"}")
REL_ID=$(echo "$REL_RESP" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$REL_ID" ]]; then fail "No release_id in response"; fi
pass "Release created: $REL_ID"

# Submit
curl -sS -X POST "$API_URL/releases/$REL_ID/submit" > /dev/null
pass "Release submitted"

# Wait for production to consume
sleep 5
COUNT=$(get_audit_count "$REL_ID")
if [[ "$COUNT" != "1" ]]; then fail "Expected 1 audit event, got $COUNT"; fi
pass "Baseline: exactly 1 audit event for $REL_ID"

# ==========================================================================
# TEST 2: Restart safety - restart production, verify no duplicates
# ==========================================================================
log "TEST 2: Restart Safety"
docker restart proxguard-production
sleep 5

COUNT=$(get_audit_count "$REL_ID")
if [[ "$COUNT" != "1" ]]; then fail "After restart: expected 1 audit event, got $COUNT"; fi
pass "Restart safety: still exactly 1 audit event after restart"

# ==========================================================================
# TEST 3: Failure injection - PROD_FAIL_AFTER_DB
# This tests: crash AFTER DB write but before marking complete
# Result: DB row exists, replay should skip (not create duplicate)
# ==========================================================================
log "TEST 3: Failure Injection - PROD_FAIL_AFTER_DB"

# Create new release
RUN_RESP2=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
RUN_ID2=$(echo "$RUN_RESP2" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$RUN_ID2" ]]; then fail "No run_id"; fi

REL_RESP2=$(curl -sS -X POST "$API_URL/releases" \
    -H "Content-Type: application/json" \
    -d "{\"run_id\":\"$RUN_ID2\"}")
REL_ID2=$(echo "$REL_RESP2" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$REL_ID2" ]]; then fail "No release_id"; fi
pass "New release created: $REL_ID2"

# Enable failure mode BEFORE submitting
set_fail_mode "PROD_FAIL_AFTER_DB"
(cd "$COMPOSE_DIR" && docker compose up -d production --force-recreate) > /dev/null 2>&1
sleep 3

# Submit - production will crash after DB write
curl -sS -X POST "$API_URL/releases/$REL_ID2/submit" > /dev/null
pass "Release submitted with FAIL_AFTER_DB enabled"

# Wait for crash + potential restart
sleep 5

# Check: should have exactly 1 audit event (written before crash)
COUNT2=$(get_audit_count "$REL_ID2")
log "Audit count after crash: $COUNT2"

# Disable failure mode and restart
set_fail_mode "none"
(cd "$COMPOSE_DIR" && docker compose up -d production --force-recreate) > /dev/null 2>&1
sleep 5

# Verify no duplicate after clean restart
COUNT2_AFTER=$(get_audit_count "$REL_ID2")
if [[ "$COUNT2_AFTER" != "1" ]]; then 
    fail "After crash recovery: expected 1 audit event, got $COUNT2_AFTER (duplicate detected!)"; 
fi
pass "Crash recovery: exactly 1 audit event for $REL_ID2 (no duplicates)"

# ==========================================================================
# SUMMARY
# ==========================================================================
echo ""
echo "=========================================="
echo "  IDEMPOTENCY + FAILURE TESTS PASSED"
echo "=========================================="
echo "  REL_ID_1:   $REL_ID (baseline + restart)"
echo "  REL_ID_2:   $REL_ID2 (crash + recovery)"
echo "=========================================="
exit 0
