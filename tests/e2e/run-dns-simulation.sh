#!/bin/bash
set -e

ORCHESTRATOR_URL="http://localhost:8081/api/v1"
CHANGE_REF="dns-feature-test"

echo "=== T-412 DNS Simulation E2E Test ==="

# 1. Submit DNS Run
echo "Submitting DNS run..."
RESPONSE=$(curl -s -X POST "$ORCHESTRATOR_URL/runs" \
  -H "Content-Type: application/json" \
  -d '{
    "change_ref": "'"$CHANGE_REF"'",
    "smoke": true,
    "manifest": {
        "kind": "dns_zone",
        "spec": {
            "domain": "example.com",
            "records": [
                {"type": "A", "name": "@", "value": "1.2.3.4", "ttl": 300},
                {"type": "CNAME", "name": "www", "value": "@", "ttl": 300}
            ]
        }
    }
  }')

echo "Response: $RESPONSE"

RUN_ID=$(echo "$RESPONSE" | jq -r .run_id)
STATUS=$(echo "$RESPONSE" | jq -r .status)

if [ "$RUN_ID" == "null" ]; then
    echo "Failed to create run"
    exit 1
fi

echo "Run ID: $RUN_ID"
echo "Status: $STATUS"

if [ "$STATUS" != "passed" ]; then
    echo "Simulation failed (expected passed)"
    exit 1
fi

# 2. Verify Evidence (Plan)
echo "Fetching Evidence..."
EVIDENCE=$(curl -s "$ORCHESTRATOR_URL/runs/$RUN_ID/evidence")
SUMMARY=$(echo "$EVIDENCE" | jq .summary)

echo "Summary: $SUMMARY"

# Check if actions present
ACTIONS_COUNT=$(echo "$SUMMARY" | jq '.actions | length')
echo "Actions Count: $ACTIONS_COUNT"

if [ "$ACTIONS_COUNT" -lt 1 ]; then
    echo "No actions in plan (Stub should produce actions since zone is empty initially)"
    # Stub memory is ephemeral per request currently (HeNetProviderStub is instantiated per request),
    # so list_records returns [], thus diff detects "CREATE" actions for all records in manifest.
    exit 1
fi

echo "DNS Simulation Test Passed!"
