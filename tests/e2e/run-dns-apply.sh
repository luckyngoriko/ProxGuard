#!/bin/bash
set -e

ORCHESTRATOR_URL="http://localhost:8081/api/v1"

echo "=== T-412 DNS Apply E2E Test (API Flow) ==="

# 1. Submit DNS Run
echo "Creating DNS Run..."
RUN_RESP=$(curl -s -X POST "$ORCHESTRATOR_URL/runs" \
  -H "Content-Type: application/json" \
  -d '{
    "change_ref": "dns-apply-api-test",
    "smoke": true,
    "manifest": {
        "kind": "dns_zone",
        "spec": {
            "domain": "api-apply.com",
            "records": [
                {"type": "TXT", "name": "@", "value": "v=spf1 -all", "ttl": 3600},
                {"type": "A", "name": "api", "value": "10.0.0.1", "ttl": 300}
            ]
        }
    }
  }')

RUN_ID=$(echo "$RUN_RESP" | jq -r .run_id)
STATUS=$(echo "$RUN_RESP" | jq -r .status)
echo "Run: $RUN_ID ($STATUS)"

if [ "$STATUS" != "passed" ]; then
    echo "Run failed"
    exit 1
fi

# 2. Create Release
echo "Creating Release..."
REL_RESP=$(curl -s -X POST "$ORCHESTRATOR_URL/releases" \
  -H "Content-Type: application/json" \
  -d "{\"run_id\":\"$RUN_ID\"}")

REL_ID=$(echo "$REL_RESP" | jq -r .release_id)
echo "Release ID: $REL_ID"

if [ "$REL_ID" == "null" ]; then
    echo "Failed to create release"
    echo "$REL_RESP"
    exit 1
fi

# 3. Submit Release
echo "Submitting Release..."
SUB_RESP=$(curl -s -X POST "$ORCHESTRATOR_URL/releases/$REL_ID/submit")
SUB_STATUS=$(echo "$SUB_RESP" | jq -r .status)
echo "Submit Status: $SUB_STATUS"

if [ "$SUB_STATUS" != "submitted" ]; then
    echo "Submit failed"
    echo "$SUB_RESP"
    exit 1
fi

# 4. Wait for Production Apply
echo "Waiting for Production Service..."
sleep 5

# 5. Verify via DB Audit Log
# We check if prod.audit_event has an 'apply' action for this release_id with 'dns_changes_applied' details.
# We access DB via docker exec.
AUDIT_JSON=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
    "SELECT details FROM prod.audit_event WHERE release_id='$REL_ID' AND action='apply' LIMIT 1;")

if [ -z "$AUDIT_JSON" ]; then
    echo "No apply event found in DB!"
    # Check if rejected
    REJECT_JSON=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
        "SELECT details FROM prod.audit_event WHERE release_id='$REL_ID' AND result='reject' LIMIT 1;")
    if [ ! -z "$REJECT_JSON" ]; then
        echo "Release REJECTED: $REJECT_JSON"
    fi
    exit 1
fi

echo "Audit Details: $AUDIT_JSON"

# Check if DNS actions were applied
# The logs should contain dns_actions count.
# jq check on the json string from psql might be tricky if formatting is weird, 
# but pydantic json dump in db usually valid.
# Let's just grep for "dns_actions" or "dns_changes_applied".

if echo "$AUDIT_JSON" | grep -q "dns_actions"; then
    echo "DNS Actions confirmed in audit log."
else
    echo "WARNING: dns_actions not found in audit details!"
    # It might still be valid if 0 changes, but we expect changes here.
    exit 1
fi

echo "DNS Apply Test Passed!"
