#!/bin/bash
# ProxGuard Managed Mode Bootstrap (Ubuntu)
# Usage: sudo ./bootstrap-ubuntu.sh
set -e

# Configuration (defaults)
PROD_IMAGE="${PROD_IMAGE:-proxguard/production}"
PROD_TAG="${PROD_TAG:-latest}"
INBOX_PATH="/opt/proxguard/inbox"
AGENT_PORT=8084

log() { echo -e "\033[1;34m[ProxGuard]\033[0m $1"; }
error() { echo -e "\033[1;31m[ERROR]\033[0m $1"; exit 1; }

# 1. Check Root
if [[ $EUID -ne 0 ]]; then
   error "This script must be run as root"
fi

# 2. Install Docker if missing
if ! command -v docker &> /dev/null; then
    log "Docker not found. Installing..."
    apt-get update
    apt-get install -y ca-certificates curl gnupg
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    echo \
      "deb [arch=\"$(dpkg --print-architecture)\" signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
      tee /etc/apt/sources.list.d/docker.list > /dev/null
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    log "Docker installed successfully."
else
    log "Docker already installed."
fi

# 3. Setup Directories & Volumes
log "Setting up directories..."
mkdir -p "$INBOX_PATH"
chmod 755 "$INBOX_PATH"

# Ensure docker volume if using named volume?
# For simplistic bootstrap, we can use bind mount or named volume.
# Agent expects `inbox_path` to be passed.
# In `runtime.py`, it mounts `self.inbox_path` to `/inbox`.
# If `self.inbox_path` is an absolute path, it binds it.
# If it is a name, it uses named volume.
# For simplicity on VPS, bind mount at `/opt/proxguard/inbox` is easier to inspect.
# We'll use bind mount.

# 4. Start Agent
log "Starting ProxGuard Agent..."

# Stop existing if any
if docker ps -a --format '{{.Names}}' | grep -q "^proxguard-agent$"; then
    log "Stopping existing agent..."
    docker rm -f proxguard-agent
fi

# Pull images
log "Pulling images..."
# Note: In real prod, these would be authenticated pulls from private registry.
# Here we assume public or logged in.
docker pull "$PROD_IMAGE:$PROD_TAG" || log "Warning: Failed to pull production image (maybe local?)"
docker pull proxguard/agent:latest || log "Warning: Failed to pull agent image (using local if available)"

# Run Agent
# Agent needs:
# - /var/run/docker.sock (to manage runtime)
# - /opt/proxguard/inbox (to mount into runtime)
# - PORT 8084
docker run -d \
    --name proxguard-agent \
    --restart unless-stopped \
    -v /var/run/docker.sock:/var/run/docker.sock \
    -v "$INBOX_PATH":/inbox \
    -e PROD_IMAGE="$PROD_IMAGE" \
    -e PROD_TAG="$PROD_TAG" \
    -e INBOX_PATH="/inbox" \
    -e PROD_CONTAINER_NAME="proxguard-production-managed" \
    -p "$AGENT_PORT":8084 \
    proxguard/agent:latest

# Wait for health
log "Waiting for Agent health..."
sleep 5
start_ts=$(date +%s)
while true; do
    if curl -s "http://localhost:$AGENT_PORT/health" | grep -q "ok"; then
        log "Agent is healthy."
        break
    fi
    now_ts=$(date +%s)
    if [[ $((now_ts - start_ts)) -gt 30 ]]; then
        error "Agent failed to become healthy in 30s. Check logs: docker logs proxguard-agent"
    fi
    sleep 2
done

log "Bootstrap Complete!"
log "Inbox location: $INBOX_PATH"
log "Agent API: http://localhost:$AGENT_PORT"
