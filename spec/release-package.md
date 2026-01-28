# ProxGuard Release Package (v1)

Goal:
- Simulation produces a deterministic package.
- Production downloads/picks up package, verifies signature, applies.

## Packaging
- Archive: tar.zst (or tar.gz in v1 MVP)
- Contains:
  - nginx config (generated)
  - waf rules (if applicable)
  - manifest.json (required)
  - signatures/ (optional v1, required v2)

## Layout
release/
  manifest.json
  nginx/
    nginx.conf
    conf.d/
      *.conf
  waf/
    rules/
    exclusions/
  meta/
    build-info.json
  signatures/
    manifest.sig (v2)

## manifest.json (v1 minimum)
- release_id (string)
- run_id (string)
- created_at (string)
- inputs_hash (sha256 string)
- outputs_hash (sha256 string)
- toolchain (object: versions)
- files (array: path, sha256, size)
- policy (object: policy_version, checks)

Production MUST:
- validate manifest schema
- verify file hashes
- (v2) verify manifest signature
- apply atomically with rollback capability
