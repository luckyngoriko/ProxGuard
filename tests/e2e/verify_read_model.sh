#!/bin/bash
set -euo pipefail

echo "===== Gate R0 : Stack Up + Health ====="
cd /mnt/nas-data/dev/proxguard.io/deploy/dev
docker compose up --build -d
echo "--- PS ---"
docker compose ps
echo "--- Health ---"
curl -sS http://localhost:8081/api/v1/health | jq

echo ""
echo "===== Gate R1 : OpenAPI routes present ====="
curl -sS http://localhost:8081/openapi.json \
 | jq -r '.paths | keys[]' | sort \
 | egrep "^/api/v1/(releases|audit|services)" || true

echo ""
echo "===== Gate R2 : Ensure data exists (Run -> Release -> Submit) ====="
echo "Creating Run..."
RUN_JSON=$(curl -sS -X POST http://localhost:8081/api/v1/runs \
  -H "Content-Type: application/json" \
  -d '{"change_ref":"examples/change-min.yaml","smoke":true}')

echo "$RUN_JSON" | jq .

RUN_ID=$(echo "$RUN_JSON" | jq -r '.run_id')
echo "RUN_ID: $RUN_ID"

echo "Creating Release..."
REL_JSON=$(curl -sS -X POST http://localhost:8081/api/v1/releases \
  -H "Content-Type: application/json" \
  -d "{\"run_id\":\"$RUN_ID\"}")

echo "$REL_JSON" | jq .

REL_ID=$(echo "$REL_JSON" | jq -r '.release_id')
echo "REL_ID: $REL_ID"

echo "Submitting Release..."
curl -sS -X POST "http://localhost:8081/api/v1/releases/$REL_ID/submit" | jq .

echo "Waiting for async processing..."
sleep 3

echo ""
echo "===== Gate R3 : Read Releases list ====="
curl -sS "http://localhost:8081/api/v1/releases" | jq .

echo ""
echo "===== Gate R4 : Read Audit list ====="
# Using release_id as required by implementation
curl -sS "http://localhost:8081/api/v1/audit?release_id=$REL_ID&limit=20" | jq .

echo ""
echo "===== Gate R5 : Read Services list ====="
curl -sS "http://localhost:8081/api/v1/services" | jq .

echo ""
echo "===== DB Spot-check ====="
echo "sim.release count:"
docker exec -i proxguard-db psql -U postgres -d proxguard -t -A -c "select count(*) from sim.release;"
echo "prod.audit_event count:"
docker exec -i proxguard-db psql -U postgres -d proxguard -t -A -c "select count(*) from prod.audit_event;"
