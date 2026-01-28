# ProxGuard Service Manifest v1 Specification

> Version: proxguard.io/v1 | Status: **STABLE** | Last Updated: 2026-01-28

The canonical manifest format for deploying services across runtimes (Docker, Kubernetes, Nomad).

---

## Quick Start

```yaml
apiVersion: proxguard.io/v1
kind: Service
metadata:
  name: my-app
  project: website-prod
spec:
  image:
    name: nginx
    tag: "1.25"
  ports:
    - containerPort: 80
      public: true
```

---

## Schema Overview

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `apiVersion` | string | ✓ | Must be `proxguard.io/v1` |
| `kind` | string | ✓ | Must be `Service` |
| `metadata` | object | ✓ | Service identification |
| `spec` | object | ✓ | Service specification |

---

## Metadata

```yaml
metadata:
  name: my-app          # Required, DNS-compatible (a-z, 0-9, -)
  project: website-prod # Required, project identifier
  environment: production  # Optional, default: production
  labels:               # Optional key-value pairs
    app: my-app
    tier: frontend
```

---

## Spec Fields

### Runtime

```yaml
spec:
  runtime:
    type: docker | kubernetes | nomad  # Default: docker
    profile: default                    # Maps to Workspace/Agent
```

### Image

```yaml
spec:
  image:
    name: nginx         # Required
    tag: "1.25"         # Default: latest
    pullPolicy: always | if_not_present | never  # Default: if_not_present
```

### Ports

```yaml
spec:
  ports:
    - name: http          # Optional reference name
      containerPort: 80   # Required (1-65535)
      hostPort: 8080      # Optional (1-65535)
      public: true        # Default: false
      protocol: tcp | udp # Default: tcp
```

### Environment & Secrets

```yaml
spec:
  env:
    - name: NODE_ENV
      value: production
  
  secrets:
    - name: DATABASE_URL           # Env var name
      source: secret://db/prod/url # Secret URI
```

### Volumes

```yaml
spec:
  volumes:
    - name: data
      mountPath: /var/lib/data  # Required
      size: 10Gi                # Optional
      persistent: true          # Default: false
      hostPath: /data/app       # Optional (triggers policy check)
```

### Healthcheck

```yaml
spec:
  healthcheck:
    type: http | tcp | exec  # Default: http
    path: /health            # For http
    port: http               # Port name or number
    command: ["cmd"]         # For exec type
    interval: 10s
    timeout: 2s
    retries: 3               # 1-10
```

### Scaling

```yaml
spec:
  scaling:
    replicas: 2           # Default: 1 (0-100)
    autoscale:
      enabled: false
      minReplicas: 1
      maxReplicas: 10
      targetCPU: 80       # Percentage
```

### Resources

```yaml
spec:
  resources:
    cpu: "500m"      # Millicores or whole (e.g., "1")
    memory: "512Mi"  # Mi or Gi
```

### Networking

```yaml
spec:
  networking:
    dns:
      enabled: true
      zone: example.com
      record: app.example.com
      provider: cloudflare-main  # Provider binding ID
    ingress:
      enabled: true
      tls: true
      annotations: {}
```

### Lifecycle

```yaml
spec:
  lifecycle:
    restartPolicy: always | on_failure | never
    deployStrategy: rolling | recreate | blue_green
```

### Policies

```yaml
spec:
  policies:
    allowPrivileged: false    # BLOCK if true
    allowHostNetwork: false   # BLOCK if true
    allowedPorts: [80, 443]   # Public port whitelist
    allowedHostPaths:         # hostPath mount whitelist
      - /data
      - /var/log
```

### Billing

```yaml
spec:
  billing:
    plan: free | standard | pro | enterprise
    billableUnits:
      replicas: true
      cpu: true
      memory: true
      storage: false
```

### Observability

```yaml
spec:
  observability:
    logs: true
    metrics: true
    traces: false
```

---

## Validation Error Codes

| Code | Field | Description |
|------|-------|-------------|
| E001 | apiVersion | Invalid API version |
| E004 | metadata.name | Invalid name (must be DNS-compatible) |
| E005 | metadata.project | Missing project |
| E100 | spec.image | Missing image configuration |
| E101 | spec.image.name | Missing image name |
| E201 | spec.ports.containerPort | Invalid container port |
| E401 | spec.secrets.source | Source must start with `secret://` |
| E501 | spec.healthcheck.port | Port not found in declared ports |

---

## Simulation Response

```json
{
  "run_id": "run_abc123",
  "status": "passed",
  "normalized_manifest": { ... },
  "plan": [
    {"step": 1, "action": "pull_image", "target": "nginx:1.25"},
    {"step": 2, "action": "deploy_service", "target": "my-app", "replicas": 2}
  ],
  "warnings": [
    {"code": "W003_SINGLE_REPLICA", "message": "Single replica - no high availability"}
  ],
  "estimated_cost": {
    "monthly_estimate_usd": 12.50,
    "breakdown": { ... }
  }
}
```

---

## Full Example

```yaml
apiVersion: proxguard.io/v1
kind: Service

metadata:
  name: my-app
  project: website-prod
  environment: production
  labels:
    app: my-app
    tier: frontend

spec:
  runtime:
    type: docker
    profile: default

  image:
    name: nginx
    tag: "1.25"
    pullPolicy: if_not_present

  ports:
    - name: http
      containerPort: 80
      public: true
      protocol: tcp

  env:
    - name: NODE_ENV
      value: production

  secrets:
    - name: DATABASE_URL
      source: secret://db/prod/url

  volumes:
    - name: data
      mountPath: /var/lib/data
      size: 10Gi
      persistent: true

  healthcheck:
    type: http
    path: /health
    port: http
    interval: 10s
    timeout: 2s
    retries: 3

  scaling:
    replicas: 2
    autoscale:
      enabled: false

  resources:
    cpu: "500m"
    memory: "512Mi"

  networking:
    dns:
      enabled: true
      zone: example.com
      record: app.example.com
    ingress:
      enabled: true
      tls: true

  lifecycle:
    restartPolicy: always
    deployStrategy: rolling

  policies:
    allowPrivileged: false
    allowHostNetwork: false
    allowedPorts: [80, 443]

  billing:
    plan: standard
    billableUnits:
      replicas: true
      cpu: true
      memory: true

  observability:
    logs: true
    metrics: true
    traces: false
```

---

## Glossary

| Term | Definition |
|------|------------|
| **Manifest** | YAML/JSON declaration of desired service state |
| **Normalize** | Convert manifest to policy-compatible flat structure |
| **Plan** | Ordered list of actions to reach desired state |
| **Runtime** | Target platform (Docker, Kubernetes, Nomad) |
| **Profile** | Workspace/Agent binding for execution context |

---

## Operator Notes

- JSON Schema available at `/openapi.json` (ServiceManifest definition)
- Manifests are validated before simulation
- All simulation responses include `estimated_cost`
- Policy checks use normalized manifest (runtime-agnostic)
