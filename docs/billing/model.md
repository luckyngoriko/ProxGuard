# ProxGuard Billing Model v1

> Simple, transparent, no hidden fees.

---

## Pricing Philosophy

ProxGuard billing is based on **actual resource usage**, not opaque tiers. You pay for what you deploy.

---

## Pricing Table

| Component | Unit | Price (USD/month) |
|-----------|------|-------------------|
| **Base Service** | per service | $5.00 |
| **Replica** | per additional replica | $2.00 |
| **CPU** | per 100m | $0.50 |
| **Memory** | per 128Mi | $0.25 |
| **Storage** | per 1Gi | $0.10 |
| **DNS Zone** | per zone | $1.00 |
| **Ingress TLS** | per certificate | $2.00 |
| **Team Seat** | per additional member | $3.00 |

---

## How Costs Are Calculated

### Service Cost Formula

```
monthly_cost = base_service
             + (replicas - 1) × replica_price
             + (cpu_millicores / 100) × cpu_price
             + (memory_mi / 128) × memory_price
             + dns_zones × dns_price
             + tls_certs × tls_price
             + (team_members - 1) × seat_price
```

### Example Scenarios

#### 1. Small — Personal Blog
| Resource | Value | Cost |
|----------|-------|------|
| Base | 1 service | $5.00 |
| CPU | 250m | $1.25 |
| Memory | 256Mi | $0.50 |
| DNS | 1 zone | $1.00 |
| **Total** | | **$7.75/mo** |

#### 2. Startup — Multi-container App
| Resource | Value | Cost |
|----------|-------|------|
| Base | 3 services | $15.00 |
| Replicas | 2 per service | $6.00 |
| CPU | 1000m avg | $15.00 |
| Memory | 1Gi avg | $6.00 |
| DNS | 2 zones | $2.00 |
| TLS | 2 certs | $4.00 |
| Team | 3 members | $6.00 |
| **Total** | | **$54.00/mo** |

#### 3. Agency — 10 Client Sites
| Resource | Value | Cost |
|----------|-------|------|
| Base | 10 services | $50.00 |
| CPU | 500m avg | $25.00 |
| Memory | 512Mi avg | $10.00 |
| DNS | 10 zones | $10.00 |
| TLS | 10 certs | $20.00 |
| Team | 5 members | $12.00 |
| **Total** | | **$127.00/mo** |

#### 4. Enterprise — High-availability
| Resource | Value | Cost |
|----------|-------|------|
| Base | 20 services | $100.00 |
| Replicas | 3 avg | $80.00 |
| CPU | 2000m avg | $200.00 |
| Memory | 2Gi avg | $80.00 |
| DNS | 5 zones | $5.00 |
| TLS | 20 certs | $40.00 |
| Team | 15 members | $42.00 |
| **Total** | | **$547.00/mo** |

#### 5. Minimal — Static Site
| Resource | Value | Cost |
|----------|-------|------|
| Base | 1 service | $5.00 |
| CPU | 100m | $0.50 |
| Memory | 128Mi | $0.25 |
| **Total** | | **$5.75/mo** |

---

## Billing Plans

| Plan | Description |
|------|-------------|
| **standard** | Pay-as-you-go, monthly invoice |
| **prepaid** | Annual prepay, 15% discount |
| **enterprise** | Custom terms, SLA, dedicated support |

---

## No Hidden Fees

- ✅ No egress fees
- ✅ No build minute charges
- ✅ No surprise overages
- ✅ All prices include standard support

---

## Implementation Notes (Operator)

Pricing is defined in `services/proxguard-simulation/src/app.py`:

```python
PRICING = {
    "base_service": 5.00,
    "replica": 2.00,
    "cpu_100m": 0.50,
    "memory_128mi": 0.25,
    "storage_1gi": 0.10,
    "dns_zone": 1.00,
    "ingress_tls": 2.00,
    "team_seat": 3.00,
}
```

Simulation endpoint returns `estimated_cost` with full breakdown.
