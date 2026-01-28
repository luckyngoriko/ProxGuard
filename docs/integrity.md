# ProxGuard Package Integrity (T-407)

> Version: 1.0 | Milestone 1 | 2026-01-25

This document describes the integrity verification mechanism for release packages.

---

## Overview

Production verifies package integrity before applying any release. Tampered packages are rejected and logged.

---

## Package Structure

```json
{
  "release_id": "rel_xxx",
  "run_id": "run_xxx",
  "manifest": {
    "release_id": "rel_xxx",
    "run_id": "run_xxx",
    "change_ref": "examples/change.yaml",
    "verdict": "passed",
    "inputs_hash": "sha256:...",
    "outputs_hash": "sha256:...",
    "tools": {},
    "summary": {},
    "ts": "2026-01-25T12:00:00Z"
  },
  "manifest_hash": "sha256:abc123...",
  "package_hash": "sha256:def456...",
  "created_at": "2026-01-25T12:00:00Z",
  "meta": {}
}
```

---

## Hash Computation

### manifest_hash

```python
manifest_hash = sha256(canonical_json(manifest))
```

Canonical JSON: `json.dumps(obj, sort_keys=True, separators=(',',':'), ensure_ascii=False).encode('utf-8')`

### package_hash

```python
package_without_hash = {k: v for k, v in package.items() if k != "package_hash"}
package_hash = sha256(canonical_json(package_without_hash))
```

---

## Verification Checks

| Check | Condition | Reject Reason |
|-------|-----------|---------------|
| Schema | All required fields present | `schema_invalid:missing_<field>` |
| release_id | filename == package.release_id | `release_id_mismatch` |
| manifest_hash | computed == package.manifest_hash | `manifest_hash_mismatch` |
| package_hash | computed == package.package_hash | `package_hash_mismatch` |

---

## Reject Handling

On integrity failure:

1. **Log**: `production.reject` with reason
2. **Audit**: Insert `prod.audit_event` with `result='reject'`
3. **Move**: File moved to `/inbox/_rejected/`

---

## Query Examples

```sql
-- Find rejected packages
SELECT release_id, details->>'reason' as reason, ts
FROM prod.audit_event 
WHERE result = 'reject'
ORDER BY ts DESC;

-- Find all integrity events for a release
SELECT action, result, details->>'reason'
FROM prod.audit_event
WHERE release_id = 'rel_xxx';
```
