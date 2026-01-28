"""Docker Runtime Adapter.

Deploys services to Docker containers or Docker Swarm services.
Uses Docker SDK (docker-py) for container management.
"""

import os
from typing import Dict, List, Any

from ..base import RuntimeAdapter
from ..models import DeployResult, UndeployResult, ServiceStatus


class DockerAdapter(RuntimeAdapter):
    """Docker runtime adapter.
    
    Supports:
    - Single container deployment (docker run)
    - Swarm service deployment (docker service create)
    - Port mapping, volume mounts, environment variables
    - Health checks (if configured)
    
    Configuration:
    - DOCKER_HOST: Docker daemon socket (default: unix:///var/run/docker.sock)
    - DOCKER_MODE: container | swarm (default: container)
    """
    
    def __init__(self, config: Dict[str, Any] = None):
        """Initialize Docker adapter.
        
        Args:
            config: Optional configuration dict with keys:
                - host: Docker daemon URL
                - mode: 'container' or 'swarm'
        """
        self.config = config or {}
        self.host = self.config.get("host", os.getenv("DOCKER_HOST", "unix:///var/run/docker.sock"))
        self.mode = self.config.get("mode", os.getenv("DOCKER_MODE", "container"))
    
    @property
    def runtime_type(self) -> str:
        return "docker"
    
    def deploy(self, manifest: Dict[str, Any]) -> DeployResult:
        """Deploy service to Docker.
        
        Creates a container or swarm service based on mode.
        """
        name = manifest.get("name", "unknown")
        project = manifest.get("project", "default")
        image = manifest.get("image", "")
        replicas = manifest.get("replicas", 1)
        
        if not image:
            return DeployResult.fail("No image specified")
        
        # Generate service ID
        service_id = f"docker_{project}_{name}"
        
        # In a real implementation:
        # - docker.from_env()
        # - client.containers.run() or client.services.create()
        
        # STUB: simulate successful deployment
        endpoints = []
        ports = manifest.get("ports", [])
        for port in ports:
            if port.get("public"):
                host_port = port.get("host", port.get("container", 80))
                endpoints.append(f"http://localhost:{host_port}")
        
        return DeployResult.ok(
            service_id=service_id,
            endpoints=endpoints,
            replicas_ready=replicas,
            replicas_desired=replicas,
            details={
                "mode": self.mode,
                "image": image,
                "stub": True,
            },
        )
    
    def undeploy(self, name: str, project: str) -> UndeployResult:
        """Remove Docker container/service."""
        service_id = f"docker_{project}_{name}"
        
        # STUB: simulate successful removal
        return UndeployResult.ok(details={
            "service_id": service_id,
            "stub": True,
        })
    
    def status(self, name: str, project: str) -> ServiceStatus:
        """Get Docker container/service status."""
        # STUB: simulate running status
        return ServiceStatus.healthy(
            replicas=1,
            endpoints=["http://localhost:80"],
            details={"stub": True},
        )
    
    def validate(self, manifest: Dict[str, Any]) -> List[str]:
        """Pre-flight validation for Docker deployment."""
        errors = []
        
        image = manifest.get("image", "")
        if not image:
            errors.append("image is required")
        
        # In real implementation: check Docker daemon connectivity
        # try:
        #     client = docker.from_env()
        #     client.ping()
        # except Exception as e:
        #     errors.append(f"Cannot connect to Docker: {e}")
        
        return errors
    
    def supports_autoscale(self) -> bool:
        """Docker swarm supports replicas but not true autoscale."""
        return False
    
    def supports_rolling_update(self) -> bool:
        """Swarm mode supports rolling updates."""
        return self.mode == "swarm"
