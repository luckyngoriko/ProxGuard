# T-442: DNS Provider Abstraction & BYO-DNS Strategy

## 1. Context & Core Principle

### The Problem
Customers have existing DNS providers. They will not:
- Migrate DNS to a new provider
- Accept vendor lock-in
- Be forced into Cloudflare (or any single vendor)

MSPs and enterprises operate **multiple DNS providers in parallel**.

### Core Principle (Non-Negotiable)

> **DNS in ProxGuard is Bring-Your-Own-DNS.**
> ProxGuard enforces desired state. ProxGuard never owns DNS.

---

## 2. Architecture Spec

### 2.1 DNSProvider Interface

```python
from abc import ABC, abstractmethod
from typing import Optional
from enum import Enum

class RecordType(Enum):
    A = "A"
    AAAA = "AAAA"
    CNAME = "CNAME"
    TXT = "TXT"
    MX = "MX"
    SRV = "SRV"

class DNSRecord:
    name: str           # e.g., "www"
    record_type: RecordType
    content: str        # e.g., "192.168.1.1"
    ttl: int = 300
    proxied: Optional[bool] = None  # Provider-specific, optional

class DNSProvider(ABC):
    """Abstract interface for all DNS providers."""
    
    @property
    @abstractmethod
    def provider_id(self) -> str:
        """Unique provider identifier, e.g., 'cloudflare', 'route53'"""
        pass
    
    @property
    @abstractmethod
    def capabilities(self) -> set[str]:
        """Set of capability strings this provider supports."""
        pass
    
    @abstractmethod
    async def validate_credentials(self) -> bool:
        """Test if credentials are valid. No side effects."""
        pass
    
    @abstractmethod
    async def list_zones(self) -> list[str]:
        """List all zones accessible with current credentials."""
        pass
    
    @abstractmethod
    async def get_records(self, zone: str) -> list[DNSRecord]:
        """Read current records for a zone."""
        pass
    
    @abstractmethod
    async def apply_records(
        self, 
        zone: str, 
        desired: list[DNSRecord],
        dry_run: bool = False
    ) -> ApplyResult:
        """Apply desired state. Returns diff + result."""
        pass
    
    @abstractmethod
    async def verify_propagation(
        self, 
        zone: str, 
        record: DNSRecord,
        timeout_s: int = 120
    ) -> bool:
        """Verify record has propagated (live DNS query)."""
        pass
```

### 2.2 Provider Registry

```python
class ProviderRegistry:
    """Central registry for DNS providers."""
    
    _providers: dict[str, type[DNSProvider]] = {}
    
    @classmethod
    def register(cls, provider_class: type[DNSProvider]):
        """Register a provider implementation."""
        instance = provider_class.__new__(provider_class)
        cls._providers[instance.provider_id] = provider_class
    
    @classmethod
    def get(cls, provider_id: str) -> type[DNSProvider]:
        """Get provider class by ID."""
        if provider_id not in cls._providers:
            raise UnknownProviderError(provider_id)
        return cls._providers[provider_id]
    
    @classmethod
    def list_all(cls) -> list[str]:
        """List all registered provider IDs."""
        return list(cls._providers.keys())
```

### 2.3 Capability Model

| Capability | Description | Required |
|------------|-------------|----------|
| `read_zones` | List accessible zones | ✅ |
| `read_records` | Read existing records | ✅ |
| `write_records` | Create/update/delete records | ✅ |
| `proxied_mode` | CDN/proxy toggle (CF-specific) | ❌ |
| `api_shield` | WAF/security features | ❌ |
| `dnssec` | DNSSEC management | ❌ |
| `bulk_import` | Bulk record operations | ❌ |

Core logic **only depends on required capabilities**.

---

## 3. Provider Tiers

### Tier 1: Native Providers
**Examples:** Cloudflare, Route53, Google Cloud DNS, Azure DNS, HE.net

| Aspect | Specification |
|--------|---------------|
| **Integration** | Direct API, SDK, or official library |
| **Capabilities** | Full read/write, zone listing, verification |
| **UX** | "Connect → Test → Deploy" in < 2 min |
| **Support** | First-party support, SLA-backed |
| **Security** | API tokens with scoped permissions |

### Tier 2: Generic API Providers
**Examples:** Custom RFC 2136, PowerDNS, BIND REST, ISPConfig

| Aspect | Specification |
|--------|---------------|
| **Integration** | Configurable REST/RFC endpoint |
| **Capabilities** | Basic CRUD, may lack zone listing |
| **UX** | Manual zone entry, extended testing |
| **Support** | Community + self-service |
| **Security** | Customer-provided auth mechanism |

### Tier 3: Managed Agent Executor
**Description:** ProxGuard Agent executes DNS scripts on customer infrastructure.

| Aspect | Specification |
|--------|---------------|
| **Integration** | Agent runs local scripts (nsupdate, API calls) |
| **Capabilities** | Whatever customer script provides |
| **UX** | Customer supplies script, ProxGuard orchestrates |
| **Support** | Customer owns script, ProxGuard owns execution |
| **Security** | Script runs in customer environment, air-gapped okay |

> **Tier 3 is the universal escape hatch.** Any DNS provider works if you can script it.

---

## 4. Manifest Model (Invariance Proof)

### 4.1 The Rule

> **Manifests are provider-agnostic. Always.**
> Provider config lives in workspace settings, never in manifests.

### 4.2 Example Manifest

```yaml
# dns_zone.yaml - NO VENDOR FIELDS
apiVersion: proxguard.io/v1
kind: DNSZone
metadata:
  name: example-zone
spec:
  zone: example.com
  records:
    - name: www
      type: A
      content: 203.0.113.50
      ttl: 300
    - name: api
      type: CNAME
      content: api.backend.example.com
      ttl: 300
    - name: mail
      type: MX
      content: mail.example.com
      priority: 10
      ttl: 3600
```

### 4.3 Provider Config (Separate)

```yaml
# workspace-settings.yaml (NOT in manifest)
dns_providers:
  - id: prod-dns
    provider: cloudflare
    credential_ref: vault://dns/cloudflare-prod
    zones:
      - example.com
      - example.org
```

### 4.4 Invariance Guarantees

| ❌ Forbidden | ✅ Allowed |
|--------------|------------|
| `provider: cloudflare` in manifest | `provider: cloudflare` in workspace config |
| `cf_proxy: true` in record | Provider applies defaults from config |
| `zone_id: abc123` in manifest | Zone resolved at runtime from provider |

---

## 5. UX Flow (Customer-Facing)

### Step 1: Add a DNS Provider

1. Go to **Settings → DNS Providers**
2. Click **"Add Provider"**
3. Select your provider (Cloudflare, Route53, HE.net, or "Custom API")
4. Enter your API credentials
5. ProxGuard tests the connection immediately

### Step 2: Test Credentials

ProxGuard automatically:
- Verifies read access to your zones
- Checks write permission (optional test record)
- Shows exactly what permissions are available

### Step 3: Attach a Zone

1. Go to **Workspaces → Your Workspace**
2. Under "DNS Zones", click **"Attach Zone"**
3. Select the provider and zone
4. ProxGuard imports current records as baseline

### Step 4: Deploy an App That Touches DNS

1. Your manifest includes DNS records
2. Run simulation → ProxGuard shows what will change
3. Approve → ProxGuard applies changes via your provider
4. ProxGuard verifies propagation automatically

---

## 6. Security Model

| Requirement | Implementation |
|-------------|----------------|
| **Storage** | Encrypted at rest, never in manifests |
| **Scopes** | Minimum required permissions per provider |
| **Verification** | Read-back + live DNS query mandatory |
| **Audit** | All DNS mutations logged with before/after |

### What ProxGuard Does NOT Trust

- Provider API response alone → verify via live DNS
- Credential validity long-term → re-validate before apply
- Zone ownership claims → cross-check with workspace config

---

## 7. What ProxGuard Is NOT (DNS Context)

| ProxGuard Is NOT | Clarification |
|------------------|---------------|
| **A DNS Host** | We don't run nameservers. Your provider does. |
| **A Registrar** | We don't sell or transfer domains. |
| **Replacing Your DNS** | We work with your existing provider. |
| **Owning Your Zones** | You own zones. We enforce desired state. |
| **Cloudflare-only** | Cloudflare is one provider, not the product. |

---

## 8. Next Tasks

| Task | Description |
|------|-------------|
| **T-443** | Implement `DNSProvider` interface + Cloudflare adapter |
| **T-444** | Implement HE.net adapter (Tier 1 validation) |
| **T-445** | Implement Tier 3 Agent executor (script runner) |
| **T-446** | Provider registry + workspace config UI |
| **T-447** | Read-back verification + propagation checker |
| **T-448** | Audit logging for DNS operations |
| **T-449** | E2E test: multi-provider workspace |
