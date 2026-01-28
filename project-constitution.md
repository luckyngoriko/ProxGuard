# ProxGuard Project Constitution (v1)

This document is the authoritative execution contract for the ProxGuard project.
All implementation work MUST comply with this constitution.

Any deviation requires explicit human approval and a documented change to this file.

---

## 1. Project Mission

Build ProxGuard v1 as a deterministic, auditable, edge-grade control system for NGINX-based production environments.

The primary objective is to make the **Golden Path** work end-to-end exactly as specified.

---

## 2. Architectural Invariants (NON-NEGOTIABLE)

These rules MUST NOT be violated.

### 2.1 Core Components
ProxGuard consists of exactly five components:

1. proxguard-orchestrator
2. proxguard-simulation
3. proxguard-production
4. proxguard-web-ui
5. proxguard-cli

No additional services, daemons, sidecars, or agents may be introduced.

---

### 2.2 Communication Rules

- proxguard-web-ui communicates ONLY with proxguard-orchestrator
- proxguard-cli communicates ONLY with proxguard-orchestrator
- proxguard-orchestrator may communicate with:
  - proxguard-simulation
  - proxguard-production
  - PostgreSQL
  - Loki
- proxguard-production NEVER calls orchestrator or simulation
- proxguard-production NEVER runs simulation or AI

---

### 2.3 CLI as First-Class API

- `/api/v1/cli/execute` is a FIRST-CLASS API endpoint
- CLI commands are allowlisted operations
- NO shell execution
- NO arbitrary command execution
- UI CLI tab and real CLI MUST use the same API

---

### 2.4 Specification as Source of Truth

The following files are authoritative:

- `spec/openapi-orchestrator.yaml`
- `spec/cli.md`
- `spec/db.sql`
- `spec/release-package.md`
- `spec/logging.md`
- `tests/e2e/golden-path.md`

If implementation conflicts with spec:
→ **The spec wins.**

---

## 3. Golden Path (PRIMARY GOAL)

All work must move the system toward passing the Golden Path.

Golden Path definition:
- `tests/e2e/golden-path.md`

Success is defined ONLY as:
- Golden Path passes end-to-end
- under `deploy/dev/docker-compose.yml`
- with real DB writes and real orchestration

Partial success does not count.

---

## 4. AI Usage Policy

- AI is OPTIONAL
- Simulation MUST work when AI is unavailable
- AI failure MUST NOT block:
  - simulation
  - evidence generation
  - release creation
- AI output is advisory only (v1)

---

## 5. Logging & Audit Guarantees

### 5.1 Loki (Logs)
- All services log JSON
- Logs go to Loki
- Required labels: env, service, component

### 5.2 PostgreSQL (Audit & Evidence)
- Simulation evidence MUST be written to `sim.evidence_pack`
- CLI executions MUST be written to `sim.cli_history`
- Production actions MUST be written to `prod.audit_event`
- These tables are append-only in v1

---

## 6. Release Discipline

- Releases are produced ONLY by simulation
- Production applies ONLY packaged releases
- Manifest validation is mandatory
- Hash mismatches MUST fail apply

---

## 7. Implementation Order (STRICT)

Implementation MUST follow this order:

1. Orchestrator core logic behind existing endpoints
2. Simulation execution and evidence persistence
3. CLI allowlist parser and orchestration
4. Release creation and submit
5. Production apply loop (may be stubbed but must audit)

UI and UX improvements are LAST.

---

## 8. Forbidden Activities

The following are explicitly forbidden:

- Adding new services
- Redesigning architecture
- Introducing queues, buses, or workflows
- Adding feature flags not in spec
- Changing API shapes without spec update
- Optimizing for performance before Golden Path passes
- Implementing v2 or enterprise features

---

## 9. Change Control

Any of the following requires:
- explicit human approval
- update to this constitution

- Architecture changes
- New components
- Changes to Golden Path semantics
- Changes to audit model

---

## 10. Definition of Done (v1)

The project is considered DONE when:

- Golden Path passes end-to-end
- All writes land in correct DB schemas
- `/cli/execute` drives the entire flow
- Production applies releases and audits result
- AI absence does not break the system

Until then, all work is incomplete.

---

## 11. Enforcement

This constitution overrides:
- code comments
- TODOs
- assumptions
- agent preferences

If uncertain:
→ follow the constitution
→ follow the spec
→ follow the Golden Path

