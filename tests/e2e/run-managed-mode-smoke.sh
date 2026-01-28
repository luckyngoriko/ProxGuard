#!/usr/bin/env bash
# ProxGuard Managed Mode Smoke Test (T-410)
# Validates: Agent can start production runtime and runtime works
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_DIR="$REPO_ROOT/deploy/dev"
API_URL="http://localhost:8081/api/v1"
AGENT_URL="http://localhost:8084"
AUTH_HEADER="Authorization: Bearer dev-token"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

wait_for_service() {
    local url="$1"
    local name="$2"
    local max_attempts=30
    local attempt=0
    while [[ $attempt -lt $max_attempts ]]; do
        if curl -sS --connect-timeout 1 "$url" > /dev/null 2>&1; then
            return 0
        fi
        sleep 1
        attempt=$((attempt + 1))
    done
    fail "$name not available after $max_attempts seconds"
}

get_audit_count() {
    local rel_id="$1"
    docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT count(*) FROM prod.audit_event WHERE release_id='$rel_id' AND result='ok';"
}

# ==========================================================================
# SETUP
# ==========================================================================
log "Setting up managed stack..."
# Ensure default stack is down
(cd "$COMPOSE_DIR" && docker compose --profile standard down -v 2>/dev/null || true)
(cd "$COMPOSE_DIR" && docker compose --profile managed down -v 2>/dev/null || true)

# Build standard production image (needed by Agent)
log "Building production image..."
(cd "$COMPOSE_DIR" && docker compose --profile standard build production)

# Start managed stack
log "Starting managed profile..."
(cd "$COMPOSE_DIR" && docker compose --profile managed up --build -d)

log "Waiting for services..."
wait_for_service "$API_URL/health" "Orchestrator"
wait_for_service "$AGENT_URL/health" "Agent"

# ==========================================================================
# VERIFY AGENT STATE
# ==========================================================================
log "Verifying Agent status..."
STATUS=$(curl -sS "$AGENT_URL/status")
log "Agent Status: $STATUS"

# Check if runtime container is running (it should be auto-started by agent)
RUNTIME_STATUS=$(echo "$STATUS" | grep -o '"container_status":"[^"]*"' | cut -d'"' -f4)
if [[ "$RUNTIME_STATUS" != "running" ]]; then
    log "Runtime not running (status=$RUNTIME_STATUS). Triggering restart..."
    curl -sS -X POST "$AGENT_URL/restart"
    sleep 5
    STATUS=$(curl -sS "$AGENT_URL/status")
    RUNTIME_STATUS=$(echo "$STATUS" | grep -o '"container_status":"[^"]*"' | cut -d'"' -f4)
    if [[ "$RUNTIME_STATUS" != "running" ]]; then
        fail "Runtime failed to start via Agent"
    fi
fi
pass "Agent is managing runtime container (proxguard-production-managed)"

# ==========================================================================
# VERIFY PROFILES ISOLATION
# ==========================================================================
log "Verifying standard production is NOT running..."
if docker ps --format '{{.Names}}' | grep -q "^proxguard-production$"; then
    fail "Standard production service is running! Profiles isolation failed."
fi
pass "Standard production service is NOT running (good)"

# Verify managed runtime is still up
STATUS=$(curl -sS "$AGENT_URL/status")
RUNTIME_STATUS=$(echo "$STATUS" | grep -o '"container_status":"[^"]*"' | cut -d'"' -f4)
if [[ "$RUNTIME_STATUS" != "running" ]]; then
    fail "Managed runtime died?"
fi
pass "Managed runtime active and isolated"

# ==========================================================================
# RUN GOLDEN PATH (via Managed Runtime)
# ==========================================================================
log "Running Golden Path via Managed Runtime..."

# 1. Create Run
RUN_RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "$AUTH_HEADER" \
    -H "Content-Type: application/json" \
    -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
RUN_ID=$(echo "$RUN_RESP" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$RUN_ID" ]]; then fail "No run_id"; fi
log "Run created: $RUN_ID"

# 2. Create Release
REL_RESP=$(curl -sS -X POST "$API_URL/releases" \
    -H "$AUTH_HEADER" \
    -H "Content-Type: application/json" \
    -d "{\"run_id\":\"$RUN_ID\"}")
REL_ID=$(echo "$REL_RESP" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$REL_ID" ]]; then fail "No release_id"; fi
log "Release created: $REL_ID"

# 3. Submit Release
curl -sS -X POST -H "$AUTH_HEADER" "$API_URL/releases/$REL_ID/submit" > /dev/null
log "Release submitted"

# 4. Wait for processing (by managed runtime)
sleep 5

# 5. Verify Audit Event
COUNT=$(get_audit_count "$REL_ID")
if [[ "$COUNT" != "1" ]]; then 
    fail "Golden Path failed: audit event count=$COUNT (expected 1)"
fi
pass "Managed Runtime processed the release successfully"

# ==========================================================================
# CLEANUP
# ==========================================================================
# Tear down managed stack
(cd "$COMPOSE_DIR" && docker compose --profile managed down -v 2>/dev/null || true)

echo ""
echo "=========================================="
echo "  MANAGED MODE SMOKE TEST PASSED"
echo "=========================================="
exit 0
