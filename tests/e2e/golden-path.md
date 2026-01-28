# ProxGuard Golden Path - End-to-End Validation

> Updated: 2026-01-25 | Milestone 1 | Gates 3 + 5

This document provides exact commands to validate the ProxGuard deploy-with-confidence flow.

---

## Prerequisites

```bash
cd deploy/dev
docker compose up --build -d
docker compose ps   # All 5 services should be running
```

---

## Gate 0: Health Check

```bash
curl -sS http://localhost:8081/api/v1/health
# Expected: {"status":"ok","version":"1.0.0","time":"..."}
```

---

## Gate 1-2: Simulation Run + Evidence

```bash
# Create a simulation run
curl -sS -X POST http://localhost:8081/api/v1/runs \
  -H "Content-Type: application/json" \
  -d '{"change_ref":"examples/change-min.yaml","smoke":true}'
# Expected: {"run_id":"run_xxx","status":"passed"}

# Verify evidence persisted
RUN_ID=run_xxx  # replace with actual run_id
docker exec proxguard-db psql -U postgres -d proxguard -c \
  "SELECT id, verdict, inputs_hash FROM sim.evidence_pack WHERE id='$RUN_ID';"
```

---

## Gate 3: Release Creation + Submit

```bash
# Get a passed run_id
RUN_ID=$(docker exec proxguard-db psql -U postgres -d proxguard -t -A -c \
  "SELECT id FROM sim.evidence_pack WHERE verdict='passed' ORDER BY ts DESC LIMIT 1;")

# Create release from run
curl -sS -X POST http://localhost:8081/api/v1/releases \
  -H "Content-Type: application/json" \
  -d "{\"run_id\":\"$RUN_ID\"}"
# Expected: {"release_id":"rel_xxx","status":"created"}

REL_ID=rel_xxx  # replace with actual release_id

# Submit release (writes to /inbox)
curl -sS -X POST "http://localhost:8081/api/v1/releases/$REL_ID/submit"
# Expected: {"release_id":"rel_xxx","status":"submitted"}

# Verify inbox file exists
docker exec proxguard-orchestrator sh -c "test -f /inbox/$REL_ID.json && echo OK"
# Expected: OK

# Verify release status in DB
docker exec proxguard-db psql -U postgres -d proxguard -c \
  "SELECT release_id, status FROM sim.release WHERE release_id='$REL_ID';"
# Expected: status = submitted
```

---

## Gate 5: Production Consumes Inbox

Production polls /inbox every 2 seconds and writes to prod.audit_event.

```bash
# Wait for production to consume
sleep 5

# Verify audit event was created
docker exec proxguard-db psql -U postgres -d proxguard -c \
  "SELECT ts, action, result, release_id FROM prod.audit_event ORDER BY ts DESC LIMIT 5;"
# Expected: action = apply, result = ok, release_id = rel_xxx
```

---

## CLI Commands (Alternative)

```bash
# Create run via CLI
curl -sS -X POST http://localhost:8081/api/v1/cli/execute \
  -H "Content-Type: application/json" \
  -d '{"command":"sim run --change examples/change-min.yaml --smoke"}'
# Expected: exit_code=0, result.run_id present

# Create release via CLI
curl -sS -X POST http://localhost:8081/api/v1/cli/execute \
  -H "Content-Type: application/json" \
  -d '{"command":"release create --run run_xxx"}'
# Expected: exit_code=0, result.release_id present

# Submit release via CLI
curl -sS -X POST http://localhost:8081/api/v1/cli/execute \
  -H "Content-Type: application/json" \
  -d '{"command":"release submit --release rel_xxx"}'
# Expected: exit_code=0, result.status = submitted
```

---

## Cleanup

```bash
docker compose down -v
```
