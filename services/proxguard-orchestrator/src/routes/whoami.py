"""
T-437: /whoami endpoint for identity and permissions.
"""
from fastapi import APIRouter, Header, HTTPException
from typing import Optional
from ..auth import parse_token_identity

router = APIRouter(tags=["identity"])


@router.get(
    "/whoami",
    summary="Get current identity and permissions",
    response_description="Identity information for the current token",
    responses={
        200: {
            "description": "Successfully retrieved identity",
            "content": {
                "application/json": {
                    "example": {
                        "workspace_id": "ws_demo",
                        "workspace_name": "Demo Workspace",
                        "actor_id": "actor_system",
                        "actor_type": "token",
                        "scopes": ["services:read", "releases:read", "audit:read", "deploy:write"],
                        "issued_at": "2026-01-27T10:00:00Z",
                        "token_fingerprint": "sha256:ab12cd34:c92f"
                    }
                }
            }
        },
        401: {"description": "Invalid or missing token"},
        403: {"description": "Token valid but insufficient privileges"}
    }
)
async def whoami(authorization: Optional[str] = Header(None)):
    """
    Get identity and permissions for the current authentication token.
    
    Returns workspace information, actor identity, and scopes (permissions).
    The token_fingerprint is a non-reversible hash that can be used for
    troubleshooting without exposing the actual token.
    """
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Missing Authorization header"
        )
    
    identity = parse_token_identity(authorization)
    
    if not identity:
        raise HTTPException(
            status_code=401,
            detail="Invalid or unrecognized token"
        )
    
    return identity.model_dump()
