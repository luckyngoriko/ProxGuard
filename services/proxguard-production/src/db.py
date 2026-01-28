"""Database connection for ProxGuard Production."""
import os
import json
from typing import Optional
import psycopg2
from psycopg2.extras import RealDictCursor

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://proxguard_prod:prodpass@localhost:5432/proxguard")


def get_connection():
    """Get a database connection."""
    return psycopg2.connect(DATABASE_URL)


def audit_event_exists(release_id: str, action: str = "apply") -> bool:
    """Check if an audit event already exists for this release_id and action."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM prod.audit_event WHERE release_id = %s AND action = %s LIMIT 1",
                (release_id, action),
            )
            return cur.fetchone() is not None


def insert_audit_event(
    audit_id: str,
    actor: str,
    action: str,
    target: str,
    release_id: str,
    result: str,
    details: dict,
) -> str:
    """Insert a row into prod.audit_event (idempotent).
    
    Uses atomic check-and-insert: only inserts if no existing row
    with same (release_id, action) exists. Returns the audit_id if
    inserted, or None if skipped due to existing row.
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            # Atomic idempotent insert: only insert if no existing row
            # with same release_id + action combination exists
            cur.execute(
                """
                INSERT INTO prod.audit_event 
                (id, actor, action, target, release_id, result, details)
                SELECT %s, %s, %s, %s, %s, %s, %s
                WHERE NOT EXISTS (
                    SELECT 1 FROM prod.audit_event
                    WHERE release_id = %s AND action = %s
                )
                RETURNING id
                """,
                (
                    audit_id,
                    actor,
                    action,
                    target,
                    release_id,
                    result,
                    json.dumps(details),
                    release_id,  # for WHERE NOT EXISTS
                    action,      # for WHERE NOT EXISTS
                ),
            )
            conn.commit()
            row = cur.fetchone()
            return row[0] if row else None

