from abc import ABC, abstractmethod
from typing import List, Any
from ..models import DNSZone, DNSRecord


class DNSProvider(ABC):
    """Abstract base class for DNS providers.
    
    All DNS providers must implement:
    - provider_name: Unique identifier (he_net, cloudflare, manual)
    - list_records: Query existing records
    - apply_changes: Apply diff changes to zone
    - get_zone: Get full zone state
    """
    
    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Unique provider identifier (he_net, cloudflare, manual)."""
        pass
    
    @abstractmethod
    def list_records(self, zone_name: str) -> List[DNSRecord]:
        """List all records in a zone."""
        pass

    @abstractmethod
    def apply_changes(self, zone_name: str, changes: List[Any]) -> bool:
        """Apply changes to a zone. 'changes' structure TBD by simulate logic."""
        pass

    @abstractmethod
    def get_zone(self, zone_name: str) -> DNSZone:
        """Retrieve full zone state."""
        pass
    
    def supports_dynamic_updates(self) -> bool:
        """Whether provider supports live API updates. Override if read-only."""
        return True
