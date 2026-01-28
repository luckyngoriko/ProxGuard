#!/bin/bash
set -euo pipefail

echo "===== Step 1: Start clean ====="
cd /mnt/nas-data/dev/proxguard.io/deploy/dev
docker compose down -v
docker compose up --build -d
docker compose ps

echo ""
echo "===== Gate R0: Health ====="
# Wait for service to be healthy
echo "Waiting for orchestrator..."
until curl -s http://localhost:8081/api/v1/health | grep "ok" > /dev/null; do
    echo "Waiting for health check..."
    sleep 2
done
curl -sS http://localhost:8081/api/v1/health | jq .

echo ""
echo "===== Gate R1: OpenAPI ====="
curl -sS http://localhost:8081/openapi.json \
  | jq -r '.paths | keys[]' | sort \
  | grep -E '^/api/v1/(releases|audit|services)'

echo ""
echo "===== Gate R2: Generate Data ====="
echo "Creating Run..."
RUN_JSON=$(curl -sS -X POST http://localhost:8081/api/v1/runs \
  -H "Content-Type: application/json" \
  -d '{"change_ref":"examples/change-min.yaml","smoke":true}')
echo "$RUN_JSON" | jq .
RUN_ID=$(echo "$RUN_JSON" | jq -r '.run_id')
echo "RUN_ID=$RUN_ID"

echo "Creating Release..."
REL_JSON=$(curl -sS -X POST http://localhost:8081/api/v1/releases \
  -H "Content-Type: application/json" \
  -d "{\"run_id\":\"$RUN_ID\"}")
echo "$REL_JSON" | jq .
REL_ID=$(echo "$REL_JSON" | jq -r '.release_id')
echo "REL_ID=$REL_ID"

echo "Submitting Release..."
curl -sS -X POST "http://localhost:8081/api/v1/releases/$REL_ID/submit" | jq .

echo ""
echo "===== Gate R3: Releases List ====="
curl -sS http://localhost:8081/api/v1/releases | jq .

echo ""
echo "===== Gate R4: Audit Timeline ====="
echo "Waiting 5s for Async Apply..."
sleep 5
curl -sS "http://localhost:8081/api/v1/audit?release_id=$REL_ID" | jq .

echo "DB Verification:"
docker exec -i proxguard-db psql -U postgres -d proxguard -t -A -c \
  "SELECT action,result,release_id FROM prod.audit_event WHERE release_id='$REL_ID' ORDER BY ts DESC LIMIT 5;"

echo ""
echo "===== Gate R5: Services List ====="
curl -sS http://localhost:8081/api/v1/services | jq .

echo ""
echo "===== Report Generation Complete ====="
