# ProxGuard Supported Platforms

ProxGuard Managed Mode follows a tiered support model.

## Support Tiers

| Tier | Name | Description | SLA / Guarantees |
|------|------|-------------|------------------|
| **1** | **Production** | Officially supported platforms. Tested in CI. | Enterprise SLA. Idempotency & Stability guaranteed. |
| **2** | **Best Effort** | Known to work, but not strictly tested. | Use at your own risk. Community support. |
| **3** | **Dev Only** | For development and testing environments. | No production support. |

## Tier 1: Supported (Production)

These platforms are verified with every release.

- **Ubuntu**: 20.04 LTS, 22.04 LTS
- **Debian**: 11 (Bullseye), 12 (Bookworm)
- **RHEL / CentOS**: 8, 9 (and compatible clones via `linux-rhel` provider)
- **Rocky Linux / AlmaLinux**: 8, 9
- **SUSE**: SLES 15, OpenSUSE Leap 15.x

**Requirements:**
- Architecture: x86_64 (amd64)
- Kernel: 5.4+ (Standard for these distros)
- Docker: Engine 24.0+ (Installed automatically if missing)

## Tier 2: Best Effort

- **Fedora**: Recent versions (38+)
- **Arch Linux**: Recent rolling releases
- **Other SystemD-based Linux**: May work if Docker is pre-installed.

## Tier 3: Dev Only

- **macOS**: 12+ (Requires Docker Desktop)
- **Windows**: 10/11 with WSL2 (Requires Docker Desktop)

---

## Unsupported

- **Bare-metal Kubernetes**: Use the Helm Chart (separate product).
- **Windows Native**: Not supported (must use WSL2).
- **Non-SystemD Linux**: Not supported (e.g. Alpine Host, though Alpine container is used).
