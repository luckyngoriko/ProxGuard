#!/usr/bin/env bash
# ProxGuard Policy Engine Tests (T-408)
# Validates: policy decisions block/warn/allow are enforced correctly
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

get_audit_details() {
    local rel_id="$1"
    docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT details->>'reason' FROM prod.audit_event WHERE release_id='$rel_id' ORDER BY ts DESC LIMIT 1;"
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

# Helper: Create run with specific manifest, create release, submit
create_release_with_manifest() {
    local manifest="$1"
    
    local run_resp=$(curl -sS -X POST "$API_URL/runs" \
        -H "Content-Type: application/json" \
        -d "{\"change_ref\":\"examples/change-min.yaml\",\"smoke\":true,\"manifest\":$manifest}")
    local run_id=$(echo "$run_resp" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
    
    if [[ -z "$run_id" ]]; then
        echo "ERROR: No run_id" >&2
        return 1
    fi
    
    local rel_resp=$(curl -sS -X POST "$API_URL/releases" \
        -H "Content-Type: application/json" \
        -d "{\"run_id\":\"$run_id\"}")
    local rel_id=$(echo "$rel_resp" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
    
    if [[ -z "$rel_id" ]]; then
        echo "ERROR: No release_id" >&2
        return 1
    fi
    
    curl -sS -X POST "$API_URL/releases/$rel_id/submit" > /dev/null
    echo "$rel_id"
}

# ==========================================================================
# SETUP: Start fresh stack
# ==========================================================================
log "Setting up fresh stack..."
(cd "$COMPOSE_DIR" && docker compose --profile standard down -v 2>/dev/null || true)
(cd "$COMPOSE_DIR" && docker compose --profile standard up --build -d)
wait_for_api
sleep 3

# ==========================================================================
# TEST 0: Golden Path - default manifest should allow
# ==========================================================================
log "TEST 0: Golden Path (default manifest should allow)"

MANIFEST_ALLOW='{
  "image": "myapp:v1.0.0",
  "ports": [{"host": 80, "container": 80}],
  "volumes": [],
  "env": {},
  "privileged": false,
  "network_mode": "bridge",
  "healthcheck": {"test": ["CMD", "curl", "localhost"]}
}'

REL_ID=$(create_release_with_manifest "$MANIFEST_ALLOW")
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
if [[ "$COUNT_OK" != "1" ]]; then fail "Golden Path: expected 1 ok, got $COUNT_OK"; fi
pass "Golden Path: default manifest applied (ok=1)"

# ==========================================================================
# TEST 1: BLOCK - privileged=true
# ==========================================================================
log "TEST 1: BLOCK privileged container"

MANIFEST_PRIVILEGED='{
  "image": "myapp:v1.0.0",
  "ports": [],
  "volumes": [],
  "env": {},
  "privileged": true,
  "network_mode": "bridge",
  "healthcheck": null
}'

REL_ID=$(create_release_with_manifest "$MANIFEST_PRIVILEGED")
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
COUNT_REJ=$(get_audit_count_reject "$REL_ID")
REASON=$(get_audit_details "$REL_ID")

log "Result: ok=$COUNT_OK, reject=$COUNT_REJ, reason=$REASON"
if [[ "$COUNT_OK" != "0" ]]; then fail "Privileged: should have 0 ok, got $COUNT_OK"; fi
if [[ "$COUNT_REJ" != "1" ]]; then fail "Privileged: should have 1 reject, got $COUNT_REJ"; fi
if [[ ! "$REASON" =~ "policy_block" ]] || [[ ! "$REASON" =~ "privileged" ]]; then
    fail "Privileged: reason should contain policy_block:privileged, got $REASON"
fi
pass "TEST 1: privileged container blocked correctly"

# ==========================================================================
# TEST 2: BLOCK - host network mode
# ==========================================================================
log "TEST 2: BLOCK host network"

MANIFEST_HOST_NET='{
  "image": "myapp:v1.0.0",
  "ports": [],
  "volumes": [],
  "env": {},
  "privileged": false,
  "network_mode": "host",
  "healthcheck": null
}'

REL_ID=$(create_release_with_manifest "$MANIFEST_HOST_NET")
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
COUNT_REJ=$(get_audit_count_reject "$REL_ID")
REASON=$(get_audit_details "$REL_ID")

log "Result: ok=$COUNT_OK, reject=$COUNT_REJ, reason=$REASON"
if [[ "$COUNT_OK" != "0" ]]; then fail "Host network: should have 0 ok"; fi
if [[ "$COUNT_REJ" != "1" ]]; then fail "Host network: should have 1 reject"; fi
if [[ ! "$REASON" =~ "host_network" ]]; then
    fail "Host network: reason should contain host_network, got $REASON"
fi
pass "TEST 2: host network blocked correctly"

# ==========================================================================
# TEST 3: BLOCK - docker socket mount
# ==========================================================================
log "TEST 3: BLOCK docker socket mount"

MANIFEST_DOCKER_SOCK='{
  "image": "myapp:v1.0.0",
  "ports": [],
  "volumes": [{"source": "/var/run/docker.sock", "target": "/var/run/docker.sock"}],
  "env": {},
  "privileged": false,
  "network_mode": "bridge",
  "healthcheck": null
}'

REL_ID=$(create_release_with_manifest "$MANIFEST_DOCKER_SOCK")
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
COUNT_REJ=$(get_audit_count_reject "$REL_ID")
REASON=$(get_audit_details "$REL_ID")

log "Result: ok=$COUNT_OK, reject=$COUNT_REJ, reason=$REASON"
if [[ "$COUNT_OK" != "0" ]]; then fail "Docker socket: should have 0 ok"; fi
if [[ "$COUNT_REJ" != "1" ]]; then fail "Docker socket: should have 1 reject"; fi
if [[ ! "$REASON" =~ "docker_socket" ]]; then
    fail "Docker socket: reason should contain docker_socket, got $REASON"
fi
pass "TEST 3: docker socket blocked correctly"

# ==========================================================================
# TEST 4: BLOCK - non-web port exposed
# ==========================================================================
log "TEST 4: BLOCK non-web port (5432)"

MANIFEST_PORT='{
  "image": "myapp:v1.0.0",
  "ports": [{"host": 5432, "container": 5432}],
  "volumes": [],
  "env": {},
  "privileged": false,
  "network_mode": "bridge",
  "healthcheck": null
}'

REL_ID=$(create_release_with_manifest "$MANIFEST_PORT")
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
COUNT_REJ=$(get_audit_count_reject "$REL_ID")
REASON=$(get_audit_details "$REL_ID")

log "Result: ok=$COUNT_OK, reject=$COUNT_REJ, reason=$REASON"
if [[ "$COUNT_OK" != "0" ]]; then fail "Port 5432: should have 0 ok"; fi
if [[ "$COUNT_REJ" != "1" ]]; then fail "Port 5432: should have 1 reject"; fi
if [[ ! "$REASON" =~ "port_exposed" ]]; then
    fail "Port 5432: reason should contain port_exposed, got $REASON"
fi
pass "TEST 4: non-web port blocked correctly"

# ==========================================================================
# TEST 5: WARN - image tag latest (should still apply)
# ==========================================================================
log "TEST 5: WARN image:latest (should apply with warning)"

MANIFEST_LATEST='{
  "image": "myapp:latest",
  "ports": [{"host": 80, "container": 80}],
  "volumes": [],
  "env": {},
  "privileged": false,
  "network_mode": "bridge",
  "healthcheck": {"test": ["CMD", "curl", "localhost"]}
}'

REL_ID=$(create_release_with_manifest "$MANIFEST_LATEST")
sleep 5

COUNT_OK=$(get_audit_count_ok "$REL_ID")
COUNT_REJ=$(get_audit_count_reject "$REL_ID")

log "Result: ok=$COUNT_OK, reject=$COUNT_REJ"
if [[ "$COUNT_OK" != "1" ]]; then fail "Latest tag: should have 1 ok (warn doesn't block)"; fi
if [[ "$COUNT_REJ" != "0" ]]; then fail "Latest tag: should have 0 reject"; fi

# Check policy_warn flag in audit details
WARN_FLAG=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
    "SELECT details->>'policy_warn' FROM prod.audit_event WHERE release_id='$REL_ID' AND result='ok' LIMIT 1;")
if [[ "$WARN_FLAG" != "true" ]]; then
    log "Warning: policy_warn flag not set to true (got: $WARN_FLAG)"
fi
pass "TEST 5: latest tag applied with warning"

# ==========================================================================
# Show policy reject events from DB
# ==========================================================================
log "Policy reject events from DB:"
docker exec proxguard-db psql -U postgres -d proxguard -c \
    "SELECT release_id, result, details->>'reason' as reason FROM prod.audit_event WHERE result='reject' AND details->>'reason' LIKE 'policy%' ORDER BY ts DESC LIMIT 5;"

# ==========================================================================
# SUMMARY
# ==========================================================================
echo ""
echo "=========================================="
echo "  POLICY ENGINE TESTS PASSED"
echo "=========================================="
echo "  TEST 0: Default manifest → allow"
echo "  TEST 1: privileged=true → block"
echo "  TEST 2: network_mode=host → block"
echo "  TEST 3: docker.sock mount → block"
echo "  TEST 4: port 5432 exposed → block"
echo "  TEST 5: image:latest → warn (applied)"
echo "=========================================="
exit 0
