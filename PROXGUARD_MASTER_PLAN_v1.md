# ProxGuard – Master Execution Plan v1
Status: LOCKED
Version: 1.0
Audience: Antigravity (Opus 4.5), Core Team
Principle: No skipping. No “later”. No scope reduction.

---

## PRODUCT DEFINITION

ProxGuard is a **universal, declarative application control plane** that allows
customers to safely deploy, simulate, operate, and govern applications
across **any runtime**, **any DNS provider**, and **any environment**
without lock-in, hidden coupling, or unsafe automation.

UX philosophy: *Calm, truthful, reversible, supportable.*

---

## COMPLETED PHASES (REFERENCE)

- T-409 Manifest Templates
- T-412 DNS Control Plane v1
- T-420–T-427 Frontend Foundation
- T-428 Backend Read Models
- T-430 Audit Timeline UX
- T-431 UX Safety & Truthful Controls
- T-432 Empty States & First-Time UX
- T-434 Onboarding & Token UX
- T-435 Account & Token Lifecycle
- T-436 Multi-Environment Profiles
- T-437 Workspaces & Identity
- T-438 Scopes Enforcement + UI Awareness
- T-439 Permissions Copy & Supportability
- T-440 Support-Grade Error Taxonomy
- T-441 Managed Agent UX (Bootstrap loop closed)

These are considered **DONE** and form the foundation.

---

# PHASE 1 – CORE CONTRACTS (NON-NEGOTIABLE)

## T-441A Formal Spec: Service Manifest v1 (PUBLIC)

### Goal
Define a **final, public, versioned contract** for deploying *any* application.

### Scope
- Single source of truth for:
  - runtime config
  - networking
  - env vars
  - resources
  - health checks
  - scaling
- MUST be runtime-agnostic.

### MUST Support
- Docker
- Kubernetes
- Nomad
- Future runtimes via adapters

### Non-Goals
- Runtime-specific hacks
- Provider-specific fields

### Deliverables
- `docs/specs/service-manifest-v1.md`
- JSON Schema
- Examples:
  - static site
  - API
  - worker
  - multi-container app

### Acceptance Criteria
- One manifest can target multiple runtimes
- No runtime-specific leakage
- Public + stable

---

## T-441B Runtime Adapter Deep Design

### Goal
Ensure **Docker, Kubernetes, Nomad** are first-class and equal.

### ArchitectureManifest
↓
Planner
↓
Runtime Adapter
├── DockerAdapter
├── KubernetesAdapter
└── NomadAdapter
### Each Adapter MUST Define
- deploy()
- stop()
- restart()
- scale()
- status()
- logs()

### Deliverables
- `docs/architecture/runtime-adapters.md`
- Side-by-side behavior table
- Failure semantics (what happens when X fails)

### Acceptance Criteria
- Same manifest → different runtime, same intent
- Deterministic behavior
- Test matrix per adapter

---

# PHASE 2 – DEPLOYMENT & SIMULATION ENGINE

## T-443 Universal Simulation Engine

### Goal
Simulate **before** anything touches infrastructure.

### Simulation MUST Cover
- Image pull
- Port conflicts
- Resource limits
- DNS propagation intent
- Policy violations
- Runtime incompatibilities

### Output
- Human-readable plan
- Machine-readable diff
- Risk flags (low / medium / high)

### Acceptance Criteria
- No deploy without simulation
- Simulation artifacts stored & auditable

---

## T-444 Start / Stop / Restart Semantics

### Goal
Define **truthful control semantics** across runtimes.

### Rules
- Restart ≠ Redeploy
- Stop ≠ Delete
- Delete is irreversible and gated

### Deliverables
- Control matrix
- UX mapping
- Backend semantics

---

# PHASE 3 – UX SYSTEM (NOT BASIC)

## T-445 Design Language System v1

### Goal
Create a **distinct, mature design language**.

### Includes
- Color system
- Typography
- Spacing
- Motion
- Status language
- Error tone
- Safety patterns

### Deliverables
- `docs/design-language.md`
- Component philosophy
- Figma-ready tokens

### Acceptance Criteria
- Recognizable visual identity
- Consistent across Web & Managed UX
- Calm under failure

---

## T-446 Deploy Any Container UX Flow

### UX Flow
1. Choose runtime
2. Paste image / source
3. Configure ports/env/resources
4. Simulate
5. Deploy
6. Observe

### MUST Handle
- Unknown containers
- No defaults assumed
- Explain risks

---

# PHASE 4 – DNS PROVIDER SYSTEM (NO LOCK-IN)

## T-442 DNS Providers – Full Architecture

### Business Rule
Customers already have DNS. **We adapt. We do not migrate.**

### Provider Model
DNSProvider
├── Cloudflare
├── HE.net
├── Generic RFC-compliant
└── Custom API
### Features
- Multiple providers per workspace
- Per-service DNS binding
- Read-only verification mode
- Zero forced migration

### Acceptance Criteria
- Cloudflare NOT required
- MSP-friendly
- Free tier works with existing DNS

---

# PHASE 5 – BILLING (CORE, NOT OPTIONAL)

## T-447 Billing Model

### Billing Dimensions
- Runtime type
- Replicas
- Managed vs self-hosted
- Simulation volume
- DNS providers

### Deliverables
- Billing spec
- Metering model
- UX for limits & overages

---

# PHASE 6 – TEAM, INVITES, RBAC

## T-448 Teams & RBAC Model

### Roles
- Owner
- Admin
- Operator
- Viewer

### Features
- Invites
- Role changes
- Audit trail

### Acceptance Criteria
- Enterprise-ready
- MSP-ready
- No shared tokens

---

# PHASE 7 – WEBSITE & POSITIONING

## T-449 Public Website

### Pages
- Homepage
- Product
- Pricing
- Docs
- Trust / Security

### Messaging
- No lock-in
- Safety first
- Infrastructure as intent

---

# PHASE 8 – SELF-HOSTED (TRUENAS)

## T-450 Self-Hosted Deployment

### Targets
- TrueNAS SCALE
- Docker Compose
- Air-gapped option

### UX
- Installer
- Upgrade flow
- Backup & restore

### Acceptance Criteria
- You can run it on your own infra
- No SaaS dependency

---

## GLOBAL NON-NEGOTIABLE RULES

- No vendor lock-in
- No destructive defaults
- UX must explain consequences
- Every action auditable
- Supportability is a feature

---

END OF PLAN
