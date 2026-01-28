# ANTIGRAVITY_EXECUTION_PROMPT.md
> ProxGuard — Execution Plan (End-to-End) — “Mature Product” Track
> Owner: Lachezar
> Executor: Antigravity (Opus 4.5)
> Style: deterministic, idempotent, observable
> Rule: NO “later”. Everything is in plan. If something is big → break into rev.1/rev.2, but still in plan.

---

## 0) Global Rules (Non-Negotiable)

– Everything must be **manifest-driven** and **simulation-first**.  
– All writes happen only through: **Run → Evidence → Release → Submit → Apply**.  
– Apply must be **idempotent** and **crash-safe** (already present; must stay).  
– Every feature must produce:
  1) code changes
  2) docs
  3) e2e verification scripts
  4) golden path regression
  5) evidence snippets (curl output, DB queries)

### Definition of Done (DoD) for every task
– `npm run build` passes (if frontend touched)  
– Golden Path passes: `tests/e2e/run-golden-path.sh` (or repo’s current path)  
– New E2E tests pass (task-specific)  
– OpenAPI updated and verified via `curl .../openapi.json`  
– No raw strings in UI (must be i18n keys)  
– Logs and audit events must include correlation keys (`run_id`, `release_id`, `workspace_id` where applicable)  
– All new docs are “customer friendly” + “operator notes” sections.

---

## 1) Current Baseline (Assumed True)
– Golden Path: PASS  
– Managed Agent: PASS (T-441)  
– Read Models: PASS (T-428)  
– Scope enforcement + UI awareness: PASS (T-438..T-440)  
– DNS Control Plane v1 with provider stub: PASS (T-412)  
– Frontend integrated with /services /audit: PASS (T-429..T-431+)  

If any of these fail during work:
– STOP
– fix regression
– re-run Golden Path
– only then proceed.

---

## 2) Major Deliverables (No Skips)

### D1 — Public “Service Manifest v1” (final, public)
### D2 — Runtime adapter deep-design (Docker/K8s/Nomad side-by-side)
### D3 — UX flow for “Deploy any container” (web + mobile)
### D4 — T-442 DNS Providers (pluggable, multi-provider, no lock-in)
### D5 — Billing model tied to runtimes & replicas
### D6 — Team & RBAC model (invites, roles, scopes)
### D7 — Public website + positioning (product marketing site + docs integration)
### D8 — Self-hosted deployment on TrueNAS (operator-grade install + verification)

---

## 3) Task Packs (Execute in Order)

# T-441A — Service Manifest v1 (FINAL, PUBLIC)
## Objective
Define the single canonical manifest format for deploying services across runtimes, used by UI buttons and by simulation/apply.

## Deliverables
– `docs/spec/service-manifest-v1.md` (public spec, examples, glossary)
– `libs/proxguard_manifest/` (Pydantic models + JSON schema export)
– Simulation updated to accept `kind: Service` and return normalized plan
– Policy engine rules updated to target Service Manifest fields (runtime-agnostic)
– E2E: `tests/e2e/run-service-manifest-tests.sh`

## Acceptance Criteria
– Schema validation catches missing/invalid fields with human error codes
– `simulate` returns: `normalized_manifest`, `plan[]`, `warnings[]`, `estimated_cost`
– Supports at minimum:
  – image, ports, env, secrets, volumes, healthcheck, scaling, resources
  – networking: dns + ingress
  – policies: allowPrivileged/hostNetwork/allowedPorts/hostpath restrictions
  – observability toggles
  – billing hints
– Golden Path passes

## Exact file targets (expected)
– `libs/proxguard_manifest/models.py`
– `libs/proxguard_manifest/schema.py`
– `services/proxguard-simulation/src/app.py`
– `services/proxguard-orchestrator/src/policy.py`
– `docs/spec/service-manifest-v1.md`
– `tests/e2e/run-service-manifest-tests.sh`

## Evidence Required
– `curl` of /runs with a Service manifest
– openapi confirms new schema fields
– plan output example
– golden path output

---

# T-441B — Runtime Adapter Deep Design (Docker/K8s/Nomad)
## Objective
Make runtime an adapter layer. No business logic inside adapter. Same manifest.

## Deliverables
– `docs/architecture/runtime-adapters.md` (side-by-side mapping tables)
– `libs/proxguard_runtime/` with interfaces:
  – `DockerRuntimeAdapter`
  – `KubernetesRuntimeAdapter`
  – `NomadRuntimeAdapter`
– “dry-run translation” capability for simulation
– Production apply uses adapter based on manifest runtime.type

## Acceptance Criteria
– Simulation can output a runtime-specific plan without applying
– Apply for Docker stays working
– K8s/Nomad implemented at least in “plan + validation + scaffold” (rev.1), with apply gated behind feature flags if needed, but included in plan and code
– Golden Path passes

## Exact file targets
– `libs/proxguard_runtime/base.py`
– `libs/proxguard_runtime/docker.py`
– `libs/proxguard_runtime/k8s.py`
– `libs/proxguard_runtime/nomad.py`
– `services/proxguard-simulation/src/app.py`
– `services/proxguard-production/src/app.py`
– `docs/architecture/runtime-adapters.md`

## Evidence Required
– Simulation output includes runtime plan sections for all 3 runtimes
– Docker apply works end-to-end

---

# T-441C — UX Flow “Deploy any container” (Web + Mobile)
## Objective
UI drives manifests behind buttons. Default is customer-friendly, advanced YAML is optional.

## Deliverables
– UI wizard screens:
  – template selection + “Any container”
  – container config (image/tag/ports/env/health)
  – runtime selection (Docker/K8s/Nomad) with safe defaults
  – DNS toggle (optional)
  – review screen showing generated manifest + plan preview
  – deploy screen: live timeline
– Mobile variant (intent same, layout different)
– i18n for all new copy
– E2E UI smoke test minimal: `tests/e2e/ui-deploy-any-container.smoke.md` (manual steps) + optional playwright if available

## Acceptance Criteria
– A non-technical user can deploy nginx in < 2 minutes
– “Advanced YAML edit” available but not default
– Permission-aware states (scopes) stay truthful (no fake controls)
– No raw strings
– Build passes

## Exact file targets
– `src/features/wizard/*`
– `src/features/service-detail/*`
– `docs/ui/deploy-any-container.md`
– `docs/mobile/deploy-any-container.md`

## Evidence Required
– screenshots of wizard steps
– sample generated manifest from UI
– timeline showing apply events

---

# T-442 — DNS Providers (Multi-provider Plugin Architecture)
## Objective
No lock-in. Customers keep existing DNS. ProxGuard supports multiple providers per workspace, per zone.

## Core idea
DNS is a control-plane with provider plugins:
– Provider = implementation of CRUD for zones/records
– Workspace stores provider credentials (token never logged, encrypted at rest if backend stores)
– DNS manifest references provider binding (not hard-coded)

## Deliverables
– `libs/proxguard_dns/providers/`:
  – `base.py` (DNSProvider interface)
  – `cloudflare.py` (real)
  – `henet.py` (real or staged with API skeleton + auth flow)
  – `manual.py` (no API: generates “instructions pack”)
– `docs/dns/providers.md` (capabilities matrix)
– UI: DNS provider setup UX (workspace settings)
– Simulation: diff calculation must call provider “read actual”
– Production: apply executes provider writes with idempotency + audit

## Acceptance Criteria
– Multiple providers can be configured
– Zone chooses provider binding explicitly
– Works without migration: attach existing zone
– Manual provider produces “do-these-records” output pack
– E2E tests:
  – stub provider already exists → extend to multi-provider
  – include at least one “real API” integration behind flag + mockable tests
– Golden Path passes

## Exact file targets
– `libs/proxguard_dns/provider.py` (or equivalent)
– `libs/proxguard_dns/providers/cloudflare.py`
– `libs/proxguard_dns/providers/henet.py`
– `services/proxguard-orchestrator/src/routes/dns.py` (if needed)
– `services/proxguard-production/src/app.py`
– `docs/dns/providers.md`
– `tests/e2e/run-dns-multiprovider-tests.sh`

## Evidence Required
– simulated diff for two different providers
– audit events show dns.apply results
– provider matrix doc excerpt

---

# T-443 — Billing Model (Runtimes & Replicas)
## Objective
Billing is product-critical. Must be in plan and integrated with manifests and audit.

## Deliverables
– `docs/billing/model.md` (simple, transparent)
– backend: `pricing_quote` derived from:
  – runtime type
  – replicas
  – resources (cpu/mem)
  – DNS zones count
  – team seats
– UI: pricing estimator in Review step
– Audit: quote included in release meta

## Acceptance Criteria
– Simulation returns `estimated_cost` consistently
– UI shows monthly estimate with explanation
– No hidden fees narrative
– Tests cover at least 5 scenarios (small → agency → enterprise)

---

# T-444 — Team Invites + RBAC (Scopes as product)
## Objective
Teams + invites + roles are required. Must integrate with scopes system already present.

## Deliverables
– roles: Owner/Admin/Operator/Viewer/Billing
– invites flow:
  – invite email (or placeholder)
  – accept invite
  – membership in workspace
– token scopes reflect role
– UI:
  – Team screen
  – Invites screen
  – Role change controls
– docs:
  – `docs/security/rbac.md`

## Acceptance Criteria
– Permission-aware UI states are correct for each role
– Scopes enforcement works end-to-end
– Support copy includes role and workspace id

---

# T-445 — Real Restart/Delete/Settings Endpoints (Truthful Controls)
## Objective
UI already has truthful disabled controls; now implement real endpoints safely.

## Deliverables
– Backend endpoints:
  – `POST /services/{id}/restart`
  – `DELETE /services/{id}`
  – `PATCH /services/{id}` settings
– Must be simulation-first for destructive changes:
  – “delete” creates release with delete action, then apply
– Audit records all actions

## Acceptance Criteria
– No direct “docker rm” from UI click; always via release pipeline
– Idempotent operations (restart safe)
– Tests: restart safety + delete safety + forbidden scopes

---

# T-446 — Public Website + Positioning
## Objective
ProxGuard must have a real website and docs integrated (not dev notes).

## Deliverables
– `site/` or `apps/website/` (choose stack)
– pages:
  – homepage (positioning)
  – how it works (manifest → simulate → apply)
  – pricing (from billing model)
  – docs portal (links to specs)
  – security + “What ProxGuard is NOT”
– CTA paths:
  – SaaS
  – Self-hosted
  – Managed agent

## Acceptance Criteria
– Clear narrative: “customer-friendly default”
– No confusing claims (not a PaaS, not a CDN, not a magic firewall)
– Multi-language readiness (keys prepared; actual translations can be AI-generated later)

---

# T-447 — Self-hosted on TrueNAS (Operator-grade)
## Objective
Lachezar deploys ProxGuard on his TrueNAS and tests with real apps.

## Deliverables
– `deploy/truenas/`:
  – compose file(s)
  – storage datasets mapping
  – reverse proxy integration (nginx/traefik)
  – update strategy
  – backup strategy
– `docs/selfhost/truenas.md`
– verification:
  – deploy + health
  – deploy real Ghost or WordPress via “Any container”
  – DNS integration optional

## Acceptance Criteria
– One command install (plus env file)
– Data persists across upgrades
– Golden path works on TrueNAS environment
– Support diagnostics export works

---

## 4) Execution Workflow (How Antigravity should work)

For each task:
1) Plan (rev.1) – list files, structs, endpoints
2) Implement
3) Add/Update docs
4) Add tests
5) Run:
   – Golden Path
   – task tests
   – scope tests
6) Provide evidence bundle:
   – commands + outputs (trimmed)
   – DB queries (SELECT)
   – key logs
7) Update `task.md` / `TASKS.md` with status

---

## 5) Output Contract (Antigravity must follow)

For each completed task return:

### Result Payload
– Status: COMPLETE / BLOCKED  
– Files changed (exact paths)  
– Acceptance criteria checklist  
– Verification commands + outputs  
– Next task start instructions  

If BLOCKED:
– exact error
– where it fails
– minimal fix

---

## 6) Start Now — Next Task
Begin with: **T-441A Service Manifest v1 (FINAL, PUBLIC)**.
Then proceed sequentially.

