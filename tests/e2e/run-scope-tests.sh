#!/bin/bash
# T-438: Scope enforcement E2E tests
# Requires DEV_AUTH=1 to be set in the orchestrator container

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$(dirname "$SCRIPT_DIR")")"
cd "$PROJECT_ROOT"

API_URL="${PROXGUARD_URL:-http://localhost:8081}"
TOKEN="test-token-for-scope-testing"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PASS_COUNT=0
FAIL_COUNT=0

log() {
    echo -e "[$(date '+%H:%M:%S')] $1"
}

pass() {
    log "${GREEN}PASS${NC}: $1"
    ((PASS_COUNT++))
}

fail() {
    log "${RED}FAIL${NC}: $1"
    ((FAIL_COUNT++))
}

warn() {
    log "${YELLOW}WARN${NC}: $1"
}

# Helper to make API call and check status
api_call() {
    local method="$1"
    local endpoint="$2"
    local expected_status="$3"
    local scopes="$4"
    local description="$5"
    
    local headers=(-H "Authorization: Bearer $TOKEN")
    if [ -n "$scopes" ]; then
        headers+=(-H "X-Scopes: $scopes")
    fi
    
    local response
    local status
    
    response=$(curl -sS -w "\n%{http_code}" -X "$method" "${headers[@]}" "$API_URL$endpoint" 2>&1)
    status=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$status" = "$expected_status" ]; then
        pass "$description (expected $expected_status, got $status)"
        return 0
    else
        fail "$description (expected $expected_status, got $status)"
        echo "  Response: $body"
        return 1
    fi
}

# Check if orchestrator is healthy
check_health() {
    log "Checking orchestrator health..."
    local response
    response=$(curl -sS "$API_URL/api/v1/health" 2>&1)
    if echo "$response" | grep -q '"status":"ok"'; then
        pass "Health check passed"
        return 0
    else
        fail "Health check failed: $response"
        return 1
    fi
}

# Check if DEV_AUTH mode is enabled
check_dev_auth() {
    log "Checking DEV_AUTH mode..."
    # Call whoami with restricted scopes - if DEV_AUTH is enabled, we should get the restricted scopes
    local response
    response=$(curl -sS -H "Authorization: Bearer $TOKEN" -H "X-Scopes: read:services" "$API_URL/api/v1/whoami" 2>&1)
    
    if echo "$response" | grep -q '"read:services"' && ! echo "$response" | grep -q '"write:runs"'; then
        pass "DEV_AUTH mode is enabled (scopes can be overridden)"
        return 0
    else
        warn "DEV_AUTH mode may not be enabled. Tests may not accurately verify scope enforcement."
        warn "Set DEV_AUTH=1 in the orchestrator environment to enable test mode."
        return 1
    fi
}

# Test suite
run_tests() {
    log "Starting scope enforcement tests..."
    echo ""
    
    # ====================================================
    # Test 1: Baseline - full scopes should work everywhere
    # ====================================================
    log "=== Test Suite 1: Full Scopes (baseline) ==="
    
    api_call GET "/api/v1/services" 200 "read:services,read:releases,read:audit,write:runs,write:releases" \
        "GET /services with full scopes"
    
    api_call GET "/api/v1/releases" 200 "read:services,read:releases,read:audit,write:runs,write:releases" \
        "GET /releases with full scopes"
    
    api_call GET "/api/v1/whoami" 200 "read:services" \
        "GET /whoami with any valid token"
    
    echo ""
    
    # ====================================================
    # Test 2: Read-only token
    # ====================================================
    log "=== Test Suite 2: Read-Only Token ==="
    
    api_call GET "/api/v1/services" 200 "read:services" \
        "GET /services with read:services scope"
    
    api_call GET "/api/v1/releases" 200 "read:releases" \
        "GET /releases with read:releases scope"
    
    api_call GET "/api/v1/audit?release_id=rel_test" 200 "read:audit" \
        "GET /audit with read:audit scope"
    
    api_call GET "/api/v1/services" 403 "read:releases" \
        "GET /services WITHOUT read:services scope (should 403)"
    
    api_call GET "/api/v1/audit?release_id=rel_test" 403 "read:services" \
        "GET /audit WITHOUT read:audit scope (should 403)"
    
    echo ""
    
    # ====================================================
    # Test 3: Write scopes
    # ====================================================
    log "=== Test Suite 3: Write Scope Enforcement ==="
    
    # Note: POST /runs will fail to actually create a run (no simulation), but should pass auth
    api_call POST "/api/v1/runs" 403 "read:releases" \
        "POST /runs WITHOUT write:runs scope (should 403)"
    
    api_call POST "/api/v1/releases" 403 "read:releases" \
        "POST /releases WITHOUT write:releases scope (should 403)"
    
    echo ""
    
    # ====================================================
    # Test 4: Verify 403 error format
    # ====================================================
    log "=== Test Suite 4: Error Format Verification ==="
    
    local error_response
    error_response=$(curl -sS -H "Authorization: Bearer $TOKEN" -H "X-Scopes: read:services" \
        "$API_URL/api/v1/audit?release_id=rel_test" 2>&1)
    
    if echo "$error_response" | grep -q '"code":"insufficient_scope"'; then
        pass "403 error contains error.code=insufficient_scope"
    else
        fail "403 error missing error.code=insufficient_scope"
        echo "  Response: $error_response"
    fi
    
    if echo "$error_response" | grep -q '"message_key":"errors.insufficient_scope"'; then
        pass "403 error contains error.message_key"
    else
        fail "403 error missing error.message_key"
    fi
    
    if echo "$error_response" | grep -q '"required"'; then
        pass "403 error contains required scopes array"
    else
        fail "403 error missing required scopes array"
    fi
    
    if echo "$error_response" | grep -q '"present"'; then
        pass "403 error contains present scopes array"
    else
        fail "403 error missing present scopes array"
    fi
    
    echo ""
    
    # ====================================================
    # Test 5: No auth = 401
    # ====================================================
    log "=== Test Suite 5: Authentication Required ==="
    
    local noauth_response
    local noauth_status
    noauth_response=$(curl -sS -w "\n%{http_code}" "$API_URL/api/v1/services" 2>&1)
    noauth_status=$(echo "$noauth_response" | tail -n1)
    
    if [ "$noauth_status" = "401" ]; then
        pass "GET /services without auth returns 401"
    else
        fail "GET /services without auth should return 401, got $noauth_status"
    fi
    
    echo ""
}

# Summary
print_summary() {
    echo ""
    echo "=========================================="
    if [ "$FAIL_COUNT" -eq 0 ]; then
        echo -e "  ${GREEN}SCOPE TESTS - ALL PASSED${NC}"
    else
        echo -e "  ${RED}SCOPE TESTS - SOME FAILED${NC}"
    fi
    echo "  Passed: $PASS_COUNT"
    echo "  Failed: $FAIL_COUNT"
    echo "=========================================="
}

# Main
main() {
    log "Scope Enforcement E2E Tests (T-438)"
    log "API URL: $API_URL"
    echo ""
    
    if ! check_health; then
        exit 1
    fi
    
    check_dev_auth || true  # Continue even if dev auth not detected
    
    echo ""
    run_tests
    print_summary
    
    if [ "$FAIL_COUNT" -gt 0 ]; then
        exit 1
    fi
}

main "$@"
