#!/bin/bash
# ProxGuard Managed Mode Universal Bootstrap
# Usage: sudo ./bootstrap.sh [options]
set -e

# ==============================================================================
# Configuration
# ==============================================================================
export PROD_IMAGE="${PROD_IMAGE:-proxguard/production}"
export PROD_TAG="${PROD_TAG:-latest}"
export INBOX_PATH="${INBOX_PATH:-/opt/proxguard/inbox}"
export AGENT_PORT="${AGENT_PORT:-8084}"
export DRY_RUN="${DRY_RUN:-false}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROVIDER_DIR="$SCRIPT_DIR/bootstrap.d"

# ==============================================================================
# Logging & Utilities
# ==============================================================================
log() { echo -e "\033[1;34m[ProxGuard]\033[0m $1" >&2; }
warn() { echo -e "\033[1;33m[WARN]\033[0m $1" >&2; }
error() { echo -e "\033[1;31m[ERROR]\033[0m $1" >&2; exit 1; }

# ==============================================================================
# OS Detection
# ==============================================================================
detect_os() {
    local os=$(uname -s | tr '[:upper:]' '[:lower:]')
    local distro=""

    case "$os" in
        linux)
            if [[ -f /etc/os-release ]]; then
                . /etc/os-release
                distro="$ID"
                # Check ID_LIKE for derivatives
                if [[ "$distro" == "" && "$ID_LIKE" != "" ]]; then
                     distro="$ID_LIKE"
                fi
            else
                error "Cannot detect Linux distribution (/etc/os-release missing)"
            fi
            
            log "Detected Linux ($distro)"
            
            # Map distro to provider
            case "$distro" in
                *debian*|*ubuntu*|*pop*|*mint*)
                    echo "linux-debian.sh"
                    ;;
                *rhel*|*centos*|*fedora*|*rocky*|*almalinux*)
                    echo "linux-rhel.sh"
                    ;;
                *suse*|*sles*)
                    echo "linux-suse.sh"
                    ;;
                *)
                    error "Unsupported Linux distribution: $distro. Contact support."
                    ;;
            esac
            ;;
        darwin)
            log "Detected macOS"
            echo "macos.sh"
            ;;
        msys*|cygwin*|mingw*)
            log "Detected Windows Environment"
            echo "windows-wsl2.ps1" # Hint only, cannot execute ps1 directly smoothly usually
            ;;
        *)
            error "Unsupported OS: $os"
            ;;
    esac
}

# ==============================================================================
# Main
# ==============================================================================
main() {
    log "Starting ProxGuard Managed Mode Bootstrap..."
    
    # 1. Detect Provider
    local provider_script=$(detect_os)
    local provider_path="$PROVIDER_DIR/$provider_script"
    
    # Special handling for Windows/PS1
    if [[ "$provider_script" == *.ps1 ]]; then
        log "Please run the PowerShell script directly: $provider_path"
        exit 0
    fi

    if [[ ! -f "$provider_path" ]]; then
        error "Provider module not found: $provider_path"
    fi
    
    log "Selected provider: $provider_script"
    
    # 2. Check Root (Linux/Mac mostly requires sudo)
    if [[ "$provider_script" != "macos.sh" && $EUID -ne 0 ]]; then
        if [[ "$BOOTSTRAP_SKIP_ROOT" == "true" ]]; then
            warn "Running as non-root (BOOTSTRAP_SKIP_ROOT=true). Ensure you have permissions."
        else
            error "This script must be run as root (sudo ./bootstrap.sh)"
        fi
    fi

    # 3. Source Execution
    # We execute the script. The script should be standalone executable or sourced?
    # Requirement: "OS Provider Modules... Each provider MUST implement..."
    # If we implement them as scripts that perform the actions when executed, that's simplest.
    
    chmod +x "$provider_path"
    "$provider_path"
    
    log "Bootstrap finished successfully."
}

main "$@"
