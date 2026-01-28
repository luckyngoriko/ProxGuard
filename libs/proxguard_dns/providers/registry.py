"""DNS Provider Registry.

Factory for creating DNS provider instances with dynamic registration.
"""

from typing import Dict, Type, Optional, Any
from .base import DNSProvider
from .he_net import HeNetProviderStub
from .cloudflare import CloudflareProvider
from .manual import ManualProvider


# Provider type -> class mapping
_PROVIDERS: Dict[str, Type[DNSProvider]] = {
    "he_net": HeNetProviderStub,
    "cloudflare": CloudflareProvider,
    "manual": ManualProvider,
}


def get_dns_provider(
    provider_type: str,
    config: Optional[Dict[str, Any]] = None
) -> DNSProvider:
    """Get a DNS provider instance by type.
    
    Args:
        provider_type: Provider identifier (he_net, cloudflare, manual)
        config: Provider-specific configuration dict
        
    Returns:
        Configured DNSProvider instance
        
    Raises:
        ValueError: If provider type is not registered
        
    Example:
        >>> provider = get_dns_provider("cloudflare", {"api_token": "xxx"})
        >>> provider.list_records("example.com")
    """
    if provider_type not in _PROVIDERS:
        available = ", ".join(_PROVIDERS.keys())
        raise ValueError(f"Unknown DNS provider: {provider_type}. Available: {available}")
    
    provider_class = _PROVIDERS[provider_type]
    config = config or {}
    
    # Provider-specific initialization
    if provider_type == "cloudflare":
        api_token = config.get("api_token", "")
        zone_id = config.get("zone_id")
        return CloudflareProvider(api_token=api_token, zone_id=zone_id)
    elif provider_type == "he_net":
        return HeNetProviderStub()
    elif provider_type == "manual":
        return ManualProvider()
    else:
        # Generic instantiation for future providers
        return provider_class()


def list_providers() -> list:
    """List all registered provider types."""
    return list(_PROVIDERS.keys())


def register_provider(provider_type: str, provider_class: Type[DNSProvider]) -> None:
    """Register a new provider type.
    
    Args:
        provider_type: Unique identifier for the provider
        provider_class: DNSProvider subclass
    """
    if not issubclass(provider_class, DNSProvider):
        raise TypeError(f"{provider_class} must be a subclass of DNSProvider")
    _PROVIDERS[provider_type] = provider_class


def get_provider_for_zone(zone_spec: Dict[str, Any]) -> DNSProvider:
    """Get provider based on zone specification from manifest.
    
    Args:
        zone_spec: Zone specification dict with 'provider' and optional 'credentials'
        
    Example zone_spec:
        {
            "domain": "example.com",
            "provider": "cloudflare",
            "credentials": {"api_token": "xxx"}
        }
    """
    provider_type = zone_spec.get("provider", "he_net")
    credentials = zone_spec.get("credentials", {})
    return get_dns_provider(provider_type, credentials)
