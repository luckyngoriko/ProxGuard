"""
T-438: Authorization dependency for scope enforcement.
"""
from typing import Optional
from fastapi import Request, HTTPException, Header, Depends
from .auth import parse_token_identity, WhoamiData


class ScopeError(Exception):
    """Raised when scope requirements are not met."""
    pass


async def get_identity(
    authorization: Optional[str] = Header(None),
    x_scopes: Optional[str] = Header(None, alias="X-Scopes")
) -> Optional[WhoamiData]:
    """
    Extract identity from Authorization header.
    Returns None if no valid token.
    
    T-438: If DEV_AUTH=1, X-Scopes header can override scopes.
    """
    if not authorization:
        return None
    return parse_token_identity(authorization, x_scopes)


async def require_auth(
    authorization: Optional[str] = Header(None),
    x_scopes: Optional[str] = Header(None, alias="X-Scopes")
) -> WhoamiData:
    """
    Require valid authentication. Returns identity or raises 401.
    
    T-438: If DEV_AUTH=1, X-Scopes header can override scopes.
    """
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "missing_auth",
                    "message_key": "errors.missing_auth",
                    "hint": "Include Authorization header with Bearer token."
                }
            }
        )
    
    identity = parse_token_identity(authorization, x_scopes)
    
    if not identity:
        raise HTTPException(
            status_code=401,
            detail={
                "error": {
                    "code": "invalid_token",
                    "message_key": "errors.invalid_token",
                    "hint": "Token is invalid or expired."
                }
            }
        )
    
    return identity


def require_scopes(required: list[str]):
    """
    Create a dependency that enforces scope requirements.
    
    Usage:
        @router.get("/endpoint", dependencies=[Depends(require_scopes(["read:services"]))])
        def endpoint():
            ...
    
    Returns 403 with structured error if scopes are insufficient.
    """
    async def scope_checker(identity: WhoamiData = Depends(require_auth)) -> WhoamiData:
        present_scopes = set(identity.scopes)
        required_scopes = set(required)
        
        if not required_scopes.issubset(present_scopes):
            missing = list(required_scopes - present_scopes)
            raise HTTPException(
                status_code=403,
                detail={
                    "error": {
                        "code": "insufficient_scope",
                        "message_key": "errors.insufficient_scope",
                        "required": required,
                        "present": identity.scopes,
                        "missing": missing,
                        "hint": "Use a token with required scopes or switch profile."
                    }
                }
            )
        
        return identity
    
    return scope_checker


def require_any_scope(required: list[str]):
    """
    Create a dependency that requires at least ONE of the listed scopes.
    
    Usage:
        @router.get("/endpoint", dependencies=[Depends(require_any_scope(["read:services", "read:audit"]))])
    """
    async def scope_checker(identity: WhoamiData = Depends(require_auth)) -> WhoamiData:
        present_scopes = set(identity.scopes)
        required_scopes = set(required)
        
        if not present_scopes.intersection(required_scopes):
            raise HTTPException(
                status_code=403,
                detail={
                    "error": {
                        "code": "insufficient_scope",
                        "message_key": "errors.insufficient_scope",
                        "required_any": required,
                        "present": identity.scopes,
                        "hint": "Use a token with at least one of the required scopes."
                    }
                }
            )
        
        return identity
    
    return scope_checker
