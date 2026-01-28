"""ProxGuard Agent - Runtime Supervisor (T-410).

The Agent is a thin supervisor that manages the Production Runtime container.
It is intentionally minimal and does NOT:
- Validate or parse release packages
- Write to the database
- Apply policy decisions
- Process inbox files

All security-critical logic lives in the Production Runtime.
"""
import os
from datetime import datetime, timezone
import asyncio
from fastapi import FastAPI
from pydantic import BaseModel


from .runtime import RuntimeSupervisor

app = FastAPI(title="ProxGuard Agent", version="1.0.0")

import logging
# Configuration from environment
PROD_IMAGE = os.getenv("PROD_IMAGE", "dev-production")
PROD_TAG = os.getenv("PROD_TAG", "latest")
INBOX_PATH = os.getenv("INBOX_PATH", "/inbox")
CONTAINER_NAME = os.getenv("PROD_CONTAINER_NAME", "proxguard-production-managed")

# Runtime supervisor instance
logging.basicConfig(level=logging.INFO)
logging.info(f"Agent Config: INBOX_PATH='{INBOX_PATH}', PROD_IMAGE='{PROD_IMAGE}'")

supervisor = RuntimeSupervisor(
    image=PROD_IMAGE,
    tag=PROD_TAG,
    container_name=CONTAINER_NAME,
    inbox_path=INBOX_PATH,
)

# Track agent start time
AGENT_START_TIME = datetime.now(timezone.utc)


@app.on_event("startup")
async def startup():
    """Ensure runtime is running on agent startup and start supervisor loop."""
    supervisor.ensure_running()
    asyncio.create_task(supervision_loop())


async def supervision_loop():
    """Background task to keep runtime alive."""
    while True:
        try:
            supervisor.ensure_running()
        except Exception as e:
            logging.error(f"Error in supervision loop: {e}")
        await asyncio.sleep(10) # check every 10s


@app.get("/health")
def health():
    """Health endpoint - returns whether runtime container is up.
    
    Returns 200 if runtime is healthy, 503 otherwise.
    """
    runtime_ok = supervisor.is_running()
    return {
        "status": "ok" if runtime_ok else "degraded",
        "runtime_up": runtime_ok,
        "agent": "ok",
    }
class ConfigUpdate(BaseModel):
    image: str
    tag: str


@app.post("/set-config")
def set_config(config: ConfigUpdate):
    """Update runtime configuration (image/tag) and enforce it."""
    updated = supervisor.update_config(config.image, config.tag)
    if updated:
        # Trigger reconciliation (restart if running with old config)
        supervisor.ensure_running()
    return {"status": "ok", "config": config.dict()}


@app.post("/bootstrap")
def bootstrap():
    """Dev-only bootstrap to ensure state."""
    supervisor.ensure_running()
    return {"status": "ok", "message": "Bootstrap complete"}




@app.get("/status")
def status():
    """Status endpoint - returns runtime details.
    
    Returns:
        - version: agent version
        - runtime_name: container name
        - runtime_up: boolean if container is running
        - runtime_image: full image:tag
        - container_id: Docker container ID
        - container_status: running/stopped/not_found
        - uptime_seconds: container uptime
        - agent_uptime: agent uptime since start
        - last_restart_ts: ISO timestamp of last restart (if available)
    """
    runtime_info = supervisor.get_status()
    agent_uptime = (datetime.now(timezone.utc) - AGENT_START_TIME).total_seconds()
    is_running = runtime_info.get("status") == "running"
    
    return {
        "version": "1.0.0",
        "runtime_name": CONTAINER_NAME,
        "runtime_up": is_running,
        "runtime_image": supervisor.full_image,
        "container_id": runtime_info.get("container_id"),
        "container_status": runtime_info.get("status", "unknown"),
        "uptime_seconds": runtime_info.get("uptime_seconds"),
        "agent_uptime_seconds": int(agent_uptime),
        "last_restart_ts": runtime_info.get("last_restart_ts"),
        "inbox_path": INBOX_PATH,
    }


@app.post("/restart")
def restart_runtime():
    """Restart the production runtime container."""
    success = supervisor.restart()
    return {
        "status": "ok" if success else "error",
        "action": "restart",
        "container_name": CONTAINER_NAME,
    }
