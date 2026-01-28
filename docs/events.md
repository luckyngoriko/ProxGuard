# ProxGuard Event Semantics

> Version: 1.0 | Milestone 1 | 2026-01-25

This document describes the implicit events in the ProxGuard event-driven architecture.

---

## Architecture Principles

- **No message queue** - Events are materialized as DB rows and inbox files
- **Pull-based consumers** - Services poll sources, not push
- **Idempotency guaranteed** - At DB level with atomic INSERT WHERE NOT EXISTS
- **Source of truth** - PostgreSQL + /inbox files

---

## Event Types (Implicit)

| Event | Producer | Materialization | Consumer |
|-------|----------|-----------------|----------|
| `evidence.created` | orchestrator | `sim.evidence_pack` row | releases API |
| `release.created` | orchestrator | `sim.release` row (status=created) | submit API |
| `release.submitted` | orchestrator | `sim.release` row (status=submitted) + `/inbox/{release_id}.json` | production |
| `release.applied` | production | `prod.audit_event` row (action=apply) | observability |

---

## Event Lifecycle

```
┌─────────────────┐    ┌──────────────────┐    ┌───────────────────┐
│   POST /runs    │───>│  evidence.created │───>│ sim.evidence_pack │
└─────────────────┘    └──────────────────┘    └───────────────────┘
         │
         v
┌─────────────────┐    ┌──────────────────┐    ┌───────────────────┐
│ POST /releases  │───>│  release.created  │───>│   sim.release     │
└─────────────────┘    └──────────────────┘    │   status=created  │
         │                                      └───────────────────┘
         v
┌─────────────────┐    ┌──────────────────┐    ┌───────────────────┐
│ POST /{id}/submit│──>│ release.submitted │───>│   sim.release     │
└─────────────────┘    └──────────────────┘    │  status=submitted │
         │                                      └───────────────────┘
         │                                               │
         └───────────────> /inbox/{release_id}.json <────┘
                                    │
                                    v (production polls)
                          ┌──────────────────┐
                          │  release.applied  │
                          └──────────────────┘
                                    │
                                    v
                          ┌───────────────────┐
                          │ prod.audit_event  │
                          │   action=apply    │
                          └───────────────────┘
```

---

## Correlation Keys

All events can be traced using:

- **run_id** - `run_{hex12}` - Links evidence to simulation
- **release_id** - `rel_{hex12}` - Links release lifecycle
- **audit_id** - `aud_{hex12}` - Links production events

---

## Idempotency Guarantees

| Event | Guarantee | Mechanism |
|-------|-----------|-----------|
| `evidence.created` | One per run_id | Primary key on `sim.evidence_pack.id` |
| `release.created` | One per release_id | Primary key on `sim.release.release_id` |
| `release.applied` | One per (release_id, action) | Atomic INSERT WHERE NOT EXISTS |

---

## Observability

### Structured Logs (JSON)

All production logs include:
```json
{
  "ts": "2026-01-25T14:38:54.141Z",
  "level": "info",
  "component": "production",
  "action": "production.apply.ok",
  "release_id": "rel_xxx",
  "result": "ok"
}
```

### Query Examples

**Find all events for a release:**
```sql
-- Evidence
SELECT * FROM sim.evidence_pack WHERE id = (
  SELECT run_id FROM sim.release WHERE release_id = 'rel_xxx'
);

-- Release lifecycle
SELECT * FROM sim.release WHERE release_id = 'rel_xxx';

-- Production apply
SELECT * FROM prod.audit_event WHERE release_id = 'rel_xxx';
```

**Loki query (when available):**
```
{component="production"} |= "rel_xxx"
```
