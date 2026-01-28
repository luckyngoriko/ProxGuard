#!/usr/bin/env bash
# T-411.3 Validation: Restart & Auto-Recovery
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_DIR="$REPO_ROOT/deploy/dev"
AGENT_URL="http://localhost:8084"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

# 1. Setup
log "Starting managed stack..."
(cd "$COMPOSE_DIR" && docker compose --profile standard build production)
(cd "$COMPOSE_DIR" && docker compose --profile managed up --build -d)
sleep 10 # wait for agent and runtime

# 2. Get initial Container ID
STATUS=$(curl -sS "$AGENT_URL/status")
ID1=$(echo "$STATUS" | grep -o '"container_id":"[^"]*"' | cut -d'"' -f4)
log "Initial Runtime ID: $ID1"
if [[ -z "$ID1" || "$ID1" == "null" ]]; then fail "Runtime not running"; fi

# 3. Test Manual Restart via API
log "Triggering /restart..."
curl -sS -X POST "$AGENT_URL/restart" > /dev/null
sleep 5
STATUS=$(curl -sS "$AGENT_URL/status")
ID2=$(echo "$STATUS" | grep -o '"container_id":"[^"]*"' | cut -d'"' -f4)
log "New Runtime ID: $ID2"

if [[ "$ID1" == "$ID2" ]]; then fail "Container did not change after restart"; fi
pass "Manual restart valid"

# 4. Test Auto-Recovery (Kill container)
log "Killing runtime container $ID2..."
docker kill "$ID2" > /dev/null || true
log "Waiting for Agent supervision loop (15s)..."
sleep 15

# Verify new container started
STATUS=$(curl -sS "$AGENT_URL/status")
NEW_ID=$(echo "$STATUS" | grep -o '"container_id":"[^"]*"' | cut -d'"' -f4)
CUR_STATUS=$(echo "$STATUS" | grep -o '"container_status":"[^"]*"' | cut -d'"' -f4)

log "Status after recovery: $CUR_STATUS, ID: $NEW_ID"
if [[ "$CUR_STATUS" != "running" ]]; then
    fail "Runtime did not auto-recover. Status: $CUR_STATUS"
fi
if [[ "$NEW_ID" == "$ID2" ]]; then
    fail "Container ID didn't change (restart failed?)"
fi
pass "Auto-recovery successful"

# Cleanup
(cd "$COMPOSE_DIR" && docker compose --profile managed down -v 2>/dev/null || true)
exit 0
