from typing import List, Any, Dict
from ..models import DNSZone, DNSRecord
from .base import DNSProvider

class HeNetProviderStub(DNSProvider):
    def __init__(self):
        # In-memory store for stub testing
        self._zones: Dict[str, List[DNSRecord]] = {}
    
    @property
    def provider_name(self) -> str:
        return "he_net"

    def list_records(self, zone_name: str) -> List[DNSRecord]:
        print(f"[STUB] Listing records for {zone_name}")
        return self._zones.get(zone_name, [])

    def get_zone(self, zone_name: str) -> DNSZone:
        return DNSZone(domain=zone_name, records=self.list_records(zone_name))

    def apply_changes(self, zone_name: str, changes: List[Any]) -> bool:
        print(f"[STUB] Applying {len(changes)} changes to {zone_name}")
        # Rudimentary apply for stub
        # Real implementation would make API calls
        current_records = self._zones.get(zone_name, [])
        
        # This is a stub, so we might just assume changes are "desired state" for now
        # or implement simple add/remove if 'changes' was a diff.
        # Ideally, 'changes' should be specific operations.
        # tailored to what `simulate.py` produces.
        
        return True

    def seed_zone(self, zone: DNSZone):
        """Helper for testing to pre-populate stub."""
        self._zones[zone.domain] = zone.records
