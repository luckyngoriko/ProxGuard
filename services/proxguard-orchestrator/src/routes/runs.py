"""T-438: Simulation runs endpoints with scope enforcement."""
import os
import uuid
import httpx
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Any, Dict, Optional

from ..db import insert_evidence_pack, get_evidence_pack
from ..policy import evaluate_policy
from ..authz import require_scopes

router = APIRouter()

SIMULATION_URL = os.getenv("SIMULATION_URL", "http://localhost:8082")


def generate_run_id() -> str:
    """Generate a unique run ID."""
    return f"run_{uuid.uuid4().hex[:12]}"


class RunCreateRequest(BaseModel):
    change_ref: str
    smoke: bool = True
    workspace_id: Optional[str] = None
    manifest: Optional[Dict[str, Any]] = None  # T-408: manifest for policy evaluation


class RunCreateResponse(BaseModel):
    run_id: str
    status: str
    policy_decision: Optional[str] = None  # T-408: allow/warn/block


@router.post(
    "/runs", 
    response_model=RunCreateResponse, 
    status_code=201,
    dependencies=[Depends(require_scopes(["write:runs"]))]
)
def create_run(req: RunCreateRequest):
    """Create a simulation run by calling proxguard-simulation.
    
    T-408: Now evaluates policy on manifest and includes result in evidence.
    Policy decision is returned to caller (allow/warn/block).
    """
    run_id = generate_run_id()
    
    # Call simulation service
    try:
        with httpx.Client(timeout=30.0) as client:
            sim_response = client.post(
                f"{SIMULATION_URL}/simulate",
                json={
                    "change_ref": req.change_ref,
                    "smoke": req.smoke,
                    "workspace_id": req.workspace_id,
                    "manifest": req.manifest,  # T-408: pass manifest to simulation
                },
            )
            sim_response.raise_for_status()
            sim_data = sim_response.json()
    except httpx.HTTPError as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")
    
    # Extract evidence from simulation response
    evidence = sim_data.get("evidence", {})
    verdict = evidence.get("verdict", sim_data.get("status", "failed"))
    risk_score = sim_data.get("risk_score", 0)
    inputs_hash = evidence.get("inputs_hash", "")
    outputs_hash = evidence.get("outputs_hash", "")
    tools = evidence.get("tools", {})
    summary = evidence.get("summary", {})
    manifest = evidence.get("manifest", req.manifest or {})
    
    # ------------------------------------------------------------------
    # T-408: Evaluate policy on manifest
    # ------------------------------------------------------------------
    policy_result = evaluate_policy(manifest)
    
    # Add policy result to tools and summary
    tools["policy"] = policy_result["policy_version"]
    summary["policy"] = {
        "decision": policy_result["decision"],
        "severity": policy_result["severity"],
        "reasons": policy_result["reasons"],
        "policy_version": policy_result["policy_version"],
        "manifest_hash": policy_result["manifest_hash"],
        "deploy_manifest": manifest,  # T-408: include for production re-evaluation
    }
    
    # Persist evidence to DB
    try:
        insert_evidence_pack(
            run_id=run_id,
            change_ref=req.change_ref,
            verdict=verdict,
            risk_score=risk_score,
            inputs_hash=inputs_hash,
            outputs_hash=outputs_hash,
            tools=tools,
            summary=summary,
        )
    except Exception as e:
        print(f"Warning: Failed to persist evidence: {e}")
    
    return RunCreateResponse(
        run_id=run_id,
        status=verdict,
        policy_decision=policy_result["decision"],
    )


class RunGetResponse(BaseModel):
    run_id: str
    status: str
    risk_score: Optional[int] = None
    warnings: list = []
    started_at: Optional[str] = None
    finished_at: Optional[str] = None
    artifact_refs: dict = {}
    policy_decision: Optional[str] = None  # T-408


@router.get(
    "/runs/{run_id}", 
    response_model=RunGetResponse,
    dependencies=[Depends(require_scopes(["read:releases"]))]
)
def get_run(run_id: str):
    """Get run status/result."""
    evidence = get_evidence_pack(run_id)
    if not evidence:
        raise HTTPException(status_code=404, detail="Run not found")
    
    # T-408: Extract policy decision from summary
    policy_info = evidence.get("summary", {}).get("policy", {})
    policy_decision = policy_info.get("decision")
    
    return RunGetResponse(
        run_id=run_id,
        status=evidence["verdict"],
        risk_score=evidence.get("risk_score"),
        warnings=[],
        started_at=evidence.get("ts").isoformat() if evidence.get("ts") else None,
        finished_at=evidence.get("ts").isoformat() if evidence.get("ts") else None,
        artifact_refs={},
        policy_decision=policy_decision,
    )


class RunDiffResponse(BaseModel):
    run_id: str
    summary: str = ""
    diff: dict = {}


@router.get(
    "/runs/{run_id}/diff", 
    response_model=RunDiffResponse,
    dependencies=[Depends(require_scopes(["read:releases"]))]
)
def get_run_diff(run_id: str):
    """Get run diff summary."""
    evidence = get_evidence_pack(run_id)
    if not evidence:
        raise HTTPException(status_code=404, detail="Run not found")
    
    return RunDiffResponse(
        run_id=run_id,
        summary=evidence.get("summary", {}).get("note", ""),
        diff=evidence.get("summary", {}),
    )


class EvidenceResponse(BaseModel):
    run_id: str
    release_id: Optional[str] = None
    verdict: str
    inputs_hash: str
    outputs_hash: str
    tools: dict = {}
    summary: dict = {}


@router.get(
    "/runs/{run_id}/evidence", 
    response_model=EvidenceResponse,
    dependencies=[Depends(require_scopes(["read:releases"]))]
)
def get_run_evidence(run_id: str):
    """Get evidence pack for a run."""
    evidence = get_evidence_pack(run_id)
    if not evidence:
        raise HTTPException(status_code=404, detail="Run not found")
    
    return EvidenceResponse(
        run_id=run_id,
        release_id=evidence.get("release_id"),
        verdict=evidence["verdict"],
        inputs_hash=evidence["inputs_hash"],
        outputs_hash=evidence["outputs_hash"],
        tools=evidence.get("tools", {}),
        summary=evidence.get("summary", {}),
    )
