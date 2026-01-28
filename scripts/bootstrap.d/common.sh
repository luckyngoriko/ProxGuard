#!/bin/bash
# Common logic for bootstrap providers

start_agent() {
    local provider_log_prefix="$1"
    log() { echo -e "\033[1;34m[$provider_log_prefix]\033[0m $1"; }

    # Setup directories
    log "Setting up directories at $INBOX_PATH..."
    mkdir -p "$INBOX_PATH"
    chmod 755 "$INBOX_PATH"

    # Start Agent
    log "Starting Agent..."
    if docker ps -a --format '{{.Names}}' | grep -q "^proxguard-agent$"; then
        log "Stopping existing agent..."
        docker rm -f proxguard-agent
    fi

    # Pull images
    log "Pulling images..."
    AGENT_IMAGE="${AGENT_IMAGE:-proxguard/agent:latest}"
    docker pull "$PROD_IMAGE:$PROD_TAG" || log "Warning: Failed to pull production image (maybe local?)"
    docker pull "$AGENT_IMAGE" || log "Warning: Failed to pull agent image (using local if available)"

    docker run -d \
        --name proxguard-agent \
        --restart unless-stopped \
        --privileged \
        -v /var/run/docker.sock:/var/run/docker.sock \
        -v "$INBOX_PATH":/inbox \
        -e PROD_IMAGE="$PROD_IMAGE" \
        -e PROD_TAG="$PROD_TAG" \
        -e INBOX_PATH="/inbox" \
        -e PROD_CONTAINER_NAME="proxguard-production-managed" \
        -p "$AGENT_PORT":8084 \
        "$AGENT_IMAGE"

    # Verify
    log "Waiting for Agent health..."
    sleep 5
    # Retry loop for 30s
    for i in {1..15}; do
        if curl -s "http://localhost:$AGENT_PORT/health" | grep -q '"runtime_up": true'; then
            log "Agent and Runtime are healthy."
            return 0
        fi
        log "Waiting for runtime..."
        sleep 2
    done
    
    log "Warning: Agent health check timeout. Runtime might be starting or failed."
    log "Check logs: docker logs proxguard-agent"
}
