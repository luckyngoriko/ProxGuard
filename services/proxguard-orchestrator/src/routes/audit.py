"""T-438: Audit endpoint with scope enforcement."""
from typing import Any, Dict, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query, Depends
from pydantic import BaseModel

from ..db import list_audit_events
from ..authz import require_scopes

router = APIRouter(tags=["audit"])

class AuditEventResponse(BaseModel):
    id: str
    ts: datetime
    actor: str
    action: str
    target: str
    result: str
    release_id: str
    details: Dict[str, Any]

@router.get(
    "/audit", 
    response_model=List[AuditEventResponse],
    dependencies=[Depends(require_scopes(["read:audit"]))]
)
def get_audit_timeline(
    release_id: str = Query(..., min_length=1),
    limit: int = Query(100, ge=1, le=1000)
) -> List[AuditEventResponse]:
    """List audit events for a release. Requires read:audit scope."""
    rows = list_audit_events(release_id, limit)
    return [AuditEventResponse(**row) for row in rows]
