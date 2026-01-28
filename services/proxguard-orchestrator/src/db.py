"""Database connection and persistence for ProxGuard Orchestrator."""
import os
import json
from datetime import datetime, timezone
from typing import Optional
import psycopg2
from psycopg2.extras import RealDictCursor

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://proxguard_sim:simpass@localhost:5432/proxguard")


def get_connection():
    """Get a database connection."""
    return psycopg2.connect(DATABASE_URL)


def insert_evidence_pack(
    run_id: str,
    change_ref: str,
    verdict: str,
    risk_score: int,
    inputs_hash: str,
    outputs_hash: str,
    tools: dict,
    summary: dict,
    baseline_release_id: Optional[str] = None,
    release_id: Optional[str] = None,
) -> str:
    """Insert a row into sim.evidence_pack."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO sim.evidence_pack 
                (id, change_ref, baseline_release_id, release_id, verdict, 
                 risk_score, inputs_hash, outputs_hash, tools, summary)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    verdict = EXCLUDED.verdict,
                    risk_score = EXCLUDED.risk_score,
                    outputs_hash = EXCLUDED.outputs_hash,
                    tools = EXCLUDED.tools,
                    summary = EXCLUDED.summary
                RETURNING id
                """,
                (
                    run_id,
                    change_ref,
                    baseline_release_id,
                    release_id,
                    verdict,
                    risk_score,
                    inputs_hash,
                    outputs_hash,
                    json.dumps(tools),
                    json.dumps(summary),
                ),
            )
            conn.commit()
            return cur.fetchone()[0]


def get_evidence_pack(run_id: str) -> Optional[dict]:
    """Get evidence pack by run_id."""
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT * FROM sim.evidence_pack WHERE id = %s", (run_id,))
            row = cur.fetchone()
            return dict(row) if row else None


def insert_cli_history(
    history_id: str,
    actor: str,
    command: str,
    exit_code: int,
    stdout: str,
    warnings: list,
    audit_id: str,
) -> str:
    """Insert a row into sim.cli_history."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO sim.cli_history 
                (id, actor, command, exit_code, stdout, warnings, audit_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id
                """,
                (
                    history_id,
                    actor,
                    command,
                    exit_code,
                    stdout,
                    json.dumps(warnings),
                    audit_id,
                ),
            )
            conn.commit()
            return cur.fetchone()[0]


def get_cli_history(limit: int = 50) -> list:
    """Get recent CLI history."""
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                "SELECT * FROM sim.cli_history ORDER BY ts DESC LIMIT %s", (limit,)
            )
            return [dict(row) for row in cur.fetchall()]


def insert_release(
    release_id: str,
    run_id: str,
    status: str,
    manifest_hash: str,
    package_ref: str,
    meta: Optional[dict] = None,
) -> str:
    """Insert a row into sim.release."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO sim.release 
                (release_id, run_id, status, manifest_hash, package_ref, meta)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING release_id
                """,
                (
                    release_id,
                    run_id,
                    status,
                    manifest_hash,
                    package_ref,
                    json.dumps(meta or {}),
                ),
            )
            conn.commit()
            return cur.fetchone()[0]


def get_release(release_id: str) -> Optional[dict]:
    """Get release by release_id."""
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT * FROM sim.release WHERE release_id = %s", (release_id,))
            row = cur.fetchone()
            return dict(row) if row else None


def update_release_status(release_id: str, status: str) -> bool:
    """Update release status."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE sim.release SET status = %s WHERE release_id = %s",
                (status, release_id),
            )
            conn.commit()
            return cur.rowcount > 0

def list_releases(limit: int = 50) -> list:
    """List releases ordered by created_at desc."""
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT * FROM sim.release 
                ORDER BY created_at DESC 
                LIMIT %s
                """,
                (limit,),
            )
            return [dict(row) for row in cur.fetchall()]


def list_audit_events(release_id: str, limit: int = 100) -> list:
    """List audit events for a specific release."""
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT * FROM prod.audit_event 
                WHERE release_id = %s 
                ORDER BY ts DESC 
                LIMIT %s
                """,
                (release_id, limit),
            )
            return [dict(row) for row in cur.fetchall()]


def list_services(limit: int = 50) -> list:
    """
    Derived view: services based on distinct package_ref/meta.
    For v1, we group by 'package_ref' as a proxy for 'Service'.
    Returns the latest release for each package_ref.
    """
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT DISTINCT ON (package_ref)
                    release_id,
                    run_id,
                    status,
                    package_ref,
                    meta,
                    created_at,
                    -- Extract service name from meta if exists, else fallback
                    COALESCE(meta->>'service_name', package_ref) as title
                FROM sim.release
                ORDER BY package_ref, created_at DESC
                LIMIT %s
                """,
                (limit,),
            )
            return [dict(row) for row in cur.fetchall()]
