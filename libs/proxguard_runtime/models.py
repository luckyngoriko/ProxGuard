"""Result types for runtime adapter operations."""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any


@dataclass
class DeployResult:
    """Result of a deploy operation."""
    
    success: bool
    service_id: str = ""
    endpoints: List[str] = field(default_factory=list)
    replicas_ready: int = 0
    replicas_desired: int = 1
    error: Optional[str] = None
    details: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def ok(cls, service_id: str, endpoints: List[str] = None, 
           replicas_ready: int = 1, replicas_desired: int = 1,
           details: Dict[str, Any] = None) -> "DeployResult":
        """Create a successful deploy result."""
        return cls(
            success=True,
            service_id=service_id,
            endpoints=endpoints or [],
            replicas_ready=replicas_ready,
            replicas_desired=replicas_desired,
            details=details or {},
        )
    
    @classmethod
    def fail(cls, error: str, details: Dict[str, Any] = None) -> "DeployResult":
        """Create a failed deploy result."""
        return cls(
            success=False,
            error=error,
            details=details or {},
        )


@dataclass
class UndeployResult:
    """Result of an undeploy operation."""
    
    success: bool
    error: Optional[str] = None
    details: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def ok(cls, details: Dict[str, Any] = None) -> "UndeployResult":
        """Create a successful undeploy result."""
        return cls(success=True, details=details or {})
    
    @classmethod
    def fail(cls, error: str, details: Dict[str, Any] = None) -> "UndeployResult":
        """Create a failed undeploy result."""
        return cls(success=False, error=error, details=details or {})


@dataclass
class ServiceStatus:
    """Current status of a deployed service."""
    
    exists: bool
    running: bool = False
    replicas_ready: int = 0
    replicas_desired: int = 0
    endpoints: List[str] = field(default_factory=list)
    last_update: Optional[datetime] = None
    details: Dict[str, Any] = field(default_factory=dict)
    
    @classmethod
    def not_found(cls) -> "ServiceStatus":
        """Service does not exist."""
        return cls(exists=False)
    
    @classmethod
    def healthy(cls, replicas: int = 1, endpoints: List[str] = None,
                details: Dict[str, Any] = None) -> "ServiceStatus":
        """Service running and healthy."""
        return cls(
            exists=True,
            running=True,
            replicas_ready=replicas,
            replicas_desired=replicas,
            endpoints=endpoints or [],
            last_update=datetime.now(timezone.utc),
            details=details or {},
        )
    
    @classmethod
    def degraded(cls, replicas_ready: int, replicas_desired: int,
                 details: Dict[str, Any] = None) -> "ServiceStatus":
        """Service running but not all replicas ready."""
        return cls(
            exists=True,
            running=True,
            replicas_ready=replicas_ready,
            replicas_desired=replicas_desired,
            last_update=datetime.now(timezone.utc),
            details=details or {},
        )
