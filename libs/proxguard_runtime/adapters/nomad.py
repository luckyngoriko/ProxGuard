"""Nomad Runtime Adapter.

Deploys services to HashiCorp Nomad as jobs.
Uses Nomad HTTP API for job submission and management.
"""

import os
from typing import Dict, List, Any

from ..base import RuntimeAdapter
from ..models import DeployResult, UndeployResult, ServiceStatus


class NomadAdapter(RuntimeAdapter):
    """Nomad runtime adapter.
    
    Supports:
    - Job submission (service type)
    - Task group configuration
    - Docker driver for containers
    - Consul service registration (if configured)
    
    Configuration:
    - NOMAD_ADDR: Nomad API address (default: http://127.0.0.1:4646)
    - NOMAD_TOKEN: ACL token for authentication
    - NOMAD_DATACENTER: Target datacenter (default: dc1)
    """
    
    def __init__(self, config: Dict[str, Any] = None):
        """Initialize Nomad adapter.
        
        Args:
            config: Optional configuration dict with keys:
                - addr: Nomad API address
                - token: ACL token
                - datacenter: Target datacenter
        """
        self.config = config or {}
        self.addr = self.config.get("addr", os.getenv("NOMAD_ADDR", "http://127.0.0.1:4646"))
        self.token = self.config.get("token", os.getenv("NOMAD_TOKEN", ""))
        self.datacenter = self.config.get("datacenter", os.getenv("NOMAD_DATACENTER", "dc1"))
    
    @property
    def runtime_type(self) -> str:
        return "nomad"
    
    def deploy(self, manifest: Dict[str, Any]) -> DeployResult:
        """Deploy service to Nomad.
        
        Creates or updates a Nomad job with docker task driver.
        """
        name = manifest.get("name", "unknown")
        project = manifest.get("project", "default")
        image = manifest.get("image", "")
        replicas = manifest.get("replicas", 1)
        
        if not image:
            return DeployResult.fail("No image specified")
        
        # Generate job ID (Nomad job names are unique per namespace)
        job_id = f"{project}-{name}"
        
        # In a real implementation:
        # - Build job spec from manifest
        # - POST /v1/jobs with job HCL/JSON
        
        # STUB: simulate successful deployment
        endpoints = []
        ports = manifest.get("ports", [])
        for port in ports:
            if port.get("public"):
                endpoints.append(f"http://{name}.service.consul:{port.get('container', 80)}")
        
        return DeployResult.ok(
            service_id=job_id,
            endpoints=endpoints,
            replicas_ready=replicas,
            replicas_desired=replicas,
            details={
                "datacenter": self.datacenter,
                "job_id": job_id,
                "task_group": f"{name}-group",
                "image": image,
                "stub": True,
            },
        )
    
    def undeploy(self, name: str, project: str) -> UndeployResult:
        """Stop and purge Nomad job."""
        job_id = f"{project}-{name}"
        
        # STUB: simulate successful removal
        return UndeployResult.ok(details={
            "job_id": job_id,
            "stub": True,
        })
    
    def status(self, name: str, project: str) -> ServiceStatus:
        """Get Nomad job status."""
        job_id = f"{project}-{name}"
        
        # STUB: simulate running status
        return ServiceStatus.healthy(
            replicas=1,
            endpoints=[f"http://{name}.service.consul"],
            details={"stub": True, "job_id": job_id},
        )
    
    def validate(self, manifest: Dict[str, Any]) -> List[str]:
        """Pre-flight validation for Nomad deployment."""
        errors = []
        
        image = manifest.get("image", "")
        if not image:
            errors.append("image is required")
        
        # In real implementation:
        # - Check Nomad agent reachable
        # - Check datacenter exists
        # - Check docker driver available
        
        return errors
    
    def supports_autoscale(self) -> bool:
        """Nomad supports autoscaling via Nomad Autoscaler."""
        return True
    
    def supports_rolling_update(self) -> bool:
        """Nomad supports rolling updates via update stanza."""
        return True
