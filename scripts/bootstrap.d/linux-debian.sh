#!/bin/bash
# ProxGuard Bootstrap: Debian/Ubuntu Provider
set -e

log() { echo -e "\033[1;34m[DebianProvider]\033[0m $1"; }

# 1. Install Docker
if ! command -v docker &> /dev/null; then
    log "Docker not found. Installing via apt..."
    apt-get update
    apt-get install -y ca-certificates curl gnupg
    install -m 0755 -d /etc/apt/keyrings
    if [[ ! -f /etc/apt/keyrings/docker.gpg ]]; then
        curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
        chmod a+r /etc/apt/keyrings/docker.gpg
    fi
    
    # Detect distro for repo
    # CAUTION: This assumes Ubuntu-like. For Debian proper, URL is different.
    # We should detect ID from /etc/os-release to be safe.
    . /etc/os-release
    if [[ "$ID" == "debian" ]]; then
       REPO_URL="https://download.docker.com/linux/debian"
    else
       REPO_URL="https://download.docker.com/linux/ubuntu"
    fi

    echo \
      "deb [arch=\"$(dpkg --print-architecture)\" signed-by=/etc/apt/keyrings/docker.gpg] $REPO_URL \
      $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
      tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    log "Docker installed."
else
    log "Docker already installed."
fi

# Load Common Logic
SCRIPT_DIR="$(dirname "${BASH_SOURCE[0]}")"
if [[ -f "$SCRIPT_DIR/common.sh" ]]; then
    . "$SCRIPT_DIR/common.sh"
else
    echo "Error: common.sh not found in $SCRIPT_DIR"
    exit 1
fi

start_agent "DebianProvider"
