# ProxGuard RBAC Model

> Role-Based Access Control for Teams

---

## Roles

| Role | Description |
|------|-------------|
| **Owner** | Full access. Can delete workspace, transfer ownership. |
| **Admin** | Manage team, modify settings, cannot delete workspace. |
| **Operator** | Deploy and manage services, view audit. |
| **Viewer** | Read-only access to services and audit. |
| **Billing** | View billing, manage payment methods. No service access. |

---

## Scopes by Role

| Scope | Owner | Admin | Operator | Viewer | Billing |
|-------|-------|-------|----------|--------|---------|
| `read:services` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `read:releases` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `read:audit` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `write:runs` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `write:releases` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `manage:team` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `manage:settings` | ✅ | ✅ | ❌ | ❌ | ❌ |
| `manage:billing` | ✅ | ❌ | ❌ | ❌ | ✅ |
| `delete:workspace` | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## Team Invites Flow

```
1. Admin/Owner → Create Invite (email + role)
2. System → Generate invite token + send email
3. Invitee → Click link → Accept invite
4. System → Create membership in workspace
5. Token → Scopes reflect assigned role
```

---

## API Endpoints

| Endpoint | Method | Scope Required |
|----------|--------|----------------|
| `/team` | GET | `read:services` |
| `/team/invites` | GET | `manage:team` |
| `/team/invites` | POST | `manage:team` |
| `/team/invites/{id}/accept` | POST | (token auth) |
| `/team/invites/{id}` | DELETE | `manage:team` |
| `/team/members/{id}` | PATCH | `manage:team` |
| `/team/members/{id}` | DELETE | `manage:team` |

---

## Token Format

```json
{
  "sub": "user_abc123",
  "workspace_id": "ws_xyz789",
  "role": "operator",
  "scopes": ["read:services", "read:releases", "read:audit", "write:runs", "write:releases"],
  "exp": 1735689600
}
```

---

## UI Screens

1. **Team Screen** — List members, show roles, invite button
2. **Invites Screen** — Pending invites, revoke option
3. **Role Change** — Dropdown to change member role (Admin+ only)

---

## Implementation Notes

Scope derivation occurs in:
- Backend: Token generation assigns scopes based on role
- Frontend: `deriveCapabilities()` in `lib/authz/capabilities.ts`
