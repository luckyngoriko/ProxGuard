#!/usr/bin/env bash
# ProxGuard Golden Path - End-to-End Validation Script
# Validates Gates 0, 1-2, 3, 5 in sequence
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
API_URL="http://localhost:8081/api/v1"
# T-438: Auth token for protected endpoints
AUTH_TOKEN="test-token-golden-path"
AUTH_HEADER="Authorization: Bearer $AUTH_TOKEN"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

# --- Start Stack ---
log "Starting docker compose..."
(cd "$REPO_ROOT/deploy/dev" && docker compose --profile standard down -v 2>/dev/null || true)
(cd "$REPO_ROOT/deploy/dev" && docker compose --profile standard up --build -d) || fail "docker compose up failed"
sleep 5  # wait for services to be ready

# --- Gate 0: Health Check ---
log "Gate 0: Health Check"
HEALTH=$(curl -sS "$API_URL/health")
STATUS=$(echo "$HEALTH" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$STATUS" != "ok" ]]; then
    fail "Health check failed: $HEALTH"
fi
pass "Health status=ok"

# --- Gate 1-2: Simulation Run + Evidence ---
log "Gate 1-2: Creating simulation run"
RUN_RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
RUN_ID=$(echo "$RUN_RESP" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
RUN_STATUS=$(echo "$RUN_RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

if [[ -z "$RUN_ID" ]]; then
    fail "No run_id in response: $RUN_RESP"
fi
if [[ "$RUN_STATUS" != "passed" ]]; then
    fail "Run status is $RUN_STATUS, expected passed"
fi
pass "Run created: $RUN_ID, status=$RUN_STATUS"

# Verify evidence in DB
EVIDENCE=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
    "SELECT verdict FROM sim.evidence_pack WHERE id='$RUN_ID';")
if [[ "$EVIDENCE" != "passed" ]]; then
    fail "Evidence not found or verdict wrong: $EVIDENCE"
fi
pass "Evidence persisted in sim.evidence_pack"

# --- Gate 3: Release Creation + Submit ---
log "Gate 3: Creating release"
REL_RESP=$(curl -sS -X POST "$API_URL/releases" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"run_id\":\"$RUN_ID\"}")
REL_ID=$(echo "$REL_RESP" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
REL_STATUS=$(echo "$REL_RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

if [[ -z "$REL_ID" ]]; then
    fail "No release_id in response: $REL_RESP"
fi
if [[ "$REL_STATUS" != "created" ]]; then
    fail "Release status is $REL_STATUS, expected created"
fi
pass "Release created: $REL_ID"

log "Gate 3: Submitting release"
SUBMIT_RESP=$(curl -sS -X POST "$API_URL/releases/$REL_ID/submit" -H "$AUTH_HEADER")
SUBMIT_STATUS=$(echo "$SUBMIT_RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$SUBMIT_STATUS" != "submitted" ]]; then
    fail "Submit status is $SUBMIT_STATUS, expected submitted"
fi
pass "Release submitted"

# Verify inbox file
INBOX_CHECK=$(docker exec proxguard-orchestrator sh -c "test -f /inbox/$REL_ID.json && echo OK" || true)
if [[ "$INBOX_CHECK" != "OK" ]]; then
    fail "Inbox file /inbox/$REL_ID.json not found"
fi
pass "Inbox file exists"

# Verify sim.release status
DB_REL_STATUS=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
    "SELECT status FROM sim.release WHERE release_id='$REL_ID';")
if [[ "$DB_REL_STATUS" != "submitted" ]]; then
    fail "sim.release status is $DB_REL_STATUS, expected submitted"
fi
pass "sim.release status=submitted"

# --- Gate 5: Production Consumes Inbox ---
log "Gate 5: Waiting for production to consume inbox..."
sleep 5

AUDIT=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
    "SELECT action,result,release_id FROM prod.audit_event WHERE release_id='$REL_ID' ORDER BY ts DESC LIMIT 1;")
AUDIT_ACTION=$(echo "$AUDIT" | cut -d'|' -f1)
AUDIT_RESULT=$(echo "$AUDIT" | cut -d'|' -f2)
AUDIT_REL=$(echo "$AUDIT" | cut -d'|' -f3)

if [[ "$AUDIT_ACTION" != "apply" || "$AUDIT_RESULT" != "ok" || "$AUDIT_REL" != "$REL_ID" ]]; then
    fail "prod.audit_event mismatch: $AUDIT"
fi
pass "prod.audit_event: action=apply, result=ok, release_id=$REL_ID"

# --- Summary ---
echo ""
echo "=========================================="
echo "  GOLDEN PATH - ALL GATES PASSED"
echo "=========================================="
echo "  RUN_ID:     $RUN_ID"
echo "  REL_ID:     $REL_ID"
echo "=========================================="
exit 0
