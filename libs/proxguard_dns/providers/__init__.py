"""DNS Providers package.

Available providers:
- he_net: Hurricane Electric DNS (stub)
- cloudflare: Cloudflare DNS API
- manual: Human-readable instructions

Usage:
    from libs.proxguard_dns.providers import get_dns_provider
    provider = get_dns_provider("cloudflare", {"api_token": "xxx"})
"""

from .base import DNSProvider
from .he_net import HeNetProviderStub
from .cloudflare import CloudflareProvider
from .manual import ManualProvider
from .registry import (
    get_dns_provider,
    get_provider_for_zone,
    list_providers,
    register_provider,
)

__all__ = [
    "DNSProvider",
    "HeNetProviderStub",
    "CloudflareProvider",
    "ManualProvider",
    "get_dns_provider",
    "get_provider_for_zone",
    "list_providers",
    "register_provider",
]
