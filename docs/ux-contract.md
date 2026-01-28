# UX Contract v1 (Freeze)

**Status**: LOCKED
**Version**: 1.0.0
**Purpose**: Defines the strict scope of the frontend implementation. If it's not here, it's not in v1.

---

## 1. Global Constraints
- **Regression Guard**: All "Advanced" features (Docker, Env Vars, Ports) must be hidden behind a `Show Advanced` toggle or a secondary settings tab.
- **Language**: No technical jargon in default views (e.g., use "Healthy" not "Running", "Stop" not "Kill").
- **Responsiveness**: All screens must be fully functional on Mobile (375px width).

---

## 2. Screen Specifications

### 2.1 Dashboard (Home)
- **Intent**: High-level status checklist. "Is everything okay?"
- **Required Data**:
    - List of Services (ID, Name, URL, Status Enum).
    - Status Enum Map: `RUNNING` -> Green, `STOPPED` -> Grey, `FAILED/CRASHED` -> Red.
- **States**:
    - `Empty`: Show "Launch First Project" CTA.
    - `Active`: Show List.
    - `Degraded`: Show Yellow Banner "System Issues".

### 2.2 Deployment Wizard
- **Intent**: One-path creation flow.
- **Steps**:
    1.  **Source**: Choice (Static, Blog, Custom). *Custom is hidden/small.*
    2.  **Config**: 
        - Static: Drag & Drop (File API).
        - Blog: Input (Title, Admin User/Pass).
    3.  **Review**: confirm.
- **Forbidden**: Do not ask for Port Mapping, Volume Mounts, or CPU Shares in the default wizard.

### 2.3 Launch Status
- **Intent**: Mask the async deployment time.
- **Required Data**:
    - `deployment_id`
    - `step_status` (Building, Starting, checks...).
- **Behavior**: Auto-poll every 2s until success or failure.
- **Success State**: Show "Visit Site" button immediately.

### 2.4 Service Detail
- **Intent**: Operational control.
- **Required Data**:
    - `service_stats` (Uptime, Memory Usage - simple "Low/Med/High").
    - `audit_log` (Last 5 events for Timeline).
- **Actions**:
    - `Restart`: Simple POST.
    - `Delete`: Requires confirmation modal with type-to-confirm.
- **Forbidden**: Do not show streaming console logs in the main view.

---

## 3. Mobile Contract
- **Read-Only Enforced**:
    - Env Var editing is DISABLED.
    - Logs are HIDDEN.
- **Panic Action**:
    - "Restart" button must be available at top level if status is Red.
