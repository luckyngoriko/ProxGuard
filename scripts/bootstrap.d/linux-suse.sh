#!/bin/bash
# ProxGuard Bootstrap: SUSE/SLES Provider
set -e

log() { echo -e "\033[1;34m[SUSEProvider]\033[0m $1"; }

# 1. Install Docker
if ! command -v docker &> /dev/null; then
    log "Docker not found. Installing via zypper..."
    zypper refresh
    zypper install -y docker
    systemctl start docker
    systemctl enable docker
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

start_agent "SUSEProvider"
