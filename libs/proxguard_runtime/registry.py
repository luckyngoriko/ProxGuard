"""Adapter Registry - Factory for runtime adapters.

Provides centralized access to runtime adapters by type.
"""

from typing import Dict, Any, List, Optional, Type

from .base import RuntimeAdapter
from .adapters.docker import DockerAdapter
from .adapters.kubernetes import KubernetesAdapter
from .adapters.nomad import NomadAdapter


# Registry of available adapters
_ADAPTERS: Dict[str, Type[RuntimeAdapter]] = {
    "docker": DockerAdapter,
    "kubernetes": KubernetesAdapter,
    "k8s": KubernetesAdapter,  # Alias
    "nomad": NomadAdapter,
}


def get_adapter(runtime_type: str, config: Dict[str, Any] = None) -> RuntimeAdapter:
    """Get adapter instance for runtime type.
    
    Args:
        runtime_type: One of "docker", "kubernetes", "k8s", "nomad"
        config: Optional adapter configuration
    
    Returns:
        RuntimeAdapter instance
    
    Raises:
        ValueError: If runtime type is not supported
    """
    runtime_type = runtime_type.lower()
    
    adapter_class = _ADAPTERS.get(runtime_type)
    if adapter_class is None:
        supported = list_adapters()
        raise ValueError(
            f"Unsupported runtime type: {runtime_type}. "
            f"Supported: {', '.join(supported)}"
        )
    
    return adapter_class(config)


def list_adapters() -> List[str]:
    """List all available adapter types."""
    # Return unique adapters (exclude aliases like k8s)
    seen = set()
    result = []
    for name, cls in _ADAPTERS.items():
        if cls not in seen:
            result.append(name)
            seen.add(cls)
    return result


def register_adapter(runtime_type: str, adapter_class: Type[RuntimeAdapter]) -> None:
    """Register a custom adapter.
    
    Allows extending the registry with custom adapters at runtime.
    
    Args:
        runtime_type: Unique type identifier
        adapter_class: RuntimeAdapter subclass
    """
    if not issubclass(adapter_class, RuntimeAdapter):
        raise TypeError(f"{adapter_class} must be a RuntimeAdapter subclass")
    
    _ADAPTERS[runtime_type.lower()] = adapter_class


def get_adapter_for_manifest(manifest: Dict[str, Any], config: Dict[str, Any] = None) -> RuntimeAdapter:
    """Get adapter based on manifest runtime spec.
    
    Extracts runtime type from manifest.runtime or defaults to docker.
    
    Args:
        manifest: Normalized manifest dict
        config: Optional adapter configuration
    
    Returns:
        RuntimeAdapter instance
    """
    runtime_type = manifest.get("runtime", "docker")
    
    # Handle nested runtime spec
    if isinstance(runtime_type, dict):
        runtime_type = runtime_type.get("type", "docker")
    
    return get_adapter(runtime_type, config)
