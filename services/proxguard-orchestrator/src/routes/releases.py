"""T-438: Releases endpoints with scope enforcement."""
from __future__ import annotations

import hashlib
import json
import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from typing import List, Optional

from ..db import get_evidence_pack, insert_release, get_release, update_release_status, list_releases
from ..authz import require_scopes


router = APIRouter(tags=["releases"])



def _hex12() -> str:
    return uuid.uuid4().hex[:12]


def _sha256_prefixed(data: bytes) -> str:
    return "sha256:" + hashlib.sha256(data).hexdigest()


def _canonical_json_bytes(obj: Any) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


class CreateReleaseRequest(BaseModel):
    run_id: str = Field(..., min_length=4)


class CreateReleaseResponse(BaseModel):
    release_id: str
    status: str


class ReleaseResponse(BaseModel):
    release_id: str
    run_id: str
    status: str
    manifest_hash: str
    package_ref: str
    created_at: datetime
    meta: Dict[str, Any]


class SubmitReleaseResponse(BaseModel):
    release_id: str
    status: str



@router.get(
    "/releases", 
    response_model=List[ReleaseResponse],
    dependencies=[Depends(require_scopes(["read:releases"]))]
)
def list_releases_endpoint(limit: int = 50) -> List[ReleaseResponse]:
    """List releases. Requires read:releases scope."""
    return [ReleaseResponse(**r) for r in list_releases(limit)]


@router.post(
    "/releases", 
    response_model=CreateReleaseResponse,
    dependencies=[Depends(require_scopes(["write:releases"]))]
)
def create_release(req: CreateReleaseRequest) -> CreateReleaseResponse:
    """Create a release from a passed run. Requires write:releases scope."""
    evidence = get_evidence_pack(req.run_id)
    if not evidence:
        raise HTTPException(status_code=404, detail="run_id not found")
    if evidence.get("verdict") != "passed":
        raise HTTPException(status_code=409, detail="run is not passed")

    release_id = f"rel_{_hex12()}"
    package_ref = f"inbox://{release_id}.json"

    manifest: Dict[str, Any] = {
        "release_id": release_id,
        "run_id": evidence["id"],
        "change_ref": evidence["change_ref"],
        "verdict": evidence["verdict"],
        "inputs_hash": evidence["inputs_hash"],
        "outputs_hash": evidence["outputs_hash"],
        "tools": evidence.get("tools") or {},
        "summary": evidence.get("summary") or {},
        "ts": evidence["ts"].astimezone(timezone.utc).isoformat(),
    }

    manifest_hash = _sha256_prefixed(_canonical_json_bytes(manifest))
    meta = {"created_by": "system", "schema": "v1", "note": "milestone1"}

    insert_release(
        release_id=release_id,
        run_id=req.run_id,
        status="created",
        manifest_hash=manifest_hash,
        package_ref=package_ref,
        meta=meta,
    )

    return CreateReleaseResponse(release_id=release_id, status="created")


@router.get(
    "/releases/{release_id}", 
    response_model=ReleaseResponse,
    dependencies=[Depends(require_scopes(["read:releases"]))]
)
def read_release(release_id: str) -> ReleaseResponse:
    """Get release details. Requires read:releases scope."""
    rel = get_release(release_id)
    if not rel:
        raise HTTPException(status_code=404, detail="release_id not found")
    return ReleaseResponse(**rel)


@router.post(
    "/releases/{release_id}/submit", 
    response_model=SubmitReleaseResponse, 
    status_code=202,
    dependencies=[Depends(require_scopes(["write:releases"]))]
)
def submit_release(release_id: str) -> SubmitReleaseResponse:
    """Submit a release to the inbox for production to consume.
    
    Package Integrity (T-407):
    - manifest: canonical JSON of release metadata
    - manifest_hash: sha256 of canonical JSON bytes of manifest
    - package_hash: sha256 of the final file bytes written to inbox
    
    Production MUST verify both hashes before applying.
    """
    rel = get_release(release_id)
    if not rel:
        raise HTTPException(status_code=404, detail="release_id not found")
    if rel.get("status") != "created":
        raise HTTPException(status_code=409, detail="release not in created state")

    evidence = get_evidence_pack(rel["run_id"])
    if not evidence:
        raise HTTPException(status_code=409, detail="run_id missing for release")
    if evidence.get("verdict") != "passed":
        raise HTTPException(status_code=409, detail="run is not passed")

    # ------------------------------------------------------------------
    # MANIFEST: Canonical representation of release metadata
    # Used for manifest_hash computation (sort_keys, no spaces)
    # ------------------------------------------------------------------
    manifest: Dict[str, Any] = {
        "release_id": rel["release_id"],
        "run_id": rel["run_id"],
        "change_ref": evidence["change_ref"],
        "verdict": evidence["verdict"],
        "inputs_hash": evidence["inputs_hash"],
        "outputs_hash": evidence["outputs_hash"],
        "tools": evidence.get("tools") or {},
        "summary": evidence.get("summary") or {},
        "ts": evidence["ts"].astimezone(timezone.utc).isoformat(),
    }
    
    # ------------------------------------------------------------------
    # MANIFEST_HASH: SHA256 of canonical JSON (sort_keys, separators=(',',':'))
    # Production recomputes this to verify manifest integrity
    # ------------------------------------------------------------------
    manifest_hash = _sha256_prefixed(_canonical_json_bytes(manifest))
    
    created_at = datetime.now(timezone.utc).isoformat()
    meta = {"created_by": "system", "schema": "v1", "submitted_at": created_at}

    # ------------------------------------------------------------------
    # PACKAGE: Full structure written to inbox
    # Includes manifest, manifest_hash, and package_hash (computed below)
    # ------------------------------------------------------------------
    package: Dict[str, Any] = {
        "release_id": rel["release_id"],
        "run_id": rel["run_id"],
        "manifest": manifest,
        "manifest_hash": manifest_hash,
        "created_at": created_at,
        "meta": meta,
        # package_hash added below after computing final bytes
    }
    
    # ------------------------------------------------------------------
    # PACKAGE_HASH: SHA256 of the package JSON bytes (excluding package_hash itself)
    # We serialize without package_hash, compute hash, then add it
    # Production verifies: sha256(file_bytes_without_package_hash_field) == package_hash
    # ------------------------------------------------------------------
    package_bytes_for_hash = _canonical_json_bytes(package)
    package_hash = _sha256_prefixed(package_bytes_for_hash)
    package["package_hash"] = package_hash

    inbox_path = os.environ.get("INBOX_PATH", "/inbox")
    os.makedirs(inbox_path, exist_ok=True)
    out_path = os.path.join(inbox_path, f"{release_id}.json")

    # Write atomically via tmp file
    tmp_path = out_path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(package, f, ensure_ascii=False, indent=2, sort_keys=True)
        f.write("\n")
    os.replace(tmp_path, out_path)

    ok = update_release_status(release_id, "submitted")
    if not ok:
        raise HTTPException(status_code=500, detail="failed to update release status")

    return SubmitReleaseResponse(release_id=release_id, status="submitted")
