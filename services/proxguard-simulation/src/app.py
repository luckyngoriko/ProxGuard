from fastapi import FastAPI
from pydantic import BaseModel
from hashlib import sha256
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import uuid

app = FastAPI(title="ProxGuard Simulation", version="1.1.0")


class SimRequest(BaseModel):
    change_ref: str
    smoke: bool = True
    workspace_id: str | None = None
    manifest: Optional[Dict[str, Any]] = None  # T-408: manifest for policy evaluation


# =============================================================================
# T-441A: Cost Estimation
# =============================================================================

# Pricing per unit per month (USD)
PRICING = {
    "base_service": 5.00,
    "replica": 2.00,
    "cpu_100m": 0.50,
    "memory_128mi": 0.25,
    "storage_1gi": 0.10,
    "dns_zone": 1.00,
    "ingress_tls": 2.00,
    "team_seat": 3.00,  # T-443: per additional team member
}


def _parse_cpu(cpu_str: str) -> int:
    """Parse CPU string to millicores (e.g., '500m' -> 500, '1' -> 1000)."""
    if cpu_str.endswith("m"):
        return int(cpu_str[:-1])
    return int(float(cpu_str) * 1000)


def _parse_memory(mem_str: str) -> int:
    """Parse memory string to Mi (e.g., '512Mi' -> 512, '1Gi' -> 1024)."""
    if mem_str.endswith("Gi"):
        return int(float(mem_str[:-2]) * 1024)
    elif mem_str.endswith("Mi"):
        return int(mem_str[:-2])
    return 512  # Default


def estimate_cost(normalized: Dict[str, Any]) -> Dict[str, Any]:
    """Estimate monthly cost from normalized manifest."""
    breakdown = {}
    total = 0.0
    
    # Base service cost
    breakdown["base_service"] = PRICING["base_service"]
    total += PRICING["base_service"]
    
    # Replicas
    replicas = normalized.get("replicas", 1)
    if replicas > 1:
        extra_replicas = replicas - 1
        replica_cost = extra_replicas * PRICING["replica"]
        breakdown["replicas"] = {"count": replicas, "cost": replica_cost}
        total += replica_cost
    
    # CPU
    resources = normalized.get("resources", {})
    cpu_str = resources.get("cpu", "500m")
    cpu_millicores = _parse_cpu(cpu_str)
    cpu_units = cpu_millicores / 100
    cpu_cost = cpu_units * PRICING["cpu_100m"]
    breakdown["cpu"] = {"value": cpu_str, "cost": round(cpu_cost, 2)}
    total += cpu_cost
    
    # Memory
    mem_str = resources.get("memory", "512Mi")
    mem_mi = _parse_memory(mem_str)
    mem_units = mem_mi / 128
    mem_cost = mem_units * PRICING["memory_128mi"]
    breakdown["memory"] = {"value": mem_str, "cost": round(mem_cost, 2)}
    total += mem_cost
    
    # DNS
    if normalized.get("networking", {}).get("dns", {}).get("enabled"):
        breakdown["dns_zone"] = PRICING["dns_zone"]
        total += PRICING["dns_zone"]
    
    # Ingress TLS
    if normalized.get("networking", {}).get("ingress", {}).get("tls"):
        breakdown["ingress_tls"] = PRICING["ingress_tls"]
        total += PRICING["ingress_tls"]
    
    return {
        "monthly_estimate_usd": round(total, 2),
        "breakdown": breakdown,
        "billing_plan": normalized.get("billing", {}).get("plan", "standard")
    }


# =============================================================================
# T-441A: Plan Generation
# =============================================================================

def generate_plan(normalized: Dict[str, Any], runtime: str) -> List[Dict[str, Any]]:
    """Generate execution plan for the deployment."""
    plan = []
    name = normalized.get("name", "service")
    
    # Image pull
    plan.append({
        "step": 1,
        "action": "pull_image",
        "target": normalized.get("image", "unknown"),
        "runtime": runtime,
        "description": f"Pull container image"
    })
    
    # Create volumes (if any)
    volumes = normalized.get("volumes", [])
    for i, vol in enumerate(volumes):
        plan.append({
            "step": len(plan) + 1,
            "action": "create_volume",
            "target": vol.get("target", f"volume-{i}"),
            "runtime": runtime,
            "description": f"Create volume mount"
        })
    
    # Create/update service
    plan.append({
        "step": len(plan) + 1,
        "action": "deploy_service",
        "target": name,
        "runtime": runtime,
        "replicas": normalized.get("replicas", 1),
        "description": f"Deploy service with {normalized.get('replicas', 1)} replica(s)"
    })
    
    # DNS (if enabled)
    dns_config = normalized.get("networking", {}).get("dns", {})
    if isinstance(dns_config, dict) and dns_config.get("enabled"):
        plan.append({
            "step": len(plan) + 1,
            "action": "configure_dns",
            "target": dns_config.get("record", ""),
            "zone": dns_config.get("zone", ""),
            "description": "Configure DNS record"
        })
    
    # Ingress (if enabled)
    ingress_config = normalized.get("networking", {}).get("ingress", {})
    if isinstance(ingress_config, dict) and ingress_config.get("enabled"):
        plan.append({
            "step": len(plan) + 1,
            "action": "configure_ingress",
            "target": name,
            "tls": ingress_config.get("tls", True),
            "description": "Configure ingress/load balancer"
        })
    
    # Health check verification
    if normalized.get("healthcheck"):
        plan.append({
            "step": len(plan) + 1,
            "action": "verify_health",
            "target": name,
            "description": "Verify service health check"
        })
    
    return plan


# =============================================================================
# T-441A: Warnings Extraction
# =============================================================================

def extract_warnings(normalized: Dict[str, Any]) -> List[Dict[str, str]]:
    """Extract warnings from manifest (soft issues, not blocking)."""
    warnings = []
    
    # Check for :latest tag
    image = normalized.get("image", "")
    if ":latest" in image or ":" not in image:
        warnings.append({
            "code": "W001_LATEST_TAG",
            "message": "Image uses ':latest' or no tag - non-deterministic deployments",
            "field": "spec.image.tag"
        })
    
    # Check for missing healthcheck
    if not normalized.get("healthcheck"):
        warnings.append({
            "code": "W002_NO_HEALTHCHECK",
            "message": "No healthcheck defined - impacts observability",
            "field": "spec.healthcheck"
        })
    
    # Check for single replica
    if normalized.get("replicas", 1) == 1:
        warnings.append({
            "code": "W003_SINGLE_REPLICA",
            "message": "Single replica - no high availability",
            "field": "spec.scaling.replicas"
        })
    
    # Check for potential secrets in env
    env = normalized.get("env", {})
    secret_patterns = ["TOKEN", "SECRET", "PASSWORD", "KEY", "CREDENTIAL"]
    for key in env.keys() if isinstance(env, dict) else []:
        for pattern in secret_patterns:
            if pattern in key.upper():
                warnings.append({
                    "code": "W004_ENV_SECRET",
                    "message": f"Environment variable '{key}' may contain a secret",
                    "field": f"spec.env.{key}"
                })
                break
    
    return warnings


# =============================================================================
# Simulation Endpoint
# =============================================================================

@app.post("/simulate")
def simulate(req: SimRequest):
    """Run simulation and return evidence.
    
    T-408: Now accepts optional manifest for policy evaluation.
    T-441A: Returns normalized_manifest, plan[], warnings[], estimated_cost.
    """
    now = datetime.now(timezone.utc).isoformat()
    inputs_hash = "sha256:" + sha256(req.change_ref.encode()).hexdigest()
    outputs_hash = "sha256:" + sha256((req.change_ref + "|out").encode()).hexdigest()
    run_id = f"run_{uuid.uuid4().hex[:12]}"
    
    # Default manifest if none provided (for backwards compatibility)
    req_manifest = req.manifest or {
        "image": "app:v1.0.0",
        "ports": [{"host": 80, "container": 80}],
        "env": {},
        "volumes": [],
        "privileged": False,
        "network_mode": "bridge",
        "healthcheck": {"test": ["CMD", "curl", "-f", "http://localhost/health"]},
    }
    
    kind = req_manifest.get("kind", "deployment")
    
    # ------------------------------------------------------------------
    # T-441A: Service Manifest v1 Handling
    # ------------------------------------------------------------------
    if kind == "Service":
        from libs.proxguard_manifest.models import ServiceManifest, normalize_manifest
        from libs.proxguard_manifest.schema import validate_manifest, format_errors_for_ui
        
        # Validate manifest
        manifest_obj, errors = validate_manifest(req_manifest)
        
        if errors:
            # Return validation errors with human-readable codes
            return {
                "run_id": run_id,
                "status": "failed",
                "risk_score": 100,
                "validation_errors": format_errors_for_ui(errors),
                "evidence": {
                    "ts": now,
                    "verdict": "failed",
                    "reason": f"Manifest validation failed with {len(errors)} error(s)",
                    "summary": {"errors": [e.to_dict() for e in errors]},
                    "manifest": req_manifest,
                }
            }
        
        # Normalize manifest for policy engine
        normalized = normalize_manifest(manifest_obj)
        runtime = normalized.get("runtime", "docker")
        
        # Generate execution plan
        plan = generate_plan(normalized, runtime)
        
        # Extract warnings
        warnings = extract_warnings(normalized)
        
        # Estimate cost
        estimated_cost = estimate_cost(normalized)
        
        evidence_data = {
            "ts": now,
            "verdict": "passed",
            "inputs_hash": inputs_hash,
            "outputs_hash": outputs_hash,
            "tools": {"sim": "service-v1.0.0"},
            "summary": {
                "note": f"Service Plan: {len(plan)} steps, {len(warnings)} warnings",
                "plan_steps": len(plan),
                "warnings_count": len(warnings),
            },
            "manifest": req_manifest,
            "normalized_manifest": normalized,
        }
        
        return {
            "run_id": run_id,
            "status": "passed",
            "risk_score": 10 + (len(warnings) * 5),  # Increase risk for warnings
            "normalized_manifest": normalized,
            "plan": plan,
            "warnings": warnings,
            "estimated_cost": estimated_cost,
            "evidence": evidence_data,
        }
    
    # ------------------------------------------------------------------
    # T-412: DNS Simulation Integration
    # ------------------------------------------------------------------
    elif kind == "dns_zone":
        import libs.proxguard_dns.models as dns_models
        from libs.proxguard_dns.providers.he_net import HeNetProviderStub
        from libs.proxguard_dns.simulate import simulate as simulate_dns
        
        try:
            # Parse manifest spec into DNSZone
            zone_spec = req_manifest.get("spec", {})
            zone = dns_models.DNSZone(**zone_spec)
            
            # Use Stub Provider for now
            provider = HeNetProviderStub()
            
            # Run simulation
            result = simulate_dns(zone, provider)
            
            evidence_data = {
                "ts": now,
                "verdict": "passed",
                "inputs_hash": inputs_hash,
                "outputs_hash": outputs_hash,
                "tools": {"sim": "dns-stub-1.0.0"},
                "summary": {
                    "note": f"DNS Plan: {len(result.actions)} changes",
                    "actions": [a.model_dump() for a in result.actions],
                    "changes_detected": result.changes_detected
                },
                "manifest": req_manifest,
            }
            
            return {
                "run_id": run_id,
                "status": "passed",
                "risk_score": 10,
                "plan": [{"action": a.action, "record": a.record.model_dump()} for a in result.actions],
                "warnings": [],
                "estimated_cost": {"monthly_estimate_usd": len(result.actions) * PRICING["dns_zone"]},
                "evidence": evidence_data,
            }
        except Exception as e:
            return {
                "run_id": run_id,
                "status": "failed",
                "risk_score": 100,
                "evidence": {
                    "ts": now,
                    "verdict": "failed",
                    "reason": str(e),
                    "summary": {"error": str(e)},
                    "manifest": req_manifest,
                }
            }
    
    # ------------------------------------------------------------------
    # Legacy Deployment Simulation (Stub)
    # ------------------------------------------------------------------
    else:
        evidence_data = {
            "ts": now,
            "verdict": "passed",
            "inputs_hash": inputs_hash,
            "outputs_hash": outputs_hash,
            "tools": {"sim": "stub-1.0.0"},
            "summary": {"note": "stub evidence"},
            "manifest": req_manifest,
        }
        
        return {
            "run_id": run_id,
            "status": "passed",
            "risk_score": 10,
            "plan": [],
            "warnings": [],
            "estimated_cost": {"monthly_estimate_usd": PRICING["base_service"]},
            "evidence": evidence_data,
        }
