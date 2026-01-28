"""ProxGuard Production - Inbox watcher and deployment runner.

This service:
- Polls /inbox for release packages
- Verifies package integrity (T-407) before apply
- Writes to prod.audit_event on successful apply or reject
- NEVER calls orchestrator or simulation

Integrity Verification (T-407):
- Schema validation: required fields must exist
- release_id match: package.release_id == filename
- manifest_hash: sha256(canonical(manifest)) must match package.manifest_hash
- package_hash: sha256(canonical(package_without_hash)) must match package.package_hash

Crash-Safety Guarantees:
- Idempotent: one release_id → one apply (atomic INSERT WHERE NOT EXISTS)
- Restart-safe: replay of inbox does not create duplicates
- Observable: all failures logged with reason

Inbox Lifecycle Policy:
- After apply: move to /inbox/_processed/ or delete (INBOX_CLEANUP_MODE)
- After reject: move to /inbox/_rejected/
- Retention: files in _processed/ older than INBOX_RETENTION_DAYS are deleted

Failure Injection (for testing):
- PROD_FAIL_AFTER_READ=1  → crash after reading file, before DB write
- PROD_FAIL_AFTER_DB=1    → crash after DB write, before logging success
"""
import os
import sys
import json
import hashlib
import uuid
import time
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Tuple, Dict, Any, Optional

from db import audit_event_exists, insert_audit_event
from log import log_event
from policy import evaluate_policy

INBOX_PATH = Path(os.getenv("INBOX_PATH", "/inbox"))
POLL_INTERVAL = int(os.getenv("POLL_INTERVAL", "2"))

# ------------------------------------------------------------------
# INBOX CLEANUP POLICY
# ------------------------------------------------------------------
INBOX_CLEANUP_MODE = os.getenv("INBOX_CLEANUP_MODE", "move")  # move | delete
INBOX_RETENTION_DAYS = int(os.getenv("INBOX_RETENTION_DAYS", "14"))
PROCESSED_PATH = INBOX_PATH / "_processed"
REJECTED_PATH = INBOX_PATH / "_rejected"

# ------------------------------------------------------------------
# FAILURE INJECTION SWITCHES (for crash-safety testing)
# ------------------------------------------------------------------
FAIL_AFTER_READ = os.getenv("PROD_FAIL_AFTER_READ", "") == "1"
FAIL_AFTER_DB = os.getenv("PROD_FAIL_AFTER_DB", "") == "1"

# ------------------------------------------------------------------
# REQUIRED PACKAGE SCHEMA FIELDS
# ------------------------------------------------------------------
REQUIRED_FIELDS = ["release_id", "run_id", "manifest", "manifest_hash", "package_hash"]


def generate_audit_id() -> str:
    """Generate a unique audit ID."""
    return f"aud_{uuid.uuid4().hex[:12]}"


def sha256_file(filepath: Path) -> str:
    """Compute SHA256 of file contents."""
    with open(filepath, "rb") as f:
        return "sha256:" + hashlib.sha256(f.read()).hexdigest()


def _canonical_json_bytes(obj: Any) -> bytes:
    """Canonical JSON serialization for hash computation.
    
    Uses: sort_keys=True, separators=(',',':'), ensure_ascii=False, UTF-8 encoding.
    MUST match orchestrator's _canonical_json_bytes exactly.
    """
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def _sha256_prefixed(data: bytes) -> str:
    """Compute SHA256 with 'sha256:' prefix."""
    return "sha256:" + hashlib.sha256(data).hexdigest()


def inject_failure(point: str, release_id: str) -> None:
    """Inject failure at specified point if enabled."""
    if point == "after_read" and FAIL_AFTER_READ:
        log_event("error", "production.inject.crash", release_id=release_id, 
                  result="failed", reason="PROD_FAIL_AFTER_READ")
        os._exit(1)
    elif point == "after_db" and FAIL_AFTER_DB:
        log_event("error", "production.inject.crash", release_id=release_id,
                  result="failed", reason="PROD_FAIL_AFTER_DB")
        os._exit(1)


def verify_package(package: Dict[str, Any], expected_release_id: str) -> Tuple[bool, str, Dict[str, str]]:
    """Verify package integrity before applying.
    
    Returns:
        (ok, reason, computed_hashes)
        - ok: True if all checks pass
        - reason: error reason if failed (e.g., schema_invalid, manifest_hash_mismatch)
        - computed_hashes: dict of computed hashes for logging
    
    Checks:
    1. Schema: all required fields present
    2. release_id: package.release_id == expected_release_id (from filename)
    3. manifest_hash: sha256(canonical(manifest)) == package.manifest_hash
    4. package_hash: sha256(canonical(package_without_hash)) == package.package_hash
    """
    computed = {}
    
    # ------------------------------------------------------------------
    # CHECK 1: Schema validation - required fields exist
    # ------------------------------------------------------------------
    for field in REQUIRED_FIELDS:
        if field not in package:
            return False, f"schema_invalid:missing_{field}", computed
    
    manifest = package.get("manifest")
    if not isinstance(manifest, dict):
        return False, "schema_invalid:manifest_not_object", computed
    
    # ------------------------------------------------------------------
    # CHECK 2: release_id match (filename == package.release_id)
    # ------------------------------------------------------------------
    if package["release_id"] != expected_release_id:
        return False, f"release_id_mismatch:file={expected_release_id},package={package['release_id']}", computed
    
    # ------------------------------------------------------------------
    # CHECK 3: manifest_hash verification
    # Recompute sha256 of canonical JSON of manifest, compare to stored hash
    # ------------------------------------------------------------------
    computed_manifest_hash = _sha256_prefixed(_canonical_json_bytes(manifest))
    computed["manifest_hash"] = computed_manifest_hash
    
    if package["manifest_hash"] != computed_manifest_hash:
        return False, f"manifest_hash_mismatch:expected={package['manifest_hash'][:32]}...,computed={computed_manifest_hash[:32]}...", computed
    
    # ------------------------------------------------------------------
    # CHECK 4: package_hash verification
    # Recompute sha256 of canonical JSON of package (without package_hash field)
    # ------------------------------------------------------------------
    package_for_hash = {k: v for k, v in package.items() if k != "package_hash"}
    computed_package_hash = _sha256_prefixed(_canonical_json_bytes(package_for_hash))
    computed["package_hash"] = computed_package_hash
    
    if package["package_hash"] != computed_package_hash:
        return False, f"package_hash_mismatch:expected={package['package_hash'][:32]}...,computed={computed_package_hash[:32]}...", computed
    
    return True, "ok", computed


def handle_processed_file(filepath: Path, release_id: str, decision: str) -> None:
    """Handle file after processing based on cleanup policy."""
    try:
        if INBOX_CLEANUP_MODE == "delete":
            filepath.unlink()
            log_event("info", "production.cleanup", release_id=release_id,
                      result="ok", reason=f"deleted:{decision}")
        else:
            PROCESSED_PATH.mkdir(parents=True, exist_ok=True)
            dest = PROCESSED_PATH / filepath.name
            shutil.move(str(filepath), str(dest))
            log_event("info", "production.cleanup", release_id=release_id,
                      result="ok", reason=f"moved_to_processed:{decision}")
    except Exception as e:
        log_event("warn", "production.cleanup", release_id=release_id,
                  result="failed", reason=str(e))


def handle_rejected_file(filepath: Path, release_id: str, reason: str) -> None:
    """Move rejected file to _rejected/ folder."""
    try:
        REJECTED_PATH.mkdir(parents=True, exist_ok=True)
        dest = REJECTED_PATH / filepath.name
        shutil.move(str(filepath), str(dest))
        log_event("info", "production.cleanup", release_id=release_id,
                  result="ok", reason=f"moved_to_rejected:{reason}")
    except Exception as e:
        log_event("warn", "production.cleanup", release_id=release_id,
                  result="failed", reason=str(e))


def cleanup_old_processed_files() -> None:
    """Delete files from _processed/ older than INBOX_RETENTION_DAYS."""
    if not PROCESSED_PATH.exists():
        return
    
    now = datetime.now(timezone.utc).timestamp()
    retention_seconds = INBOX_RETENTION_DAYS * 86400
    
    for filepath in PROCESSED_PATH.glob("*.json"):
        try:
            file_age = now - filepath.stat().st_mtime
            if file_age > retention_seconds:
                release_id = filepath.stem
                filepath.unlink()
                log_event("info", "production.retention", release_id=release_id,
                          result="ok", reason=f"cleanup_deleted:age_days={int(file_age/86400)}")
        except Exception as e:
            log_event("warn", "production.retention", result="failed", reason=str(e))


def process_package(filepath: Path) -> bool:
    """Process a release package from inbox.
    
    Returns True if processed successfully (or already processed/rejected).
    """
    # Extract expected release_id from filename
    expected_release_id = filepath.stem
    
    try:
        with open(filepath, "r") as f:
            package = json.load(f)
    except Exception as e:
        log_event("error", "production.apply.error", result="failed", reason=f"parse_error: {e}")
        return False
    
    release_id = package.get("release_id", expected_release_id)
    
    # ------------------------------------------------------------------
    # DETERMINISM GUARD: inbox filename must match release_id pattern
    # ------------------------------------------------------------------
    expected_filename = f"{release_id}.json"
    if filepath.name != expected_filename:
        log_event("warn", "production.detect", release_id=release_id, result="failed",
                  reason=f"filename_mismatch: expected {expected_filename}, got {filepath.name}")
        return False
    
    log_event("info", "production.detect", release_id=release_id, result="ok")
    
    # Failure injection point
    inject_failure("after_read", release_id)
    
    # ------------------------------------------------------------------
    # INTEGRITY VERIFICATION (T-407)
    # ------------------------------------------------------------------
    ok, reason, computed_hashes = verify_package(package, expected_release_id)
    
    if not ok:
        log_event("error", "production.reject", release_id=release_id, 
                  result="reject", reason=reason)
        
        # Insert audit_event with result=reject
        audit_id = generate_audit_id()
        insert_audit_event(
            audit_id=audit_id,
            actor="system",
            action="apply",
            target="release",
            release_id=release_id,
            result="reject",
            details={
                "reason": reason,
                "computed_hashes": computed_hashes,
                "filename": filepath.name,
            },
        )
        
        # Move to _rejected/
        handle_rejected_file(filepath, release_id, reason)
        return True  # Processed (as rejected)
    
    # ------------------------------------------------------------------
    # POLICY EVALUATION (T-408)
    # Extract deploy manifest from package summary.policy or manifest field
    # ------------------------------------------------------------------
    deploy_manifest = package.get("manifest", {}).get("summary", {}).get("policy", {}).get("deploy_manifest")
    if not deploy_manifest:
        # Fallback: try to extract from summary.policy or use defaults
        summary = package.get("manifest", {}).get("summary", {})
        deploy_manifest = summary.get("deploy_manifest", {
            "image": "unknown",
            "ports": [],
            "volumes": [],
            "env": {},
            "privileged": False,
            "network_mode": "bridge",
            "healthcheck": None,
        })
    
    policy_result = evaluate_policy(deploy_manifest)
    policy_decision = policy_result["decision"]
    policy_reasons = policy_result["reasons"]
    
    # Block if policy decision is block
    if policy_decision == "block":
        reason_codes = [r["code"] for r in policy_reasons if r["severity"] == "block"]
        reason_str = f"policy_block:{','.join(reason_codes)}"
        
        log_event("error", "production.policy.block", release_id=release_id,
                  result="reject", reason=reason_str)
        
        audit_id = generate_audit_id()
        insert_audit_event(
            audit_id=audit_id,
            actor="system",
            action="apply",
            target="release",
            release_id=release_id,
            result="reject",
            details={
                "reason": reason_str,
                "policy_decision": policy_decision,
                "policy_reasons": policy_reasons,
                "policy_version": policy_result["policy_version"],
                "filename": filepath.name,
            },
        )
        
        handle_rejected_file(filepath, release_id, reason_str)
        return True  # Processed (as rejected)
    
    # Warn if policy has warnings (log but proceed)
    policy_warn = policy_decision == "warn"
    if policy_warn:
        warn_codes = [r["code"] for r in policy_reasons if r["severity"] == "warn"]
        log_event("warn", "production.policy.warn", release_id=release_id,
                  result="warn", reason=f"policy_warn:{','.join(warn_codes)}")
    
    # ------------------------------------------------------------------
    # IDEMPOTENCY CHECK: one release → one apply
    # ------------------------------------------------------------------
    if audit_event_exists(release_id, "apply"):
        log_event("info", "production.apply.skip", release_id=release_id, result="already_applied")
        handle_processed_file(filepath, release_id, "already_applied")
        return True
    
    # ------------------------------------------------------------------
    # EVENT: release.apply.start
    # ------------------------------------------------------------------
    log_event("info", "production.apply.start", release_id=release_id)
    
    # ------------------------------------------------------------------
    # MANIFEST APPLICATION (DNS or K8s/Docker)
    # T-412: Handle DNS Zone Reconciliation
    # ------------------------------------------------------------------
    apply_details = {}
    kind = deploy_manifest.get("kind", "deployment")
    
    if kind == "dns_zone":
        try:
            import libs.proxguard_dns.models as dns_models
            from libs.proxguard_dns.providers.he_net import HeNetProviderStub
            from libs.proxguard_dns.simulate import simulate as simulate_dns
            
            # Parse and Validate
            zone_spec = deploy_manifest.get("spec", {})
            # Ensure domain is synced if passed in spec, or from metadata
            # For v1 assume spec is complete
            zone = dns_models.DNSZone(**zone_spec)
            
            # Provider instantiation (Stub)
            provider = HeNetProviderStub()
            
            # Re-calculate Plan (at apply time) to handle drift
            result = simulate_dns(zone, provider)
            
            if result.changes_detected:
                log_event("info", "production.dns.reconcile", release_id=release_id, 
                          reason=f"applying_{len(result.actions)}_changes")
                
                # Apply Actions
                # Note: provider.apply_changes signature is (zone_name, changes)
                # We pass the list of actions
                provider.apply_changes(zone.domain, result.actions)
                
                apply_details["dns_actions"] = len(result.actions)
                apply_details["dns_changes_applied"] = True
            else:
                log_event("info", "production.dns.reconcile", release_id=release_id, 
                          reason="no_changes_needed")
                apply_details["dns_changes_applied"] = False
                
        except Exception as e:
            # Log failure and return False to retry
            log_event("error", "production.apply.error", release_id=release_id, 
                      result="failed", reason=f"dns_apply_failed: {e}")
            return False
    
    elif kind == "Service":
        # ------------------------------------------------------------------
        # T-441B: Service Manifest via Runtime Adapters
        # ------------------------------------------------------------------
        try:
            from libs.proxguard_runtime import get_adapter_for_manifest
            
            # Get adapter based on runtime type (docker/kubernetes/nomad)
            adapter = get_adapter_for_manifest(deploy_manifest)
            
            # Pre-flight validation
            validation_errors = adapter.validate(deploy_manifest)
            if validation_errors:
                reason = f"runtime_validation_failed:{','.join(validation_errors)}"
                log_event("error", "production.runtime.validate", release_id=release_id,
                          result="reject", reason=reason)
                
                audit_id = generate_audit_id()
                insert_audit_event(
                    audit_id=audit_id,
                    actor="system",
                    action="apply",
                    target="release",
                    release_id=release_id,
                    result="reject",
                    details={
                        "reason": reason,
                        "validation_errors": validation_errors,
                        "runtime": adapter.runtime_type,
                    },
                )
                handle_rejected_file(filepath, release_id, reason)
                return True
            
            # Deploy via adapter
            log_event("info", "production.runtime.deploy", release_id=release_id,
                      reason=f"runtime={adapter.runtime_type}")
            
            result = adapter.deploy(deploy_manifest)
            
            if not result.success:
                reason = f"runtime_deploy_failed:{result.error}"
                log_event("error", "production.runtime.deploy", release_id=release_id,
                          result="failed", reason=reason)
                return False  # Retry
            
            apply_details["runtime"] = adapter.runtime_type
            apply_details["service_id"] = result.service_id
            apply_details["endpoints"] = result.endpoints
            apply_details["replicas_ready"] = result.replicas_ready
            
            log_event("info", "production.runtime.deploy", release_id=release_id,
                      result="ok", reason=f"service_id={result.service_id}")
            
        except Exception as e:
            log_event("error", "production.apply.error", release_id=release_id,
                      result="failed", reason=f"runtime_apply_failed: {e}")
            return False
    
    # ------------------------------------------------------------------
    # EVENT: release.applied
    # ------------------------------------------------------------------
    audit_id = generate_audit_id()
    file_hash = sha256_file(filepath)
    
    details = {
        "filename": filepath.name,
        "file_hash": file_hash,
        "run_id": package.get("run_id"),
        "manifest_hash": package.get("manifest_hash"),
        "package_hash": package.get("package_hash"),
        "apply_state": "completed",
        "policy_decision": policy_decision,
        "policy_warn": policy_warn,
        "policy_version": policy_result["policy_version"],
        **apply_details,
    }
    
    try:
        result_id = insert_audit_event(
            audit_id=audit_id,
            actor="system",
            action="apply",
            target="release",
            release_id=release_id,
            result="ok",
            details=details,
        )
        
        inject_failure("after_db", release_id)
        
        if result_id:
            log_event("info", "production.apply.ok", release_id=release_id, result="ok")
            handle_processed_file(filepath, release_id, "apply")
        else:
            log_event("info", "production.apply.skip", release_id=release_id, result="already_applied", reason="atomic_check")
            handle_processed_file(filepath, release_id, "already_applied")
        return True
    except Exception as e:
        log_event("error", "production.apply.error", release_id=release_id, result="failed", reason=str(e))
        return False


def poll_inbox():
    """Poll inbox directory for packages."""
    INBOX_PATH.mkdir(parents=True, exist_ok=True)
    
    log_event("info", "production.poll")
    
    for filepath in INBOX_PATH.glob("*.json"):
        if filepath.suffix == ".json" and not filepath.name.endswith(".tmp"):
            # Skip _processed and _rejected subdirectories
            if "_processed" in str(filepath) or "_rejected" in str(filepath):
                continue
            process_package(filepath)
    
    cleanup_old_processed_files()


def main():
    """Main loop - poll inbox every POLL_INTERVAL seconds."""
    log_event("info", "production.start", reason=f"polling {INBOX_PATH} every {POLL_INTERVAL}s")
    log_event("info", "production.config", 
              reason=f"CLEANUP_MODE={INBOX_CLEANUP_MODE}, RETENTION_DAYS={INBOX_RETENTION_DAYS}")
    
    if FAIL_AFTER_READ or FAIL_AFTER_DB:
        log_event("warn", "production.config", 
                  reason=f"FAIL_AFTER_READ={FAIL_AFTER_READ}, FAIL_AFTER_DB={FAIL_AFTER_DB}")
    
    while True:
        try:
            poll_inbox()
        except Exception as e:
            log_event("error", "production.poll", result="failed", reason=str(e))
        
        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    main()
