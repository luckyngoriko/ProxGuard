#!/bin/bash
# ProxGuard Bootstrap: RHEL/CentOS/Fedora Provider
set -e

log() { echo -e "\033[1;34m[RHELProvider]\033[0m $1"; }

# 1. Install Docker
if ! command -v docker &> /dev/null; then
    log "Docker not found. Installing via dnf/yum..."
    
    # Use dnf-plugins-core
    if command -v dnf &> /dev/null; then
        manager="dnf"
    else
        manager="yum"
    fi
    
    $manager install -y dnf-plugins-core
    
    # Configure repo
    # Check for CentOS vs RHEL vs Fedora
    . /etc/os-release
    
    url_base="https://download.docker.com/linux/centos/docker-ce.repo"
    if [[ "$ID" == "fedora" ]]; then
       url_base="https://download.docker.com/linux/fedora/docker-ce.repo"
    elif [[ "$ID" == "rhel" ]]; then
       url_base="https://download.docker.com/linux/rhel/docker-ce.repo"
    fi
    
    $manager config-manager --add-repo $url_base
    $manager install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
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

start_agent "RHELProvider"
