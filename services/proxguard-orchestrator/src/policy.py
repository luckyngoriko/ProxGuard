"""ProxGuard Policy Engine v1 - Deterministic deploy decisioning.

This module evaluates deployment manifests against a deterministic rule set
and returns structured decisions with reason codes.

Decisions:
- allow: no policy violations
- warn: informational warnings, requires user acknowledgement (later)
- block: hard violations, deployment must be rejected

Rule Set v1:
- BLOCK: privileged, host_network, docker_socket, hostpath_violation, port_exposed_nonweb
- WARN: env_secret_detected, image_latest_tag, no_healthcheck

Determinism Guarantees:
- Policy version is constant (policy-1.0.0)
- Reasons are sorted by (severity, code) for stable output
- Input is normalized via canonical JSON for hashing
"""
import json
import re
from typing import Any, Dict, List, Tuple

POLICY_VERSION = "policy-1.0.0"

# Allowed paths for hostPath mounts
ALLOWED_HOSTPATH_PREFIXES = ["/data", "/var/log"]

# Allowed exposed ports (web traffic)
ALLOWED_PORTS = {80, 443, 8080, 8443}

# Patterns for detecting secrets in env keys
SECRET_PATTERNS = [
    re.compile(r".*TOKEN.*", re.IGNORECASE),
    re.compile(r".*SECRET.*", re.IGNORECASE),
    re.compile(r".*PASSWORD.*", re.IGNORECASE),
    re.compile(r".*_KEY$", re.IGNORECASE),
    re.compile(r"^API_KEY$", re.IGNORECASE),
]


def _canonical_json(obj: Any) -> str:
    """Canonical JSON for deterministic hashing."""
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def _create_reason(code: str, message: str, severity: str, fields: Dict[str, Any] = None) -> Dict[str, Any]:
    """Create a reason object."""
    return {
        "code": code,
        "message": message,
        "severity": severity,
        "fields": fields or {},
    }


def _check_privileged(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for privileged container."""
    reasons = []
    if manifest.get("privileged") is True:
        reasons.append(_create_reason(
            code="privileged_container",
            message="Container runs in privileged mode which grants full host access",
            severity="block",
            fields={"privileged": True},
        ))
    return reasons


def _check_network_mode(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for host network mode."""
    reasons = []
    network_mode = manifest.get("network_mode", "")
    if network_mode == "host":
        reasons.append(_create_reason(
            code="host_network",
            message="Container uses host network mode which exposes all host ports",
            severity="block",
            fields={"network_mode": "host"},
        ))
    return reasons


def _check_docker_socket(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for docker socket mount."""
    reasons = []
    volumes = manifest.get("volumes", [])
    for vol in volumes:
        source = vol.get("source", "") if isinstance(vol, dict) else str(vol)
        if "/var/run/docker.sock" in source or "/docker.sock" in source:
            reasons.append(_create_reason(
                code="docker_socket_mount",
                message="Container mounts Docker socket which allows container escape",
                severity="block",
                fields={"volume": source},
            ))
    return reasons


def _check_hostpath_mounts(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for hostPath mounts outside allowed directories."""
    reasons = []
    volumes = manifest.get("volumes", [])
    for vol in volumes:
        source = vol.get("source", "") if isinstance(vol, dict) else str(vol)
        vol_type = vol.get("type", "bind") if isinstance(vol, dict) else "bind"
        
        # Skip non-hostPath volumes
        if vol_type not in ("bind", "hostPath"):
            continue
        
        # Skip if not absolute path (named volume)
        if not source.startswith("/"):
            continue
        
        # Check against allowed prefixes
        allowed = any(source.startswith(prefix) for prefix in ALLOWED_HOSTPATH_PREFIXES)
        if not allowed:
            reasons.append(_create_reason(
                code="hostpath_violation",
                message=f"HostPath mount outside allowed directories: {source}",
                severity="block",
                fields={"volume": source, "allowed_prefixes": ALLOWED_HOSTPATH_PREFIXES},
            ))
    return reasons


def _check_exposed_ports(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for exposed ports outside allowed list."""
    reasons = []
    ports = manifest.get("ports", [])
    for port_spec in ports:
        # Handle port spec formats: "8080:80", {"host": 8080, "container": 80}, 80
        if isinstance(port_spec, dict):
            host_port = port_spec.get("host") or port_spec.get("published")
        elif isinstance(port_spec, str) and ":" in port_spec:
            host_port = int(port_spec.split(":")[0])
        else:
            host_port = int(port_spec) if port_spec else None
        
        if host_port and host_port not in ALLOWED_PORTS:
            reasons.append(_create_reason(
                code="port_exposed_nonweb",
                message=f"Port {host_port} is exposed but not in allowed list (80, 443, 8080, 8443)",
                severity="block",
                fields={"port": host_port, "allowed_ports": list(ALLOWED_PORTS)},
            ))
    return reasons


def _check_env_secrets(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for potential secrets in environment variable names."""
    reasons = []
    env = manifest.get("env", {})
    
    # Handle both dict and list formats
    if isinstance(env, list):
        env_keys = [e.split("=")[0] if "=" in e else e for e in env]
    else:
        env_keys = list(env.keys())
    
    secret_keys = []
    for key in env_keys:
        for pattern in SECRET_PATTERNS:
            if pattern.match(key):
                secret_keys.append(key)
                break
    
    if secret_keys:
        reasons.append(_create_reason(
            code="env_secret_detected",
            message=f"Environment variables may contain secrets: {', '.join(secret_keys)}",
            severity="warn",
            fields={"keys": secret_keys},
        ))
    return reasons


def _check_image_tag(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for 'latest' image tag."""
    reasons = []
    image = manifest.get("image", "")
    
    # Check if image uses 'latest' tag or no tag (defaults to latest)
    if image:
        if image.endswith(":latest"):
            reasons.append(_create_reason(
                code="image_latest_tag",
                message="Image uses 'latest' tag which is non-deterministic",
                severity="warn",
                fields={"image": image},
            ))
        elif ":" not in image.split("/")[-1]:  # No tag specified
            reasons.append(_create_reason(
                code="image_latest_tag",
                message="Image has no tag specified (defaults to 'latest' which is non-deterministic)",
                severity="warn",
                fields={"image": image},
            ))
    return reasons


def _check_healthcheck(manifest: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Check for missing healthcheck."""
    reasons = []
    if not manifest.get("healthcheck"):
        reasons.append(_create_reason(
            code="no_healthcheck",
            message="No healthcheck defined for container",
            severity="warn",
            fields={},
        ))
    return reasons


def evaluate_policy(manifest: Dict[str, Any]) -> Dict[str, Any]:
    """Evaluate manifest against policy rules.
    
    Args:
        manifest: Normalized deployment manifest with fields like:
            - image: container image
            - ports: list of port mappings
            - volumes: list of volume mounts
            - env: environment variables
            - privileged: bool
            - network_mode: string
            - healthcheck: dict or None
            - capabilities: list
    
    Returns:
        {
            "decision": "allow" | "warn" | "block",
            "reasons": [...],
            "severity": "none" | "warn" | "block",
            "policy_version": "policy-1.0.0",
            "manifest_hash": "sha256:...",
        }
    """
    all_reasons: List[Dict[str, Any]] = []
    
    # Run all checks
    kind = manifest.get("kind", "deployment")
    
    if kind == "dns_zone":
        # T-412: DNS Policy (Stub) - currently allow all valid DNS zones
        # In future, check for allowed domains, record types, etc.
        pass
    else:
        # Default/Deployment policy
        all_reasons.extend(_check_privileged(manifest))
        all_reasons.extend(_check_network_mode(manifest))
        all_reasons.extend(_check_docker_socket(manifest))
        all_reasons.extend(_check_hostpath_mounts(manifest))
        all_reasons.extend(_check_exposed_ports(manifest))
        all_reasons.extend(_check_env_secrets(manifest))
        all_reasons.extend(_check_image_tag(manifest))
        all_reasons.extend(_check_healthcheck(manifest))
    
    # Sort reasons by (severity priority, code) for determinism
    severity_order = {"block": 0, "warn": 1, "info": 2}
    all_reasons.sort(key=lambda r: (severity_order.get(r["severity"], 99), r["code"]))
    
    # Determine decision
    has_block = any(r["severity"] == "block" for r in all_reasons)
    has_warn = any(r["severity"] == "warn" for r in all_reasons)
    
    if has_block:
        decision = "block"
        severity = "block"
    elif has_warn:
        decision = "warn"
        severity = "warn"
    else:
        decision = "allow"
        severity = "none"
    
    # Compute manifest hash for audit trail
    import hashlib
    manifest_hash = "sha256:" + hashlib.sha256(_canonical_json(manifest).encode()).hexdigest()
    
    return {
        "decision": decision,
        "reasons": all_reasons,
        "severity": severity,
        "policy_version": POLICY_VERSION,
        "manifest_hash": manifest_hash,
    }


def format_policy_result(result: Dict[str, Any]) -> str:
    """Format policy result for human-readable display."""
    lines = [f"Policy Decision: {result['decision'].upper()}"]
    lines.append(f"Policy Version: {result['policy_version']}")
    
    if result["reasons"]:
        lines.append("Reasons:")
        for r in result["reasons"]:
            lines.append(f"  [{r['severity'].upper()}] {r['code']}: {r['message']}")
    else:
        lines.append("No policy violations detected.")
    
    return "\n".join(lines)
