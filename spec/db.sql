-- ProxGuard v1 DB (PostgreSQL)
-- Schemas: prod, sim
-- Principle: prod and sim have separate writers with least privilege.
BEGIN;
-- Schemas
CREATE SCHEMA IF NOT EXISTS prod;
CREATE SCHEMA IF NOT EXISTS sim;
-- Roles/users (names are examples)
-- In real deployments, create users with strong passwords or use secrets manager.
-- PROD writer: can write only prod.*
DO $$ BEGIN IF NOT EXISTS (
    SELECT 1
    FROM pg_roles
    WHERE rolname = 'proxguard_prod'
) THEN CREATE ROLE proxguard_prod LOGIN;
END IF;
END $$;
-- SIM writer: can write only sim.*
DO $$ BEGIN IF NOT EXISTS (
    SELECT 1
    FROM pg_roles
    WHERE rolname = 'proxguard_sim'
) THEN CREATE ROLE proxguard_sim LOGIN;
END IF;
END $$;
-- Read-only (optional)
DO $$ BEGIN IF NOT EXISTS (
    SELECT 1
    FROM pg_roles
    WHERE rolname = 'proxguard_ro'
) THEN CREATE ROLE proxguard_ro LOGIN;
END IF;
END $$;
-- Privileges
REVOKE ALL ON SCHEMA prod
FROM PUBLIC;
REVOKE ALL ON SCHEMA sim
FROM PUBLIC;
GRANT USAGE ON SCHEMA prod TO proxguard_prod,
    proxguard_ro,
    proxguard_sim;
GRANT USAGE ON SCHEMA sim TO proxguard_sim,
    proxguard_ro;
-- T-428 Fix: Ensure proxguard_sim has full read access to prod for audit/read models
GRANT USAGE ON SCHEMA prod TO proxguard_sim;
GRANT SELECT ON ALL TABLES IN SCHEMA prod TO proxguard_sim;
ALTER DEFAULT PRIVILEGES IN SCHEMA prod
GRANT SELECT ON TABLES TO proxguard_sim;
-- Tables
-- Production audit: immutable event log
CREATE TABLE IF NOT EXISTS prod.audit_event (
    id TEXT PRIMARY KEY,
    ts TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    -- apply, rollback, cert_renew, etc.
    target TEXT NOT NULL,
    -- node/site/domain
    release_id TEXT,
    result TEXT NOT NULL,
    -- ok/fail
    details JSONB NOT NULL DEFAULT '{}'::jsonb
);
-- Simulation evidence: one row per run
CREATE TABLE IF NOT EXISTS sim.evidence_pack (
    id TEXT PRIMARY KEY,
    -- run_id or evidence_id
    ts TIMESTAMPTZ NOT NULL DEFAULT now(),
    change_ref TEXT NOT NULL,
    baseline_release_id TEXT,
    release_id TEXT,
    verdict TEXT NOT NULL,
    -- passed/failed
    risk_score INTEGER NOT NULL DEFAULT 0,
    inputs_hash TEXT NOT NULL,
    outputs_hash TEXT NOT NULL,
    tools JSONB NOT NULL DEFAULT '{}'::jsonb,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb
);
-- Orchestrator CLI history (stored in sim schema)
CREATE TABLE IF NOT EXISTS sim.cli_history (
    id TEXT PRIMARY KEY,
    ts TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor TEXT NOT NULL,
    command TEXT NOT NULL,
    exit_code INTEGER NOT NULL,
    stdout TEXT NOT NULL DEFAULT '',
    warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
    audit_id TEXT NOT NULL
);
-- Releases registry (sim schema; production may also mirror if desired)
CREATE TABLE IF NOT EXISTS sim.release (
    release_id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    status TEXT NOT NULL,
    -- created/submitted/applied/rejected
    manifest_hash TEXT NOT NULL,
    package_ref TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    meta JSONB NOT NULL DEFAULT '{}'::jsonb
);
-- Minimal indexing
CREATE INDEX IF NOT EXISTS idx_prod_audit_ts ON prod.audit_event (ts DESC);
CREATE INDEX IF NOT EXISTS idx_sim_evidence_ts ON sim.evidence_pack (ts DESC);
CREATE INDEX IF NOT EXISTS idx_sim_release_created_at ON sim.release (created_at DESC);
-- Grants on tables
GRANT SELECT,
    INSERT ON prod.audit_event TO proxguard_prod;
GRANT SELECT ON prod.audit_event TO proxguard_ro;
GRANT SELECT ON prod.audit_event TO proxguard_sim;
GRANT SELECT,
    INSERT,
    UPDATE ON sim.evidence_pack TO proxguard_sim;
GRANT SELECT,
    INSERT,
    UPDATE ON sim.cli_history TO proxguard_sim;
GRANT SELECT,
    INSERT,
    UPDATE ON sim.release TO proxguard_sim;
GRANT SELECT ON sim.evidence_pack TO proxguard_ro;
GRANT SELECT ON sim.cli_history TO proxguard_ro;
GRANT SELECT ON sim.release TO proxguard_ro;
COMMIT;