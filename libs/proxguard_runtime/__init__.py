"""ProxGuard Runtime Adapter Library.

Provides runtime abstraction for deploying services to Docker, Kubernetes, or Nomad.
"""

from .base import RuntimeAdapter
from .models import DeployResult, UndeployResult, ServiceStatus
from .registry import get_adapter, get_adapter_for_manifest, list_adapters

__all__ = [
    "RuntimeAdapter",
    "DeployResult",
    "UndeployResult",
    "ServiceStatus",
    "get_adapter",
    "get_adapter_for_manifest",
    "list_adapters",
]
