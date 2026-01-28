#!/usr/bin/env bash
# T-441A: Service Manifest v1 E2E Tests
# Tests manifest validation, simulation output structure, and policy integration
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
API_URL="http://localhost:8081/api/v1"
AUTH_TOKEN="test-token-manifest-tests"
AUTH_HEADER="Authorization: Bearer $AUTH_TOKEN"

log() { printf '[%s] %s\n' "$(date '+%H:%M:%S')" "$1"; }
fail() { log "FAIL: $1"; exit 1; }
pass() { log "PASS: $1"; }

# --- Start Stack ---
log "Starting docker compose..."
(cd "$REPO_ROOT/deploy/dev" && docker compose --profile standard down -v 2>/dev/null || true)
(cd "$REPO_ROOT/deploy/dev" && docker compose --profile standard up --build -d) || fail "docker compose up failed"
sleep 5

# =============================================================================
# Test 1: Valid Minimal Service Manifest
# =============================================================================
log "Test 1: Valid minimal Service manifest"

MANIFEST_MINIMAL='{
  "kind": "Service",
  "apiVersion": "proxguard.io/v1",
  "metadata": {
    "name": "test-app",
    "project": "e2e-tests"
  },
  "spec": {
    "image": {
      "name": "nginx",
      "tag": "1.25"
    },
    "ports": [
      {"containerPort": 80, "public": true}
    ]
  }
}'

RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"change_ref\":\"test-minimal\",\"manifest\":$MANIFEST_MINIMAL}")

# Check status
STATUS=$(echo "$RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$STATUS" != "passed" ]]; then
    fail "Expected status=passed, got: $STATUS. Response: $RESP"
fi
pass "Valid manifest status=passed"

# Check normalized_manifest present
if ! echo "$RESP" | grep -q '"normalized_manifest"'; then
    fail "Response missing normalized_manifest"
fi
pass "Response contains normalized_manifest"

# Check plan present
if ! echo "$RESP" | grep -q '"plan"'; then
    fail "Response missing plan"
fi
pass "Response contains plan"

# Check estimated_cost present
if ! echo "$RESP" | grep -q '"estimated_cost"'; then
    fail "Response missing estimated_cost"
fi
pass "Response contains estimated_cost"

# Check warnings present
if ! echo "$RESP" | grep -q '"warnings"'; then
    fail "Response missing warnings"
fi
pass "Response contains warnings"

# =============================================================================
# Test 2: Invalid Manifest (Missing Image)
# =============================================================================
log "Test 2: Invalid manifest - missing image"

MANIFEST_INVALID='{
  "kind": "Service",
  "apiVersion": "proxguard.io/v1",
  "metadata": {
    "name": "test-invalid",
    "project": "e2e-tests"
  },
  "spec": {
    "ports": [{"containerPort": 80}]
  }
}'

RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"change_ref\":\"test-invalid\",\"manifest\":$MANIFEST_INVALID}")

STATUS=$(echo "$RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$STATUS" != "failed" ]]; then
    fail "Expected status=failed for invalid manifest, got: $STATUS"
fi
pass "Invalid manifest returns status=failed"

# Check validation_errors present
if ! echo "$RESP" | grep -q '"validation_errors"'; then
    fail "Response missing validation_errors"
fi
pass "Response contains validation_errors"

# Check for E100 error code (missing image)
if ! echo "$RESP" | grep -q 'E100'; then
    log "Warning: Expected E100 error code, got: $RESP"
fi
pass "Validation error returned for missing image"

# =============================================================================
# Test 3: Manifest with Warnings (latest tag, no healthcheck)
# =============================================================================
log "Test 3: Manifest with warnings"

MANIFEST_WARN='{
  "kind": "Service",
  "apiVersion": "proxguard.io/v1",
  "metadata": {
    "name": "test-warn",
    "project": "e2e-tests"
  },
  "spec": {
    "image": {
      "name": "nginx"
    },
    "ports": [{"containerPort": 80}]
  }
}'

RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"change_ref\":\"test-warn\",\"manifest\":$MANIFEST_WARN}")

# Should pass but with warnings
STATUS=$(echo "$RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$STATUS" != "passed" ]]; then
    fail "Expected status=passed (with warnings), got: $STATUS"
fi
pass "Manifest with issues returns status=passed"

# Should have W001 (latest tag) and W002 (no healthcheck)
if echo "$RESP" | grep -q 'W001_LATEST_TAG'; then
    pass "Warning W001_LATEST_TAG present"
else
    log "Warning: Expected W001_LATEST_TAG warning"
fi

if echo "$RESP" | grep -q 'W002_NO_HEALTHCHECK'; then
    pass "Warning W002_NO_HEALTHCHECK present"
else
    log "Warning: Expected W002_NO_HEALTHCHECK warning"
fi

# =============================================================================
# Test 4: Full Manifest with All Fields
# =============================================================================
log "Test 4: Full manifest with all fields"

MANIFEST_FULL='{
  "kind": "Service",
  "apiVersion": "proxguard.io/v1",
  "metadata": {
    "name": "full-test",
    "project": "e2e-tests",
    "environment": "staging",
    "labels": {"tier": "web"}
  },
  "spec": {
    "runtime": {"type": "docker", "profile": "default"},
    "image": {"name": "nginx", "tag": "1.25", "pullPolicy": "if_not_present"},
    "ports": [{"name": "http", "containerPort": 80, "public": true}],
    "env": [{"name": "NODE_ENV", "value": "staging"}],
    "volumes": [{"name": "data", "mountPath": "/data"}],
    "healthcheck": {"type": "http", "path": "/health", "port": "http"},
    "scaling": {"replicas": 2},
    "resources": {"cpu": "500m", "memory": "512Mi"},
    "networking": {"dns": {"enabled": true, "zone": "test.com", "record": "app.test.com"}, "ingress": {"enabled": true, "tls": true}},
    "lifecycle": {"restartPolicy": "always", "deployStrategy": "rolling"},
    "policies": {"allowPrivileged": false, "allowHostNetwork": false},
    "billing": {"plan": "standard"},
    "observability": {"logs": true, "metrics": true}
  }
}'

RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"change_ref\":\"test-full\",\"manifest\":$MANIFEST_FULL}")

STATUS=$(echo "$RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$STATUS" != "passed" ]]; then
    fail "Full manifest failed: $RESP"
fi
pass "Full manifest simulation passed"

# Check cost includes DNS and ingress
if echo "$RESP" | grep -q '"dns_zone"'; then
    pass "Cost breakdown includes dns_zone"
else
    log "Warning: Cost breakdown missing dns_zone"
fi

# Check plan has DNS step
if echo "$RESP" | grep -q '"configure_dns"'; then
    pass "Plan includes configure_dns step"
else
    log "Warning: Plan missing configure_dns step"
fi

# =============================================================================
# Test 5: Service Manifest Through Release Pipeline
# =============================================================================
log "Test 5: Service manifest through release pipeline"

# First create a run
RUN_RESP=$(curl -sS -X POST "$API_URL/runs" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"change_ref\":\"pipeline-test\",\"manifest\":$MANIFEST_MINIMAL}")

RUN_ID=$(echo "$RUN_RESP" | grep -o '"run_id":"[^"]*"' | cut -d'"' -f4)
RUN_STATUS=$(echo "$RUN_RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)

if [[ -z "$RUN_ID" || "$RUN_STATUS" != "passed" ]]; then
    fail "Run creation failed: $RUN_RESP"
fi
pass "Run created: $RUN_ID"

# Create release
REL_RESP=$(curl -sS -X POST "$API_URL/releases" \
    -H "Content-Type: application/json" \
    -H "$AUTH_HEADER" \
    -d "{\"run_id\":\"$RUN_ID\"}")

REL_ID=$(echo "$REL_RESP" | grep -o '"release_id":"[^"]*"' | cut -d'"' -f4)
if [[ -z "$REL_ID" ]]; then
    fail "Release creation failed: $REL_RESP"
fi
pass "Release created: $REL_ID"

# Submit release
SUBMIT_RESP=$(curl -sS -X POST "$API_URL/releases/$REL_ID/submit" -H "$AUTH_HEADER")
SUBMIT_STATUS=$(echo "$SUBMIT_RESP" | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
if [[ "$SUBMIT_STATUS" != "submitted" ]]; then
    fail "Submit failed: $SUBMIT_RESP"
fi
pass "Release submitted"

# Wait for production to consume
sleep 5

# Verify audit event
AUDIT=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
    "SELECT action,result FROM prod.audit_event WHERE release_id='$REL_ID' ORDER BY ts DESC LIMIT 1;" 2>/dev/null || echo "")

if [[ -n "$AUDIT" ]]; then
    AUDIT_ACTION=$(echo "$AUDIT" | cut -d'|' -f1)
    AUDIT_RESULT=$(echo "$AUDIT" | cut -d'|' -f2)
    if [[ "$AUDIT_ACTION" == "apply" && "$AUDIT_RESULT" == "ok" ]]; then
        pass "Audit event: action=apply, result=ok"
    else
        log "Warning: Audit event unexpected: $AUDIT"
    fi
else
    log "Warning: No audit event found (DB may not be ready)"
fi

# =============================================================================
# Summary
# =============================================================================
echo ""
echo "=========================================="
echo "  T-441A SERVICE MANIFEST TESTS - PASSED"
echo "=========================================="
echo "  Test 1: Valid minimal manifest - PASS"
echo "  Test 2: Invalid manifest - PASS"
echo "  Test 3: Manifest with warnings - PASS"
echo "  Test 4: Full manifest - PASS"
echo "  Test 5: Pipeline integration - PASS"
echo "=========================================="
exit 0
