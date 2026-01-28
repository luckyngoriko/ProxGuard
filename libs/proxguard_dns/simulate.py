from typing import List, Dict, Any, Set
from pydantic import BaseModel

from .models import DNSZone, DNSRecord
from .providers.base import DNSProvider

class DNSAction(BaseModel):
    action: str  # "CREATE", "DELETE", "UPDATE" (v1 might utilize del/create)
    record: DNSRecord
    reason: str = "Policy compliance"

class SimulationResult(BaseModel):
    zone: str
    actions: List[DNSAction]
    changes_detected: bool

def compute_diff(desired: List[DNSRecord], actual: List[DNSRecord]) -> List[DNSAction]:
    """
    Compute the difference between desired and actual records.
    Returns a list of actions to reach desired state.
    """
    # Naive set difference.
    # We serialize records to exclude mutable or transient fields if any,
    # but our models are mostly pure data. 
    # Note: Logic must handle duplicates carefully if they are valid in DNS (e.g. multiple A records).
    
    # Simple approach: serialized set comparison
    # But we need to track original objects to return them.
    
    desired_map = _map_records(desired)
    actual_map = _map_records(actual)
    
    desired_keys = set(desired_map.keys())
    actual_keys = set(actual_map.keys())
    
    to_create = desired_keys - actual_keys
    to_delete = actual_keys - desired_keys
    
    actions = []
    
    for key in to_delete:
        # In v1, we just delete unknown records.
        # Warning: This is "strict" mode (Managed DNS).
        # We might want "overlay" mode later.
        actions.append(DNSAction(
            action="DELETE",
            record=actual_map[key],
            reason="Record not in manifest"
        ))
        
    for key in to_create:
        actions.append(DNSAction(
            action="CREATE",
            record=desired_map[key],
            reason="Missing required record"
        ))
        
    return actions

def _map_records(records: List[DNSRecord]) -> Dict[str, DNSRecord]:
    """Helper to map hashable signature to record object."""
    mapping = {}
    for r in records:
        # Signature: type:name:value (roughly)
        # We use model_dump_json to be precise about fields
        # Ideally, we sort keys to be deterministic, but pydantic usually is.
        sig = r.model_dump_json(exclude_none=True)
        mapping[sig] = r
    return mapping

def simulate(manifest: DNSZone, provider: DNSProvider) -> SimulationResult:
    """
    Orchestrate the simulation.
    """
    # 1. Fetch current state
    current_records = provider.list_records(manifest.domain)
    
    # 2. Compute plan
    actions = compute_diff(manifest.records, current_records)
    
    return SimulationResult(
        zone=manifest.domain,
        actions=actions,
        changes_detected=len(actions) > 0
    )
