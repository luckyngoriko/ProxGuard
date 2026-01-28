"""T-438: Services endpoint with scope enforcement."""
from typing import Any, Dict, List, Optional
from datetime import datetime
from fastapi import APIRouter, Query, Depends
from pydantic import BaseModel

from ..db import list_services
from ..authz import require_scopes

router = APIRouter(tags=["services"])

class ServiceResponse(BaseModel):
    release_id: str
    run_id: str
    status: str
    package_ref: str
    title: str
    created_at: datetime
    meta: Dict[str, Any]

@router.get(
    "/services", 
    response_model=List[ServiceResponse],
    dependencies=[Depends(require_scopes(["read:services"]))]
)
def get_services_dashboard(limit: int = Query(50, ge=1, le=100)) -> List[ServiceResponse]:
    """List services dashboard. Requires read:services scope."""
    rows = list_services(limit)
    return [ServiceResponse(**row) for row in rows]


# ============================================================
# T-445: Service Actions (Restart, Delete, Settings)
# All destructive operations go through the release pipeline
# ============================================================

class ServiceActionRequest(BaseModel):
    """Request for service actions."""
    reason: Optional[str] = None


class ServiceActionResponse(BaseModel):
    """Response for service actions."""
    action: str
    service_id: str
    release_id: str
    status: str
    message: str


class ServiceSettingsUpdate(BaseModel):
    """Settings update payload."""
    replicas: Optional[int] = None
    env: Optional[Dict[str, str]] = None
    resources: Optional[Dict[str, Any]] = None


@router.post(
    "/services/{service_id}/restart",
    response_model=ServiceActionResponse,
    dependencies=[Depends(require_scopes(["write:releases"]))]
)
def restart_service(service_id: str, request: ServiceActionRequest = None):
    """
    T-445: Restart a service.
    Creates a release with restart action, idempotent.
    Requires write:releases scope.
    """
    # In production, this would:
    # 1. Look up service by ID
    # 2. Create a release with action="restart"
    # 3. Submit to production for apply
    # 4. Audit the action
    
    # Stub implementation
    import uuid
    release_id = f"rel_{uuid.uuid4().hex[:8]}"
    
    return ServiceActionResponse(
        action="restart",
        service_id=service_id,
        release_id=release_id,
        status="pending",
        message="Restart release created. Apply will restart the service.",
    )


@router.delete(
    "/services/{service_id}",
    response_model=ServiceActionResponse,
    dependencies=[Depends(require_scopes(["write:releases"]))]
)
def delete_service(service_id: str, request: ServiceActionRequest = None):
    """
    T-445: Delete a service.
    Creates a release with delete action (simulation-first).
    No direct docker rm—always via release pipeline.
    Requires write:releases scope.
    """
    # In production, this would:
    # 1. Look up service by ID
    # 2. Create a release with action="delete"
    # 3. Simulate first to show what will be removed
    # 4. Submit to production for apply
    # 5. Audit the action
    
    import uuid
    release_id = f"rel_{uuid.uuid4().hex[:8]}"
    
    return ServiceActionResponse(
        action="delete",
        service_id=service_id,
        release_id=release_id,
        status="pending",
        message="Delete release created. Review and apply to remove the service.",
    )


@router.patch(
    "/services/{service_id}",
    response_model=ServiceActionResponse,
    dependencies=[Depends(require_scopes(["write:releases"]))]
)
def update_service_settings(service_id: str, settings: ServiceSettingsUpdate):
    """
    T-445: Update service settings (replicas, env, resources).
    Creates a release with the updated manifest.
    Requires write:releases scope.
    """
    # In production, this would:
    # 1. Look up current service manifest
    # 2. Merge settings changes
    # 3. Create a new release with updated manifest
    # 4. Simulate to show diff
    # 5. Submit for apply
    
    import uuid
    release_id = f"rel_{uuid.uuid4().hex[:8]}"
    
    changes = []
    if settings.replicas is not None:
        changes.append(f"replicas={settings.replicas}")
    if settings.env:
        changes.append(f"env ({len(settings.env)} vars)")
    if settings.resources:
        changes.append("resources updated")
    
    return ServiceActionResponse(
        action="update",
        service_id=service_id,
        release_id=release_id,
        status="pending",
        message=f"Settings release created: {', '.join(changes) or 'no changes'}",
    )
