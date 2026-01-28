# UI Screens Map (Web)

Derived from the Customer Journey. This map defines the exact screens, copy, and states.

---

## 1. Screen: Home (Dashboard)
**Purpose**: High-level overview of everything running. The "Control Room".
**Primary Action**: "New Deployment"

### States
- **Empty**:
    - **Copy**: "You haven't launched anything yet. The internet is waiting."
    - **CTA**: [Launch Your First Project]
- **Loading**: (Not applicable, dashboard loads user state).
- **Success (Active)**:
    - **Display**: List of Active Services (Cards).
    - **Card Data**: Name, URL, Green/Red Status Dot, "Manage" Button.

---

## 2. Screen: Deployment Wizard - Step 1 (Source)
**Purpose**: Identify what the user is launching.
**Primary Action**: Select Type.

### Copy
- **Headline**: "What are we building?"
- **Options**:
    - "Static Website" (Icon: Code) - "For portfolios, landing pages, and HTML."
    - "Blog / CMS" (Icon: Pencil) - "WordPress, Ghost, or a content site."
    - "Custom App" (Icon: Box) - "Docker containers for advanced users."
- **Sidebar**: "Don't worry, you can change this later."

---

## 3. Screen: Deployment Wizard - Step 2 (Upload/Config)
**Purpose**: Get the actual content or configuration.

### States
- **Variation A: Static Site**:
    - **Headline**: "Upload your content."
    - **Dropzone**: "Drag your folder here (containing index.html)."
    - **Alternative**: "Or connect a GitHub repository."
- **Variation B: Blog**:
    - **Headline**: "Name your blog."
    - **Input**: "Site Title"
    - **Input**: "Admin Username"
    - **Input**: "Admin Password"

---

## 4. Screen: Deployment Wizard - Step 3 (Domain)
**Purpose**: Connect the content to a URL.

### Copy
- **Headline**: "Where should this live?"
- **Input**: `[ subdomain ] .proxguard.site` (Default free domain).
- **Toggle**: "Use my own domain" -> Input `example.com`.
- **Note**: "We will configure SSL (HTTPS) automatically."

---

## 5. Screen: Launch Status (The "Spinner")
**Purpose**: Manage anxiety during the technical "black box" phase.

### States
- **Loading**:
    - **Headline**: "Preparing your launch..."
    - **Checklist (animating)**:
        - [x] Verifying requirements...
        - [x] Security scan...
        - [~] Allocating resources...
        - [ ] Configuring DNS...
- **Error**:
    - **Headline**: "Something went wrong."
    - **Copy**: "We couldn't read your index.html file. Is it inside a subfolder?"
    - **Action**: [Try uploading again]
- **Success**:
    - **Headline**: "You are live! 🚀"
    - **Big Link**: `https://my-project.com`
    - **Action**: [Go to Dashboard]

---

## 6. Screen: Service Detail
**Purpose**: Management of a single running service.

### Sections
- **Header**:
    - Name + Live Status Indicator.
    - [Open Website] button.
- **Metrics**:
    - "Uptime: 100%"
    - "Resources: Lightweight"
- **Controls**:
    - [Restart]
    - [View Logs] (Hidden/Collapsed)
    - [Settings]
- **Danger Zone**:
    - [Delete Service]
