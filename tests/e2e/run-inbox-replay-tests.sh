#!/usr/bin/env bash
# ProxGuard Inbox Replay + Cleanup Tests
# Validates: replay-safety, _processed folder, retention cleanup
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_DIR="$REPO_ROOT/deploy/dev"
API_URL="http://localhost:8081/api/v1"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

cleanup_override() {
    rm -f "$COMPOSE_DIR/docker-compose.override.yml" 2>/dev/null || true
}
trap cleanup_override EXIT

get_audit_count() {
    local rel_id="$1"
    docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT count(*) FROM prod.audit_event WHERE release_id='$rel_id' AND result='ok';"
}

# ==========================================================================
# SETUP: Start fresh stack
# ==========================================================================
log "Setting up fresh stack..."
cleanup_override
(cd "$COMPOSE_DIR" && docker compose down -v 2>/dev/null || true)
(cd "$COMPOSE_DIR" && docker compose up --build -d)
sleep 8

# ==========================================================================
# TEST 1: Apply moves file to _processed/
# ==========================================================================
log "TEST 1: Apply moves file to _processed/"

# Create and submit release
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
pass "Release created: $REL_ID"

# Submit
curl -sS -X POST "$API_URL/releases/$REL_ID/submit" > /dev/null
pass "Release submitted"

# Wait for production to process
sleep 5

# Verify audit event exists
COUNT=$(get_audit_count "$REL_ID")
if [[ "$COUNT" != "1" ]]; then fail "Expected 1 audit event, got $COUNT"; fi
pass "Audit event created"

# Verify file moved to _processed/
INBOX_EXISTS=$(docker exec proxguard-production sh -c "test -f /inbox/$REL_ID.json && echo YES || echo NO")
PROCESSED_EXISTS=$(docker exec proxguard-production sh -c "test -f /inbox/_processed/$REL_ID.json && echo YES || echo NO")

if [[ "$INBOX_EXISTS" == "YES" ]]; then fail "File still in /inbox (should be moved)"; fi
if [[ "$PROCESSED_EXISTS" != "YES" ]]; then fail "File not found in _processed/"; fi
pass "File moved to _processed/$REL_ID.json"

# ==========================================================================
# TEST 2: Re-introduce file = no duplicate, moves to _processed again
# ==========================================================================
log "TEST 2: Replay re-introduced file"

# Copy file back to inbox (simulates replay)
docker exec proxguard-production sh -c "cp /inbox/_processed/$REL_ID.json /inbox/$REL_ID.json"
sleep 5

# Verify still only 1 audit event
COUNT2=$(get_audit_count "$REL_ID")
if [[ "$COUNT2" != "1" ]]; then fail "Replay created duplicate: expected 1, got $COUNT2"; fi
pass "Replay: no duplicate audit event"

# Verify file moved again
INBOX_EXISTS2=$(docker exec proxguard-production sh -c "test -f /inbox/$REL_ID.json && echo YES || echo NO")
if [[ "$INBOX_EXISTS2" == "YES" ]]; then fail "Replayed file still in /inbox"; fi
pass "Replayed file cleaned up from inbox"

# ==========================================================================
# TEST 3: Retention cleanup (touch old file, verify deletion)
# ==========================================================================
log "TEST 3: Retention cleanup"

# Create an old file in _processed with timestamp > RETENTION_DAYS ago
OLD_REL="rel_old_test_file"
docker exec proxguard-production sh -c "echo '{}' > /inbox/_processed/$OLD_REL.json"
# Set modification time to 30 days ago
docker exec proxguard-production sh -c "touch -d '30 days ago' /inbox/_processed/$OLD_REL.json"

OLD_EXISTS_BEFORE=$(docker exec proxguard-production sh -c "test -f /inbox/_processed/$OLD_REL.json && echo YES || echo NO")
if [[ "$OLD_EXISTS_BEFORE" != "YES" ]]; then fail "Could not create old test file"; fi
pass "Created old test file (30 days ago)"

# Wait for next poll cycle + cleanup
sleep 5

OLD_EXISTS_AFTER=$(docker exec proxguard-production sh -c "test -f /inbox/_processed/$OLD_REL.json && echo YES || echo NO")
if [[ "$OLD_EXISTS_AFTER" == "YES" ]]; then fail "Old file not cleaned up by retention policy"; fi
pass "Retention cleanup: old file deleted"

# ==========================================================================
# SUMMARY
# ==========================================================================
echo ""
echo "=========================================="
echo "  INBOX REPLAY + CLEANUP TESTS PASSED"
echo "=========================================="
echo "  REL_ID:      $REL_ID"
echo "  TEST 1:      Apply moves to _processed/"
echo "  TEST 2:      Replay = no duplicate"
echo "  TEST 3:      Retention cleanup works"
echo "=========================================="
exit 0
