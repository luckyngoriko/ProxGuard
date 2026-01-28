"""T-438: CLI execute endpoint with scope enforcement."""
import os
import uuid
import httpx
from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel
from typing import Optional, List

from ..db import insert_cli_history, get_cli_history, insert_evidence_pack
from ..cli_allowlist import CliRouter
from ..authz import require_auth, require_scopes
from ..auth import WhoamiData

router = APIRouter()

SIMULATION_URL = os.getenv("SIMULATION_URL", "http://localhost:8082")


def generate_audit_id() -> str:
    """Generate a unique audit ID."""
    return f"aud_{uuid.uuid4().hex[:12]}"


def generate_history_id() -> str:
    """Generate a unique history ID."""
    return f"hist_{uuid.uuid4().hex[:12]}"


def generate_run_id() -> str:
    """Generate a unique run ID."""
    return f"run_{uuid.uuid4().hex[:12]}"


def get_health_info() -> dict:
    """Get orchestrator health info."""
    from datetime import datetime, timezone
    return {
        "status": "ok",
        "version": "1.0.0",
        "time": datetime.now(timezone.utc).isoformat()
    }


def create_run(change_ref: str, smoke: bool = True, workspace_id: str = None) -> dict:
    """Create a simulation run by calling proxguard-simulation."""
    run_id = generate_run_id()
    
    # Call simulation service
    try:
        with httpx.Client(timeout=30.0) as client:
            sim_response = client.post(
                f"{SIMULATION_URL}/simulate",
                json={
                    "change_ref": change_ref,
                    "smoke": smoke,
                    "workspace_id": workspace_id,
                },
            )
            sim_response.raise_for_status()
            sim_data = sim_response.json()
    except httpx.HTTPError as e:
        raise Exception(f"Simulation failed: {str(e)}")
    
    # Extract evidence from simulation response
    evidence = sim_data.get("evidence", {})
    verdict = evidence.get("verdict", sim_data.get("status", "failed"))
    risk_score = sim_data.get("risk_score", 0)
    inputs_hash = evidence.get("inputs_hash", "")
    outputs_hash = evidence.get("outputs_hash", "")
    tools = evidence.get("tools", {})
    summary = evidence.get("summary", {})
    
    # Persist evidence to DB
    try:
        insert_evidence_pack(
            run_id=run_id,
            change_ref=change_ref,
            verdict=verdict,
            risk_score=risk_score,
            inputs_hash=inputs_hash,
            outputs_hash=outputs_hash,
            tools=tools,
            summary=summary,
        )
    except Exception as e:
        print(f"Warning: Failed to persist evidence: {e}")
    
    return {"run_id": run_id, "status": verdict}


def create_release(run_id: str) -> dict:
    """Create a release from a successful run."""
    from ..routes.releases import create_release as api_create_release
    from ..routes.releases import CreateReleaseRequest
    
    req = CreateReleaseRequest(run_id=run_id)
    response = api_create_release(req)
    return {"release_id": response.release_id, "status": response.status}


def submit_release(release_id: str) -> dict:
    """Submit a release."""
    from ..routes.releases import submit_release as api_submit_release
    
    response = api_submit_release(release_id)
    return {"release_id": response.release_id, "status": response.status}


# Create the CLI router instance
cli_router = CliRouter(
    runs_handler=create_run,
    health_handler=get_health_info,
    release_create_handler=create_release,
    release_submit_handler=submit_release,
)


class CliExecuteRequest(BaseModel):
    command: str
    workspace_id: Optional[str] = None
    env: str = "sim"
    dry_run: bool = False


class CliExecuteResponse(BaseModel):
    exit_code: int
    stdout: str
    result: dict
    warnings: List[str]
    audit_id: str


def _get_required_scopes_for_command(command: str) -> list[str]:
    """
    T-438: Determine required scopes based on command prefix.
    """
    command_lower = command.strip().lower()
    
    if command_lower.startswith("sim "):
        return ["write:runs"]
    elif command_lower.startswith("release "):
        return ["write:releases"]
    elif command_lower.startswith("health"):
        return []  # Public
    else:
        # Unknown command - will be rejected by allowlist anyway
        return []


@router.post("/cli/execute", response_model=CliExecuteResponse)
async def cli_execute(
    req: CliExecuteRequest,
    identity: WhoamiData = Depends(require_auth)
):
    """Execute an allowlisted CLI command via orchestrator (NO SHELL).
    
    T-438: Scope enforcement based on command type:
    - sim * -> requires write:runs
    - release * -> requires write:releases
    - health -> public
    """
    audit_id = generate_audit_id()
    
    # T-438: Check scopes based on command
    required_scopes = _get_required_scopes_for_command(req.command)
    if required_scopes:
        present_scopes = set(identity.scopes)
        required_set = set(required_scopes)
        if not required_set.issubset(present_scopes):
            missing = list(required_set - present_scopes)
            raise HTTPException(
                status_code=403,
                detail={
                    "error": {
                        "code": "insufficient_scope",
                        "message_key": "errors.insufficient_scope",
                        "required": required_scopes,
                        "present": identity.scopes,
                        "missing": missing,
                        "hint": f"Command '{req.command.split()[0]}' requires {required_scopes[0]} scope."
                    }
                }
            )
    
    # Route command through allowlist parser
    exit_code, stdout, result, warnings = cli_router.execute(req.command)
    
    # Persist to cli_history
    try:
        history_id = generate_history_id()
        insert_cli_history(
            history_id=history_id,
            actor=identity.actor_id,  # T-438: use identity instead of hardcoded
            command=req.command,
            exit_code=exit_code,
            stdout=stdout,
            warnings=warnings,
            audit_id=audit_id,
        )
    except Exception as e:
        print(f"Warning: Failed to persist CLI history: {e}")
    
    return CliExecuteResponse(
        exit_code=exit_code,
        stdout=stdout,
        result=result,
        warnings=warnings,
        audit_id=audit_id,
    )


class CliHistoryItem(BaseModel):
    ts: str
    actor: str
    command: str
    exit_code: int
    audit_id: str


class CliHistoryResponse(BaseModel):
    items: List[CliHistoryItem]


@router.get("/cli/history", response_model=CliHistoryResponse)
def cli_history_list(limit: int = 50):
    """List recent CLI executions."""
    if limit < 1:
        limit = 1
    if limit > 200:
        limit = 200
    
    try:
        rows = get_cli_history(limit=limit)
        items = [
            CliHistoryItem(
                ts=row["ts"].isoformat() if row.get("ts") else "",
                actor=row.get("actor", ""),
                command=row.get("command", ""),
                exit_code=row.get("exit_code", 0),
                audit_id=row.get("audit_id", ""),
            )
            for row in rows
        ]
    except Exception as e:
        print(f"Warning: Failed to fetch CLI history: {e}")
        items = []
    
    return CliHistoryResponse(items=items)
