"""Structured logging for ProxGuard Production.

Emits JSON logs to stdout and pushes to Loki (best-effort).
"""
import os
import json
import urllib.request
from datetime import datetime, timezone
from typing import Optional

LOKI_URL = os.getenv("LOKI_URL", "http://loki:3100")
COMPONENT = "production"


def log_event(
    level: str,
    action: str,
    release_id: Optional[str] = None,
    result: Optional[str] = None,
    reason: Optional[str] = None,
) -> None:
    """Emit a structured log event.
    
    Args:
        level: Log level (info, warn, error)
        action: Action being logged (e.g., production.apply.ok)
        release_id: The release ID if applicable
        result: Result of the action (ok, already_applied, failed)
        reason: Optional reason/message
    """
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    
    event = {
        "ts": ts,
        "level": level,
        "component": COMPONENT,
        "action": action,
    }
    
    if release_id:
        event["release_id"] = release_id
    if result:
        event["result"] = result
    if reason:
        event["reason"] = reason
    
    # Single-line JSON log to stdout
    log_line = json.dumps(event, separators=(",", ":"))
    print(log_line, flush=True)
    
    # Push to Loki (best-effort, no retries)
    _push_to_loki(ts, log_line, release_id)


def _push_to_loki(ts: str, log_line: str, release_id: Optional[str]) -> None:
    """Push log to Loki (best-effort)."""
    try:
        # Loki expects nanosecond timestamp as string
        ts_ns = str(int(datetime.now(timezone.utc).timestamp() * 1e9))
        
        labels = {"component": COMPONENT}
        if release_id:
            labels["release_id"] = release_id
        
        payload = {
            "streams": [
                {
                    "stream": labels,
                    "values": [[ts_ns, log_line]],
                }
            ]
        }
        
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            f"{LOKI_URL}/loki/api/v1/push",
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        
        with urllib.request.urlopen(req, timeout=2) as resp:
            pass  # Best-effort, ignore response
    except Exception:
        # Never break production flow due to logging failure
        pass
