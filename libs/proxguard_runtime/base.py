"""Runtime Adapter Abstract Base Class.

Defines the interface that all runtime adapters must implement.
Follows the same pattern as DNSProvider in libs/proxguard_dns/providers/base.py.
"""

from abc import ABC, abstractmethod
from typing import Dict, List, Any, Optional
from .models import DeployResult, UndeployResult, ServiceStatus


class RuntimeAdapter(ABC):
    """Abstract base class for runtime adapters.
    
    Each adapter translates the normalized manifest into runtime-specific
    commands for deploying, undeploying, and monitoring services.
    
    Implementations:
    - DockerAdapter: Docker containers/swarm services
    - KubernetesAdapter: K8s Deployments/Services
    - NomadAdapter: Nomad jobs
    """
    
    @property
    @abstractmethod
    def runtime_type(self) -> str:
        """Return the runtime type identifier (docker, kubernetes, nomad)."""
        pass
    
    @abstractmethod
    def deploy(self, manifest: Dict[str, Any]) -> DeployResult:
        """Deploy or update a service.
        
        Args:
            manifest: Normalized manifest dict with fields like:
                - name: service name
                - project: project identifier
                - image: container image (e.g., "nginx:1.25")
                - ports: list of port configs
                - env: environment variables dict
                - volumes: list of volume mounts
                - replicas: number of instances
                - resources: cpu/memory limits
                - healthcheck: health check config
        
        Returns:
            DeployResult with success status, service_id, endpoints, etc.
        """
        pass
    
    @abstractmethod
    def undeploy(self, name: str, project: str) -> UndeployResult:
        """Remove a deployed service.
        
        Args:
            name: Service name
            project: Project identifier
        
        Returns:
            UndeployResult with success status.
        """
        pass
    
    @abstractmethod
    def status(self, name: str, project: str) -> ServiceStatus:
        """Get current status of a deployed service.
        
        Args:
            name: Service name
            project: Project identifier
        
        Returns:
            ServiceStatus with running state, replica counts, endpoints.
        """
        pass
    
    @abstractmethod
    def validate(self, manifest: Dict[str, Any]) -> List[str]:
        """Pre-flight validation before deploy.
        
        Checks runtime-specific requirements:
        - Docker: image exists, ports available, socket accessible
        - K8s: namespace exists, RBAC permissions, resource quotas
        - Nomad: datacenter reachable, drivers available
        
        Args:
            manifest: Normalized manifest dict
        
        Returns:
            List of validation error messages (empty = valid).
        """
        pass
    
    def supports_autoscale(self) -> bool:
        """Whether this runtime supports autoscaling.
        
        Override in subclasses. Default: False.
        """
        return False
    
    def supports_rolling_update(self) -> bool:
        """Whether this runtime supports rolling updates.
        
        Override in subclasses. Default: True.
        """
        return True
