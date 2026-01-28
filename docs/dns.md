# DNS Control Plane (v1)

ProxGuard v1 introduces a managed DNS Control Plane, allowing you to define DNS zones declaratively alongside your application deployments.

## Concepts

### Managed DNS
ProxGuard treats DNS records as **Infrastructure as Code**. You define the desired state of your zone, and ProxGuard ensures the provider matches that state.

- **Source of Truth**: The `dns_zone` manifest in your repository.
- **Reconciliation**: ProxGuard calculates the difference between your manifest and the actual records, applying only necessary changes (idempotent).
- **Safety**: "Strict" mode deletes unknown records (Managed Zone), while "Overlay" mode (future) only managing specific records. **v1 is Strict Mode.**

## Manifest Specification

To manage a DNS zone, create a JSON/YAML file with `kind: dns_zone`.

```yaml
kind: dns_zone
spec:
  domain: example.com
  records:
    - type: A
      name: "@"              # Root
      value: "1.2.3.4"
      ttl: 3600
    - type: CNAME
      name: "www"
      value: "@"
    - type: MX
      name: "@"
      value: "mail.example.com"
      priority: 10
```

### Supported Record Types
- **A**: IPv4 Address
- **AAAA**: IPv6 Address
- **CNAME**: Canonical Name (Alias)
- **TXT**: Text Record (SPF, verification)
- **MX**: Mail Exchange
- **NS**: Nameserver delegation
- **SRV**: Service Locator
- **CAA**: Certificate Authority Authorization
- **PTR**: Pointer (Reverse DNS)

## Workflow

1.  **Plan**: Submit your manifest to the Simulation API (`proxguard-cli run`).
    - The CLI will output a **Plan** showing what records will be Created or Deleted.
2.  **Approve**: If the plan looks correct, approve the run.
3.  **Apply**: ProxGuard Production service will apply the changes to the configured provider (e.g., HE.net).

## Providers
v1 currently supports:
- **HE.net** (Hurricane Electric) - *Stub Implementation in v1*

Future support planned for Cloudflare, Route53, etc.
