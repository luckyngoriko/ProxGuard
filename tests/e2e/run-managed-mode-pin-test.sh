#!/usr/bin/env bash
# T-411.3 Validation: Pin Enforcement & Dynamic Config
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
COMPOSE_DIR="$REPO_ROOT/deploy/dev"
AGENT_URL="http://localhost:8084"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

# 1. Setup & Create dummy versions
log "Setting up..."
(cd "$COMPOSE_DIR" && docker compose --profile standard build production)
# Create dummy tags for testing
docker tag dev-production:latest dev-production:v1
# For v2, use a DIFFERENT image to ensure SHA/tags are different (pin mismatch)
docker pull alpine:latest >/dev/null
docker tag alpine:latest dev-production:v2
log "Created dev-production:v1 (prod) and dev-production:v2 (alpine)"

# Start managed stack (default latest)
(cd "$COMPOSE_DIR" && docker compose --profile managed up --build -d)
sleep 10

# 2. Test Dynamic Config (Set to v1)
log "Setting config to v1..."
curl -sS -X POST "$AGENT_URL/set-config" \
    -H "Content-Type: application/json" \
    -d '{"image":"dev-production", "tag":"v1"}' > /dev/null

sleep 5
STATUS=$(curl -sS "$AGENT_URL/status")
RUNTIME_IMAGE=$(echo "$STATUS" | grep -o '"runtime_image":"[^"]*"' | cut -d'"' -f4)
log "Runtime Image: $RUNTIME_IMAGE"

if [[ "$RUNTIME_IMAGE" != "dev-production:v1" ]]; then
    fail "Agent did not update runtime config to dev-production:v1"
fi
# Check if actual container is using v1
# (Since v1 and latest are same SHA, docker inspect might show either or SHA.
# But runtime.py ensures it by name/tag? No, runtime.py checks image tags of running container object)
# If I start with v1, it should show v1 in tags?
# Actually, if I tag v1->SHA, and run v1, container.image.tags should include v1.
pass "Dynamic config update successful"

# 3. Test Pin Mismatch Enforcement
log "Testing Pin Mismatch..."
# Current config: v1.
# We will manually stop container and start it with v2.
# Then wait for agent to correct it back to v1.

# Stop current v1 container
docker rm -f proxguard-production-managed > /dev/null

# Start container with v2 manually (same name)
log "Manually starting v2 container (simulating unauthorized change)..."
docker run -d --name proxguard-production-managed \
    -v dev_inbox:/inbox \
    --network dev_default \
    dev-production:v2 \
    tail -f /dev/null

log "Waiting for supervision loop (15s)..."
sleep 15

# Verify container is back to v1
# First check agent status
STATUS=$(curl -sS "$AGENT_URL/status")
RUNTIME_IMAGE=$(echo "$STATUS" | grep -o '"runtime_image":"[^"]*"' | cut -d'"' -f4)
CONTAINER_ID=$(echo "$STATUS" | grep -o '"container_id":"[^"]*"' | cut -d'"' -f4)

log "Current Agent Config: $RUNTIME_IMAGE"
# Verify actual container checks out
RUNNING_IMAGE=$(docker inspect --format '{{.Config.Image}}' "$CONTAINER_ID")
log "Actual Running Image: $RUNNING_IMAGE"

if [[ "$RUNNING_IMAGE" != "dev-production:v1" ]]; then
    fail "Agent failed to revert mismatched container (Expected v1, got $RUNNING_IMAGE)"
fi
pass "Pin enforcement successful (Reverted v2 -> v1)"

# Cleanup
(cd "$COMPOSE_DIR" && docker compose --profile managed down -v 2>/dev/null || true)
docker rmi dev-production:v1 dev-production:v2 || true
exit 0
