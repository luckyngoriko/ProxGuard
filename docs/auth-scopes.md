# ProxGuard Authorization Scopes

> T-437/T-438: Auth Scopes Vocabulary & Enforcement

This document defines the authorization scopes used by ProxGuard.

## Overview

Scopes define what actions a token holder can perform. Each scope grants a specific set of permissions.

## Scope Format

Scopes follow the pattern: `action:resource`

- **action**: The operation being performed (`read`, `write`, `admin`)
- **resource**: The type of resource being accessed

## Available Scopes (v1)

| Scope | Description |
|-------|-------------|
| `read:services` | View services and their status |
| `read:releases` | View releases, runs, and deployment history |
| `read:audit` | View audit logs and activity history |
| `write:runs` | Create simulation runs (POST /runs) |
| `write:releases` | Create and submit releases |
| `admin:workspaces` | Manage workspace settings *(reserved for future)* |

## Endpoint → Scope Mapping (T-438)

| Endpoint | Method | Required Scope(s) | Notes |
|----------|--------|-------------------|-------|
| `/api/v1/health` | GET | *none* | Public health check |
| `/api/v1/whoami` | GET | *valid token* | Any authenticated token |
| `/api/v1/services` | GET | `read:services` | Dashboard service list |
| `/api/v1/releases` | GET | `read:releases` | List releases |
| `/api/v1/releases` | POST | `write:releases` | Create release from run |
| `/api/v1/releases/{id}` | GET | `read:releases` | Get release details |
| `/api/v1/releases/{id}/submit` | POST | `write:releases` | Submit to production inbox |
| `/api/v1/runs` | POST | `write:runs` | Create simulation run |
| `/api/v1/runs/{id}` | GET | `read:releases` | Get run status |
| `/api/v1/runs/{id}/diff` | GET | `read:releases` | Get run diff |
| `/api/v1/runs/{id}/evidence` | GET | `read:releases` | Get evidence pack |
| `/api/v1/audit` | GET | `read:audit` | Get audit timeline |
| `/api/v1/cli/execute` | POST | *varies* | Command-dependent (see below) |
| `/api/v1/cli/history` | GET | *valid token* | List CLI history |

### CLI Command Scopes

The `/cli/execute` endpoint enforces scopes based on command prefix:

| Command Prefix | Required Scope |
|----------------|----------------|
| `sim ...` | `write:runs` |
| `release ...` | `write:releases` |
| `health` | *none* (public) |

Commands not matching the allowlist are rejected regardless of scope.

## Error Response Format (T-438)

When scope requirements are not met, the API returns:

```json
{
  "error": {
    "code": "insufficient_scope",
    "message_key": "errors.insufficient_scope",
    "required": ["write:releases"],
    "present": ["read:services", "read:releases"],
    "missing": ["write:releases"],
    "hint": "Use a token with required scopes or switch profile."
  }
}
```

| Field | Description |
|-------|-------------|
| `code` | Machine-readable error code |
| `message_key` | i18n key for frontend translation |
| `required` | Scopes required for this operation |
| `present` | Scopes the current token has |
| `missing` | Scopes that are missing |
| `hint` | Human-readable suggestion |

## Standard Token Profiles

### Full Access Token

All scopes:
```json
[
  "read:services",
  "read:releases",
  "read:audit",
  "write:runs",
  "write:releases"
]
```

### Read-Only Token

Limited scopes for monitoring:
```json
[
  "read:services",
  "read:releases",
  "read:audit"
]
```

### Deploy-Only Token

For CI/CD pipelines:
```json
[
  "read:releases",
  "write:runs",
  "write:releases"
]
```

## Token Fingerprinting

For security and troubleshooting, tokens are identified by a non-reversible fingerprint:

```
sha256:<first8_chars_of_hash>:<last4_chars_of_token>
```

Example: `sha256:ab12cd34:x7z9`

This allows identification without exposing the actual token value.

## Security Notes

1. **Tokens are never logged** - Only fingerprints appear in logs/errors
2. **Tokens are never displayed in full** - UI shows masked versions
3. **Scope enforcement is server-side** - Frontend permission checks are for UX only

## Future Extensions

The following scopes are reserved for future use:

- `admin:workspaces` - Workspace management
- `admin:tokens` - Token CRUD operations
- `write:policies` - Policy configuration
- `billing:read` / `billing:write` - Billing and usage

---

*Last updated: 2026-01-27 (T-438)*
