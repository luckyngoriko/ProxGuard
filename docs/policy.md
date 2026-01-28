# ProxGuard Policy Engine (T-408)

> Version: policy-1.0.0 | Milestone 1 | 2026-01-25

This document describes the deterministic policy evaluation system.

---

## Overview

The Policy Engine evaluates deployment manifests and returns structured decisions:

| Decision | Behavior |
|----------|----------|
| **allow** | No violations, deploy proceeds |
| **warn** | Informational warnings, deploy proceeds (UI may require confirmation) |
| **block** | Hard violations, deploy is rejected |

---

## Policy Output Format

```json
{
  "decision": "allow|warn|block",
  "reasons": [
    {
      "code": "privileged_container",
      "message": "Container runs in privileged mode",
      "severity": "block",
      "fields": {"privileged": true}
    }
  ],
  "severity": "none|warn|block",
  "policy_version": "policy-1.0.0",
  "manifest_hash": "sha256:..."
}
```

---

## v1 Rule Set

### BLOCK Conditions

| Code | Trigger | Reason |
|------|---------|--------|
| `privileged_container` | `privileged: true` | Full host access |
| `host_network` | `network_mode: "host"` | Exposes all host ports |
| `docker_socket_mount` | Volume mounts `/var/run/docker.sock` | Container escape risk |
| `hostpath_violation` | hostPath mount outside `/data`, `/var/log` | Uncontrolled host access |
| `port_exposed_nonweb` | Exposes port not in {80, 443, 8080, 8443} | Non-web service exposure |

### WARN Conditions

| Code | Trigger | Reason |
|------|---------|--------|
| `env_secret_detected` | Env keys match `TOKEN\|SECRET\|PASSWORD\|KEY` | Potential secret in env |
| `image_latest_tag` | Image uses `:latest` or no tag | Non-deterministic |
| `no_healthcheck` | No healthcheck defined | Impacts observability |

---

## Manifest Input Format

```json
{
  "image": "myapp:v1.0.0",
  "ports": [{"host": 80, "container": 80}],
  "volumes": [{"source": "/data/app", "target": "/app/data"}],
  "env": {"DB_HOST": "postgres"},
  "privileged": false,
  "network_mode": "bridge",
  "healthcheck": {"test": ["CMD", "curl", "localhost"]}
}
```

---

## Integration Points

### Orchestrator (Simulation)

- Policy evaluated during `/runs` creation
- Result stored in `evidence.summary.policy`
- `policy_decision` returned in response

### Production (Apply)

- Policy re-evaluated before apply
- **block** → `audit_event.result = "reject"`, file moved to `_rejected/`
- **warn** → logged, `audit_event.details.policy_warn = true`, apply proceeds
- **allow** → apply proceeds normally

---

## Query Examples

```sql
-- Find policy-blocked releases
SELECT release_id, details->>'reason' as reason, ts
FROM prod.audit_event 
WHERE result = 'reject' AND details->>'reason' LIKE 'policy_block%'
ORDER BY ts DESC;

-- Find applies with warnings
SELECT release_id, details->>'policy_warn', ts
FROM prod.audit_event
WHERE result = 'ok' AND details->>'policy_warn' = 'true'
ORDER BY ts DESC;
```

---

## Determinism Guarantees

1. **Constant version**: `policy-1.0.0`
2. **Sorted reasons**: by (severity priority, code)
3. **Canonical input**: JSON with `sort_keys=True, separators=(',',':')`
4. **Manifest hash**: included in output for audit trail
