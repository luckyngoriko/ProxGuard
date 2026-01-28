# ProxGuard Milestone 1 Plan

> Generated: 2026-01-25T14:46 | Updated: 2026-01-25T14:52 | Constitution: v1 | Spec: v1

---

## Current State Inventory

### Endpoints: Implemented vs Required (per `spec/openapi-orchestrator.yaml`)

| Endpoint | Required | Implemented | Status |
|----------|----------|-------------|--------|
| `GET /health` | ✅ | ✅ | **Done** |
| `POST /cli/execute` | ✅ | ✅ | **Implemented** (CLI allowlist routing) |
| `GET /cli/history` | ✅ | ✅ | **Implemented** |
| `POST /runs` | ✅ | ✅ | **Implemented** (calls sim, persists evidence) |
| `GET /runs/{run_id}` | ✅ | ✅ | **Implemented** |
| `GET /runs/{run_id}/diff` | ✅ | ✅ | **Implemented** |
| `GET /runs/{run_id}/evidence` | ✅ | ✅ | **Implemented** |
| `POST /releases` | ✅ | ❌ | **Missing** |
| `GET /releases/{release_id}` | ✅ | ❌ | **Missing** |
| `POST /releases/{release_id}/submit` | ✅ | ❌ | **Missing** |

**Simulation internal endpoint:**
| Endpoint | Status |
|----------|--------|
| `POST /simulate` | ⚠️ Stub (returns fake `run_id`, in-memory only) |

### DB Tables: Written Today vs Required (per `spec/db.sql`)

| Table | Schema | Written Today |
|-------|--------|---------------|
| `prod.audit_event` | prod | ❌ No writes (production not implemented) |
| `sim.evidence_pack` | sim | ✅ Written by POST /runs |
| `sim.cli_history` | sim | ✅ Written by POST /cli/execute |
| `sim.release` | sim | ❌ No writes (release endpoints not implemented) |

### Infrastructure

| Item | Status |
|------|--------|
| `deploy/dev/docker-compose.yml` | ✅ **Exists** (mounts spec/db.sql) |
| `examples/change-min.yaml` | ✅ **Exists** |
| PostgreSQL container | ✅ Configured |
| Loki container | ✅ Configured |
| Shared inbox volume | ✅ Configured |

---

## Gap Map

### ~~Gap 1: CLI allowlist not implemented~~ ✅ FIXED
- **Resolved:** `cli_allowlist.py` routes `sim run`, `status` commands

### Gap 2: POST /api/v1/releases missing
- **Owner:** `proxguard-orchestrator`
- **Files:** `src/routes/releases.py` (new), `app.py`
- **Blocks:** Golden Path Step 3

### Gap 3: GET /api/v1/releases/{id} missing
- **Owner:** `proxguard-orchestrator`
- **Files:** `src/routes/releases.py`
- **Blocks:** Golden Path Step 3

### Gap 4: POST /api/v1/releases/{id}/submit missing
- **Owner:** `proxguard-orchestrator`
- **Files:** `src/routes/releases.py`
- **Blocks:** Golden Path Step 4

### Gap 5: Production inbox watcher missing
- **Owner:** `proxguard-production`
- **Files:** `src/app.py` (new), `src/db.py` (new)
- **Blocks:** Golden Path Step 5

### Gap 6: prod.audit_event not populated
- **Owner:** `proxguard-production`
- **Files:** `src/app.py`, `src/db.py`
- **Blocks:** Golden Path Step 5

---

## Implementation Plan (STRICT ORDER)

### Step 1: Orchestrator Core (POST /runs + evidence + cli_history) ✅ DONE
**Goal:** POST /runs calls simulation and persists evidence. /cli/execute persists history.

**Files modified:**
- `services/proxguard-orchestrator/src/db.py` ✅
- `services/proxguard-orchestrator/src/routes/runs.py` ✅
- `services/proxguard-orchestrator/src/routes/cli.py` ✅
- `services/proxguard-orchestrator/src/app.py` (needs runs router wired)

**Validation:**
```bash
cd deploy/dev && docker-compose up --build -d
curl -X POST http://localhost:8081/api/v1/runs \
  -H "Content-Type: application/json" \
  -d '{"change_ref": "examples/change-min.yaml", "smoke": true}'
docker exec proxguard-db psql -U postgres -c \
  "SELECT id, verdict FROM sim.evidence_pack LIMIT 1;"
```

---

### Step 2: CLI Allowlist Parser ✅ DONE
**Goal:** Parse CLI commands and route `sim run` to POST /runs internally.

**Files modified:**
- `services/proxguard-orchestrator/src/cli_allowlist.py` ✅
- `services/proxguard-orchestrator/src/routes/cli.py` ✅

**Validated:**
- `status` → returns health info ✅
- `sim run --change ... --smoke` → creates run, returns run_id ✅

---

### Step 3: Release creation (POST /releases)
**Goal:** Create release from successful run, persist to sim.release.

**Files to modify:**
- [NEW] `services/proxguard-orchestrator/src/routes/releases.py`
- [MODIFY] `services/proxguard-orchestrator/src/app.py`

---

### Step 4: Release endpoints (GET, submit)
**Goal:** GET /releases/{id} and POST /releases/{id}/submit. Submit writes package to /inbox.

**Files to modify:**
- [MODIFY] `services/proxguard-orchestrator/src/routes/releases.py`

---

### Step 5: CLI commands for releases
**Goal:** Route `release create` and `release submit` commands in allowlist.

**Files to modify:**
- [MODIFY] `services/proxguard-orchestrator/src/cli_allowlist.py`

---

### Step 6: Production inbox watcher
**Goal:** Production polls /inbox for packages and writes to prod.audit_event.

**Files to modify:**
- [NEW] `services/proxguard-production/src/app.py`
- [NEW] `services/proxguard-production/src/db.py`

**Constraint:** Production NEVER calls orchestrator or simulation. Reads /inbox only.

---

## DoD for Milestone 1

- [ ] `docker-compose up` runs all 5 services + PostgreSQL + Loki
- [ ] `POST /api/v1/runs` returns run_id with status=passed
- [ ] `sim.evidence_pack` contains row with verdict, inputs_hash, outputs_hash
- [ ] `sim.cli_history` contains CLI execution record
- [ ] `POST /api/v1/releases` creates release
- [ ] `sim.release` contains row with status=created
- [ ] `POST /releases/{id}/submit` writes package to /inbox, returns 202
- [ ] `sim.release` status updates to submitted
- [ ] Production picks up package from /inbox
- [ ] `prod.audit_event` contains action=apply, result=ok
- [ ] With AI unreachable, simulation still passes

---

## Assumptions

1. **Database connection:** Orchestrator uses `proxguard_sim` role. Production uses `proxguard_prod` role.

2. **Simulation URL:** Orchestrator calls simulation at `http://simulation:8082/simulate`.

3. **Run ID generation:** Use `run_` prefix + UUID hex (12 chars).

4. **Examples path:** `examples/change-min.yaml` exists (copied from repo root).

5. **Production inbox:** Shared Docker volume `/inbox`. Orchestrator writes, production reads only.

6. **Actor field:** Hardcode as `"system"` for v1. Auth/RBAC out of scope.

7. **AI tolerance:** Simulation already returns stub data regardless of AI availability. No changes needed.
