# Mobile UX Map (Simplified)

Mobile focus: Reassurance, Status Checking, and Panic Buttons. Creation is secondary.

---

## 1. Dashboard (Mobile)
**Goal**: Quick confidence check ("Is my site up?").

- **Changes**:
    - ** collapsed**: No side navigation bar. Hamburger menu only.
    - **Hidden**: "New Deployment" is a small `+` FAB (Floating Action Button), not a primary banner.
- **Content**:
    - List of services.
    - **Primary Stat**: BIG Status Dot (Green).
    - **Hidden**: CPU/RAM usage graphs (too noisy).
- **Actions**: Tap a card to see details.

---

## 2. Service Detail (Mobile)
**Goal**: Check health and rudimentary control.

- **Read-Only**:
    - Logs (Terminal) are **totally hidden**. Button "View Logs" sends an email link or says "View on Desktop".
    - Settings (Env Vars) are **Read-Only**. "Edit on Desktop to prevent accidental typos."
- **Actions Remaining**:
    - [Restart] (Requires confirm modal).
    - [Visit Site].
- **Hidden by Default**:
    - DNS settings.
    - Advanced Configuration.

---

## 3. Panic Mode (Error State)
**Goal**: Something is wrong, user on phone is stressed.

- **Display**: Red Card at top.
- **Copy**: "Your site `example.com` isn't responding."
- **Primary Action**: [Try to Auto-Fix] (Restart service).
- **Secondary Action**: [Contact Support].

---

## 4. Notifications
**Goal**: Passive reassurance.

- **Push Notification**: "Deployment Successful: `blog.example.com` is live." (Positive reinforcement).
- **Push Notification**: "Alert: High traffic on `store.example.com`."
