"""
T-437/T-438: Authentication utilities for /whoami endpoint.
"""
import hashlib
import os
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel


# T-438: Dev auth mode for testing
DEV_AUTH_ENABLED = os.getenv("DEV_AUTH", "0") == "1"


class WhoamiData(BaseModel):
    """Response model for /whoami endpoint."""
    workspace_id: str
    workspace_name: str
    actor_id: str
    actor_type: str
    scopes: list[str]
    issued_at: str
    token_fingerprint: str


def compute_token_fingerprint(token: str) -> str:
    """
    Compute a non-reversible fingerprint for a token.
    Format: sha256:<first8>:<last4>
    """
    sha = hashlib.sha256(token.encode()).hexdigest()[:8]
    last4 = token[-4:] if len(token) >= 4 else token
    return f"sha256:{sha}:{last4}"


def parse_token_identity(
    token: str, 
    x_scopes: Optional[str] = None
) -> Optional[WhoamiData]:
    """
    Parse identity information from a token.
    
    T-438: If DEV_AUTH=1 and X-Scopes header is present, use those scopes instead.
    This is strictly for testing and disabled by default.
    
    For now this is a simple implementation that returns mock data.
    In a full implementation, this would decode a JWT or lookup in a database.
    """
    if not token:
        return None
    
    # Remove "Bearer " prefix if present
    if token.startswith("Bearer "):
        token = token[7:]
    
    if not token:
        return None
    
    # For this implementation, we return demo data based on token existence
    # In a real system, this would validate the token and fetch real identity
    
    # Default workspace from environment or derive from token
    workspace_id = os.getenv("PROXGUARD_WORKSPACE_ID", "ws_default")
    workspace_name = os.getenv("PROXGUARD_WORKSPACE_NAME", "Default Workspace")
    
    # T-438: Dev auth mode - allow X-Scopes header to override scopes
    if DEV_AUTH_ENABLED and x_scopes:
        scopes = [s.strip() for s in x_scopes.split(",") if s.strip()]
    else:
        # Default scopes - in production, these would come from token claims
        # T-438: Updated scope format
        scopes = [
            "read:services",
            "read:releases",
            "read:audit",
            "write:runs",
            "write:releases",
        ]
    
    return WhoamiData(
        workspace_id=workspace_id,
        workspace_name=workspace_name,
        actor_id="actor_token",
        actor_type="token",
        scopes=scopes,
        issued_at=datetime.now(timezone.utc).isoformat(),
        token_fingerprint=compute_token_fingerprint(token),
    )

