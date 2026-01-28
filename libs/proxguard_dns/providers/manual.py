"""Manual DNS Provider.

Non-automated provider that generates human-readable instructions
for users who manage DNS manually or with unsupported providers.
"""

from typing import List, Any
from ..models import DNSZone, DNSRecord
from .base import DNSProvider


class ManualProvider(DNSProvider):
    """Manual DNS provider for non-automated DNS management.
    
    Instead of making API calls, this provider generates instructions
    that users can follow to manually update their DNS records.
    
    Use cases:
    - DNS providers without API support
    - Users who prefer manual control
    - Testing and dry-run scenarios
    """
    
    def __init__(self):
        self._pending_instructions: List[str] = []
        self._known_records: List[DNSRecord] = []
    
    @property
    def provider_name(self) -> str:
        return "manual"
    
    def supports_dynamic_updates(self) -> bool:
        """Manual provider cannot make live updates."""
        return False
    
    def list_records(self, zone_name: str) -> List[DNSRecord]:
        """List records. Returns empty as we cannot query external DNS."""
        print(f"[MANUAL] Cannot query records for {zone_name} - manual provider")
        return self._known_records
    
    def get_zone(self, zone_name: str) -> DNSZone:
        """Get zone. Returns empty zone with any pre-seeded records."""
        return DNSZone(domain=zone_name, records=self._known_records)
    
    def apply_changes(self, zone_name: str, changes: List[Any]) -> bool:
        """Generate instructions instead of applying changes."""
        self._pending_instructions = []
        
        self._pending_instructions.append(f"# DNS Changes Required for {zone_name}")
        self._pending_instructions.append("")
        self._pending_instructions.append("Please make the following changes in your DNS control panel:")
        self._pending_instructions.append("")
        
        for i, change in enumerate(changes, 1):
            action = change.get("action", "unknown")
            record = change.get("record", {})
            
            if action == "add":
                self._pending_instructions.append(
                    f"{i}. ADD: {record.get('type', 'A')} record"
                )
                self._pending_instructions.append(
                    f"   Name: {record.get('name', '@')}"
                )
                self._pending_instructions.append(
                    f"   Value: {record.get('value', '')}"
                )
                if record.get('ttl'):
                    self._pending_instructions.append(
                        f"   TTL: {record.get('ttl')} seconds"
                    )
            elif action == "delete":
                self._pending_instructions.append(
                    f"{i}. DELETE: {record.get('type', 'A')} record for {record.get('name', '@')}"
                )
            elif action == "update":
                self._pending_instructions.append(
                    f"{i}. UPDATE: {record.get('type', 'A')} record for {record.get('name', '@')}"
                )
                self._pending_instructions.append(
                    f"   New Value: {record.get('value', '')}"
                )
            
            self._pending_instructions.append("")
        
        print(f"[MANUAL] Generated instructions for {len(changes)} changes")
        return True
    
    def get_instructions(self) -> str:
        """Get formatted instructions for manual DNS changes."""
        return "\n".join(self._pending_instructions)
    
    def seed_records(self, records: List[DNSRecord]) -> None:
        """Pre-populate known records for diffing."""
        self._known_records = records
