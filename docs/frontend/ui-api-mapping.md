# UI ↔ API Mapping (T-422)

Translates Backend Reality to Frontend Promise.

---

## 1. Status Mapping (The Semantic Bridge)

| Backend State (API) | Frontend UX Label | Color Token | Badge Component |
| :--- | :--- | :--- | :--- |
| `CONTAINER_RUNNING` | **Healthy** | `success` | `<Badge variant="success">Healthy</Badge>` |
| `CONTAINER_EXITED_0` | **Stopped** | `neutral` | `<Badge variant="neutral">Stopped</Badge>` |
| `CONTAINER_EXITED_NON_0` | **Crashed** | `error` | `<Badge variant="error">Crashed</Badge>` |
| `CONTAINER_RESTARTING` | **Restarting...** | `warning` | `<Badge variant="warning">Restarting...</Badge>` |
| `DEPLOY_PENDING` | **Building...** | `info` | `<Badge variant="info">Building...</Badge>` |
| `DEPLOY_FAILED` | **Deploy Failed** | `error` | `<Badge variant="error">Deploy Failed</Badge>` |

## 2. Event Log Translation

The backend emits technical audit logs (`prod.audit_event`). Frontend must map these to human sentences.

| Audit Action | Result | Result Detail | Human Timeline Text |
| :--- | :--- | :--- | :--- |
| `apply` | `ok` | `dns_changes_applied` | "DNS configuration updated." |
| `apply` | `ok` | `new_container` | "Service started successfully." |
| `apply` | `failed` | `image_pull_error` | "Could not download application image." |
| `health_check` | `failed` | `timeout` | "Health check timed out. Retrying..." |
| `user_action` | `restart` | - | "You requested a restart." |

## 3. API Actions

### 3.1 Restart Service
- **UX Action**: Click "Restart" -> Confirm.
- **API Call**: `POST /api/v1/services/{id}/restart`
- **Immediate Feedback**: Optimistically set local status to `Restarting...` (Yellow).

### 3.2 Update Environment (Magic Link)
- **UX Action**: "Update Settings" (Mobile: Disabled).
- **API Call**: `PATCH /api/v1/releases/{id}/config`
- **Payload**: `{ env: { ... } }`
- **Wait**: Poll for new deployment ID.

## 4. Error Codes (Toasts)
- `401 Unauthorized`: "Please log in again."
- `403 Forbidden`: "You don't have permission to change this."
- `404 Not Found`: "That service seems to be missing."
- `422 Validation Error`: "Please check the form. Some fields are invalid."
- `500 Server Error`: "Something went wrong on our end. We're looking into it."
