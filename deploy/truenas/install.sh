#!/bin/bash
# ProxGuard TrueNAS Installer
# One-command install for TrueNAS SCALE
#
# Usage:
#   curl -sSL https://get.proxguard.io/truenas | bash
#   OR
#   ./install.sh

set -e

INSTALL_DIR="${INSTALL_DIR:-/mnt/tank/proxguard}"
POOL="${POOL:-tank}"

echo "🛡️ ProxGuard TrueNAS Installer"
echo "================================"
echo ""

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "❌ Docker not found. Install Docker first."; exit 1; }
command -v docker compose >/dev/null 2>&1 || { echo "❌ Docker Compose not found."; exit 1; }

echo "✓ Docker found"
echo "✓ Docker Compose found"
echo ""

# Create datasets
echo "📁 Creating TrueNAS datasets..."
mkdir -p "${INSTALL_DIR}/data"
mkdir -p "${INSTALL_DIR}/certs"
mkdir -p "${INSTALL_DIR}/config"

# Download compose files
echo "📥 Downloading ProxGuard..."
curl -sSL -o "${INSTALL_DIR}/config/docker-compose.yaml" \
    https://raw.githubusercontent.com/proxguard/proxguard/main/deploy/truenas/docker-compose.yaml

curl -sSL -o "${INSTALL_DIR}/config/.env.example" \
    https://raw.githubusercontent.com/proxguard/proxguard/main/deploy/truenas/.env.example

# Generate secrets if .env doesn't exist
if [ ! -f "${INSTALL_DIR}/config/.env" ]; then
    echo "🔐 Generating configuration..."
    cp "${INSTALL_DIR}/config/.env.example" "${INSTALL_DIR}/config/.env"
    
    # Generate JWT secret
    JWT_SECRET=$(openssl rand -hex 32)
    sed -i "s/JWT_SECRET=change_me_to_random_string/JWT_SECRET=${JWT_SECRET}/" "${INSTALL_DIR}/config/.env"
    
    echo ""
    echo "⚠️  IMPORTANT: Edit ${INSTALL_DIR}/config/.env before starting!"
    echo "   - Set DOMAIN to your domain"
    echo "   - Set ACME_EMAIL for TLS certificates"
    echo ""
fi

# Update volume paths in compose
sed -i "s|/mnt/tank/proxguard|${INSTALL_DIR}|g" "${INSTALL_DIR}/config/docker-compose.yaml"

echo ""
echo "✅ ProxGuard installed to ${INSTALL_DIR}"
echo ""
echo "Next steps:"
echo "  1. Edit ${INSTALL_DIR}/config/.env"
echo "  2. cd ${INSTALL_DIR}/config"
echo "  3. docker compose up -d"
echo ""
echo "To update:"
echo "  docker compose pull && docker compose up -d"
echo ""
echo "To backup:"
echo "  Snapshot ${POOL}/proxguard dataset"
echo ""
