#!/bin/bash
# ProxGuard Bootstrap: macOS Provider (Dev Only)
set -e

log() { echo -e "\033[1;34m[MacOSProvider]\033[0m $1"; }

# 1. Check Docker Desktop
if ! command -v docker &> /dev/null; then
    log "Docker not found."
    echo "Please install Docker Desktop for Mac: https://docs.docker.com/desktop/install/mac-install/"
    exit 1
fi

if ! docker info > /dev/null 2>&1; then
    log "Docker is installed but not running."
    echo "Please start Docker Desktop and try again."
    exit 1
fi

log "Docker is available."

# Override INBOX_PATH for macOS (avoid root requirement)
if [[ $EUID -ne 0 ]]; then
    export INBOX_PATH="${HOME}/.proxguard/inbox"
    log "Running as user. Using inbox: $INBOX_PATH"
else
    log "Running as root. Using inbox: $INBOX_PATH"
fi

# Load Common Logic
SCRIPT_DIR="$(dirname "${BASH_SOURCE[0]}")"
if [[ -f "$SCRIPT_DIR/common.sh" ]]; then
    . "$SCRIPT_DIR/common.sh"
else
    echo "Error: common.sh not found in $SCRIPT_DIR"
    exit 1
fi

start_agent "MacOSProvider"
