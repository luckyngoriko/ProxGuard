# ProxGuard Managed Mode (T-410)

> Version: 1.0 | Milestone 1 | 2026-01-26

---

## What is Managed Mode?

Managed Mode is ProxGuard's deployment model where a lightweight **Agent** runs on your VPS and manages the lifecycle of the **Production Runtime** container. The Agent handles pulling the correct runtime version, starting/restarting the container, and reporting health status — while all package verification, policy enforcement, and database writes remain inside the trusted Production Runtime.

---

## Components

| Component | Responsibility |
|-----------|----------------|
| **Orchestrator** | API, simulation, release creation (runs in ProxGuard cloud or self-hosted) |
| **Agent** | Runtime supervisor: pulls image, starts container, monitors health (runs on customer VPS) |
| **Production Runtime** | Inbox processing, integrity verification, policy enforcement, DB writes (started by Agent) |

```
┌─────────────────────────────────────────────────────────────┐
│                      Customer VPS                           │
│  ┌──────────────┐     ┌────────────────────────────────┐   │
│  │    Agent     │────▶│     Production Runtime         │   │
│  │  (supervisor)│     │  (inbox, policy, audit_event)  │   │
│  └──────────────┘     └────────────────────────────────┘   │
│         │                           │                       │
│         ▼                           ▼                       │
│   docker.sock                  /inbox volume                │
└─────────────────────────────────────────────────────────────┘

## Agent API (v1)

The Agent exposes a minimal HTTP API on port 8084 (by default).

| Method | Path | Description | Payload |
|--------|------|-------------|---------|
| GET | `/health` | Agent health | - |
| GET | `/status` | Runtime status (uptime, container ID) | - |
| POST | `/restart` | Force restart runtime | - |
| POST | `/set-config` | Update runtime configuration | `{"image": "...", "tag": "..."}` |
| POST | `/bootstrap` | Dev-only init check | - |

**Contract**: The Agent stores configuration state in-memory (backed by environment variables on startup). Using `/set-config` triggers immediate reconciliation: if the running container does not match the new configuration, it is recreated.
```

---

## Trust Boundary / Security Contract

| Layer | Trust Level | Guarantees |
|-------|-------------|------------|
| **Production Runtime** | HIGH | Verifies package integrity, enforces policy, writes audit events |
| **Agent** | LOW | Only lifecycle management — never reads package contents, never writes DB |

**Critical invariant**: The Agent NEVER:
- Validates or parses release packages
- Writes to the database
- Applies policy decisions
- Processes inbox files

All security-critical logic lives in the Production Runtime.

---

## Version Pinning Model

The Agent pulls a **pinned version** of the Production Runtime image:

```bash
# Example environment variables
PROD_IMAGE=proxguard/production
PROD_TAG=v1.2.3  # Pinned, not :latest in production
```

**Version upgrade flow**:
1. ProxGuard releases new runtime version
2. Customer updates `PROD_TAG` in agent config
3. Agent pulls new image on restart
4. Rollback: revert `PROD_TAG` to previous version

In dev/testing, `:latest` is acceptable. In production, always pin to a specific version.

---

## Bootstrap Prerequisites

**Minimum VPS requirements (v1)**:

| Requirement | Details |
|-------------|---------|
| OS | Ubuntu 22.04+ or Debian 12+ |
| Docker | Docker Engine 24+ with API access |
| Memory | 1GB minimum (2GB recommended) |
| Disk | 10GB for images and inbox storage |
| Network | Outbound HTTPS for image pulls |

**Required volumes**:
- `/inbox` — shared between Agent and Production Runtime
- Docker socket mount — Agent needs `/var/run/docker.sock` access

---

## Failure Modes

| Failure | Detection | Recovery |
|---------|-----------|----------|
| Docker not available | Agent startup fails | Install Docker, restart Agent |
| No internet / pull fails | Agent logs error, retries with backoff | Restore connectivity, Agent auto-retries |
| Runtime container crash | Agent health check fails | Agent auto-restarts container |
| Runtime image missing | Agent pulls on startup | Ensure `PROD_IMAGE:PROD_TAG` exists |
| Inbox volume not mounted | Runtime cannot process | Fix volume mount, restart |

**Agent auto-recovery**: On container crash, Agent will attempt restart with exponential backoff (max 5 retries, then permanent failure logged).

---

## What ProxGuard Managed Mode is NOT

| NOT this | Explanation |
|----------|-------------|
| Full server management | We don't manage your OS, SSH, users, or firewall |
| DNS provider | We don't provision or manage DNS records |
| SSL certificate manager | Bring your own certs or use separate tooling |
| Backup solution | We don't backup your data — that's your responsibility |
| CI/CD pipeline | We integrate with your pipeline, we don't replace it |
| Container orchestrator | No Kubernetes, Swarm — just single-container runtime |

ProxGuard Managed Mode is specifically for **secure, audited deployment of release packages** — nothing more, nothing less.
