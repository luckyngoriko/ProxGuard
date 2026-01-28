"""ProxGuard Service Manifest v1 Models.

This module defines the canonical manifest format for deploying services
across runtimes (Docker, Kubernetes, Nomad). Used by UI wizard, simulation,
and apply pipelines.

Version: proxguard.io/v1
"""

from enum import Enum
from typing import Dict, List, Literal, Optional, Union
from pydantic import BaseModel, Field, field_validator, model_validator


# =============================================================================
# Enums
# =============================================================================

class RuntimeType(str, Enum):
    """Supported runtime types."""
    DOCKER = "docker"
    KUBERNETES = "kubernetes"
    NOMAD = "nomad"


class PullPolicy(str, Enum):
    """Image pull policy."""
    ALWAYS = "always"
    IF_NOT_PRESENT = "if_not_present"
    NEVER = "never"


class Protocol(str, Enum):
    """Network protocol."""
    TCP = "tcp"
    UDP = "udp"


class HealthcheckType(str, Enum):
    """Healthcheck types."""
    HTTP = "http"
    TCP = "tcp"
    EXEC = "exec"


class RestartPolicy(str, Enum):
    """Container restart policies."""
    ALWAYS = "always"
    ON_FAILURE = "on_failure"
    NEVER = "never"


class DeployStrategy(str, Enum):
    """Deployment strategies."""
    ROLLING = "rolling"
    RECREATE = "recreate"
    BLUE_GREEN = "blue_green"


class BillingPlan(str, Enum):
    """Billing plan tiers."""
    FREE = "free"
    STANDARD = "standard"
    PRO = "pro"
    ENTERPRISE = "enterprise"


# =============================================================================
# Sub-Models
# =============================================================================

class ManifestMetadata(BaseModel):
    """Service metadata."""
    name: str = Field(..., min_length=1, max_length=63, description="Service name (DNS-compatible)")
    project: str = Field(..., min_length=1, description="Project identifier")
    environment: str = Field(default="production", description="Environment (production, staging, dev)")
    labels: Dict[str, str] = Field(default_factory=dict, description="Key-value labels")

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        """Validate DNS-compatible name."""
        import re
        if not re.match(r'^[a-z0-9]([a-z0-9-]*[a-z0-9])?$', v.lower()):
            raise ValueError(f"Name must be DNS-compatible: lowercase alphanumeric with hyphens, got '{v}'")
        return v.lower()


class RuntimeConfig(BaseModel):
    """Runtime configuration."""
    type: RuntimeType = Field(default=RuntimeType.DOCKER, description="Target runtime")
    profile: str = Field(default="default", description="Runtime profile (maps to Workspace/Agent)")


class ImageConfig(BaseModel):
    """Container image configuration."""
    name: str = Field(..., min_length=1, description="Image name (e.g., nginx, myapp)")
    tag: str = Field(default="latest", description="Image tag")
    pullPolicy: PullPolicy = Field(default=PullPolicy.IF_NOT_PRESENT)

    @property
    def full_ref(self) -> str:
        """Full image reference."""
        return f"{self.name}:{self.tag}"


class PortConfig(BaseModel):
    """Port mapping configuration."""
    name: str = Field(default="", description="Port name for reference")
    containerPort: int = Field(..., ge=1, le=65535, description="Container port")
    hostPort: Optional[int] = Field(default=None, ge=1, le=65535, description="Host port (if exposed)")
    public: bool = Field(default=False, description="Whether port is publicly accessible")
    protocol: Protocol = Field(default=Protocol.TCP)


class EnvVar(BaseModel):
    """Environment variable."""
    name: str = Field(..., min_length=1)
    value: str = Field(...)


class SecretRef(BaseModel):
    """Secret reference."""
    name: str = Field(..., min_length=1, description="Env var name to inject")
    source: str = Field(..., description="Secret URI (e.g., secret://db/prod/url)")

    @field_validator("source")
    @classmethod
    def validate_source(cls, v: str) -> str:
        """Validate secret source format."""
        if not v.startswith("secret://"):
            raise ValueError(f"Secret source must start with 'secret://', got '{v}'")
        return v


class VolumeConfig(BaseModel):
    """Volume configuration."""
    name: str = Field(..., min_length=1)
    mountPath: str = Field(..., description="Mount path inside container")
    size: Optional[str] = Field(default=None, description="Size (e.g., 10Gi)")
    persistent: bool = Field(default=False, description="Whether volume persists across restarts")
    hostPath: Optional[str] = Field(default=None, description="Host path (if hostPath mount)")


class HealthcheckConfig(BaseModel):
    """Healthcheck configuration."""
    type: HealthcheckType = Field(default=HealthcheckType.HTTP)
    path: Optional[str] = Field(default="/health", description="HTTP path (for http type)")
    port: Optional[str] = Field(default=None, description="Port name or number")
    command: Optional[List[str]] = Field(default=None, description="Command (for exec type)")
    interval: str = Field(default="10s", description="Check interval")
    timeout: str = Field(default="2s", description="Timeout per check")
    retries: int = Field(default=3, ge=1, le=10)


class AutoscaleConfig(BaseModel):
    """Autoscaling configuration."""
    enabled: bool = Field(default=False)
    minReplicas: int = Field(default=1, ge=0)
    maxReplicas: int = Field(default=10, ge=1)
    targetCPU: Optional[int] = Field(default=None, ge=1, le=100, description="Target CPU utilization %")


class ScalingConfig(BaseModel):
    """Scaling configuration."""
    replicas: int = Field(default=1, ge=0, le=100)
    autoscale: AutoscaleConfig = Field(default_factory=AutoscaleConfig)


class ResourceConfig(BaseModel):
    """Resource limits/requests."""
    cpu: str = Field(default="500m", description="CPU (e.g., 500m, 1)")
    memory: str = Field(default="512Mi", description="Memory (e.g., 512Mi, 1Gi)")


class DNSConfig(BaseModel):
    """DNS configuration."""
    enabled: bool = Field(default=False)
    zone: Optional[str] = Field(default=None, description="DNS zone (e.g., example.com)")
    record: Optional[str] = Field(default=None, description="Full record name (e.g., app.example.com)")
    provider: Optional[str] = Field(default=None, description="DNS provider binding ID")


class IngressConfig(BaseModel):
    """Ingress configuration."""
    enabled: bool = Field(default=False)
    tls: bool = Field(default=True, description="Enable TLS/HTTPS")
    annotations: Dict[str, str] = Field(default_factory=dict)


class NetworkingConfig(BaseModel):
    """Networking configuration."""
    dns: DNSConfig = Field(default_factory=DNSConfig)
    ingress: IngressConfig = Field(default_factory=IngressConfig)


class LifecycleConfig(BaseModel):
    """Lifecycle configuration."""
    restartPolicy: RestartPolicy = Field(default=RestartPolicy.ALWAYS)
    deployStrategy: DeployStrategy = Field(default=DeployStrategy.ROLLING)


class PolicyConfig(BaseModel):
    """Security policy configuration."""
    allowPrivileged: bool = Field(default=False, description="Allow privileged mode")
    allowHostNetwork: bool = Field(default=False, description="Allow host network mode")
    allowedPorts: List[int] = Field(default_factory=lambda: [80, 443], description="Allowed public ports")
    allowedHostPaths: List[str] = Field(default_factory=lambda: ["/data", "/var/log"], description="Allowed hostPath prefixes")


class BillableUnits(BaseModel):
    """What units are billable."""
    replicas: bool = Field(default=True)
    cpu: bool = Field(default=True)
    memory: bool = Field(default=True)
    storage: bool = Field(default=False)


class BillingConfig(BaseModel):
    """Billing configuration."""
    plan: BillingPlan = Field(default=BillingPlan.STANDARD)
    billableUnits: BillableUnits = Field(default_factory=BillableUnits)


class ObservabilityConfig(BaseModel):
    """Observability toggles."""
    logs: bool = Field(default=True)
    metrics: bool = Field(default=True)
    traces: bool = Field(default=False)


# =============================================================================
# ServiceSpec
# =============================================================================

class ServiceSpec(BaseModel):
    """Complete service specification."""
    runtime: RuntimeConfig = Field(default_factory=RuntimeConfig)
    image: ImageConfig
    command: List[str] = Field(default_factory=list)
    args: List[str] = Field(default_factory=list)
    ports: List[PortConfig] = Field(default_factory=list)
    env: List[EnvVar] = Field(default_factory=list)
    secrets: List[SecretRef] = Field(default_factory=list)
    volumes: List[VolumeConfig] = Field(default_factory=list)
    healthcheck: Optional[HealthcheckConfig] = Field(default=None)
    scaling: ScalingConfig = Field(default_factory=ScalingConfig)
    resources: ResourceConfig = Field(default_factory=ResourceConfig)
    networking: NetworkingConfig = Field(default_factory=NetworkingConfig)
    lifecycle: LifecycleConfig = Field(default_factory=LifecycleConfig)
    policies: PolicyConfig = Field(default_factory=PolicyConfig)
    billing: BillingConfig = Field(default_factory=BillingConfig)
    observability: ObservabilityConfig = Field(default_factory=ObservabilityConfig)


# =============================================================================
# ServiceManifest (Root)
# =============================================================================

class ServiceManifest(BaseModel):
    """
    ProxGuard Service Manifest v1.
    
    The canonical manifest format for deploying services across runtimes.
    
    Example:
        manifest = ServiceManifest(
            metadata=ManifestMetadata(name="my-app", project="website-prod"),
            spec=ServiceSpec(image=ImageConfig(name="nginx", tag="1.25"))
        )
    """
    apiVersion: Literal["proxguard.io/v1"] = Field(
        default="proxguard.io/v1",
        description="API version (must be proxguard.io/v1)"
    )
    kind: Literal["Service"] = Field(
        default="Service",
        description="Resource kind (must be Service)"
    )
    metadata: ManifestMetadata
    spec: ServiceSpec

    @model_validator(mode="after")
    def validate_healthcheck_port(self) -> "ServiceManifest":
        """Validate healthcheck port reference."""
        hc = self.spec.healthcheck
        if hc and hc.port:
            port_names = {p.name for p in self.spec.ports if p.name}
            # Allow numeric port or named port reference
            if not hc.port.isdigit() and hc.port not in port_names:
                raise ValueError(
                    f"Healthcheck port '{hc.port}' not found in declared ports. "
                    f"Available: {port_names or '(none named)'}"
                )
        return self


# =============================================================================
# Convenience Functions
# =============================================================================

def normalize_manifest(manifest: ServiceManifest) -> Dict:
    """
    Normalize manifest to a flat structure for policy evaluation and planning.
    
    Returns a dict compatible with existing policy engine format.
    """
    spec = manifest.spec
    
    # Convert ports to policy-compatible format
    ports = []
    for p in spec.ports:
        ports.append({
            "host": p.hostPort or p.containerPort,
            "container": p.containerPort,
            "public": p.public
        })
    
    # Convert volumes to policy-compatible format
    volumes = []
    for v in spec.volumes:
        vol = {"target": v.mountPath}
        if v.hostPath:
            vol["source"] = v.hostPath
        volumes.append(vol)
    
    # Convert env to dict
    env = {e.name: e.value for e in spec.env}
    
    # Build healthcheck if present
    healthcheck = None
    if spec.healthcheck:
        hc = spec.healthcheck
        if hc.type == HealthcheckType.EXEC and hc.command:
            healthcheck = {"test": hc.command}
        elif hc.type == HealthcheckType.HTTP:
            healthcheck = {"test": ["CMD", "curl", "-f", f"http://localhost{hc.path}"]}
        elif hc.type == HealthcheckType.TCP:
            healthcheck = {"test": ["CMD", "nc", "-z", "localhost", str(hc.port)]}
    
    return {
        "kind": "Service",
        "name": manifest.metadata.name,
        "project": manifest.metadata.project,
        "environment": manifest.metadata.environment,
        "image": spec.image.full_ref,
        "ports": ports,
        "volumes": volumes,
        "env": env,
        "privileged": spec.policies.allowPrivileged,
        "network_mode": "host" if spec.policies.allowHostNetwork else "bridge",
        "healthcheck": healthcheck,
        "runtime": spec.runtime.type.value,
        "replicas": spec.scaling.replicas,
        "resources": {
            "cpu": spec.resources.cpu,
            "memory": spec.resources.memory
        },
        "policies": {
            "allowPrivileged": spec.policies.allowPrivileged,
            "allowHostNetwork": spec.policies.allowHostNetwork,
            "allowedPorts": spec.policies.allowedPorts,
            "allowedHostPaths": spec.policies.allowedHostPaths
        },
        "billing": {
            "plan": spec.billing.plan.value,
            "billableUnits": spec.billing.billableUnits.model_dump()
        },
        "observability": spec.observability.model_dump()
    }
