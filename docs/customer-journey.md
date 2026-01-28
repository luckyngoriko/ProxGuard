# Customer Journey: "Safe, Simple, Online"

**User Persona**: "The Maker" — Capable of building things, but scared of "Ops". Needs their work online immediately.

---

## Phase 1: "I have a domain."
**User State**: Purchased `my-project.com`. Wants to use it.
**Anxiety**: "DNS is confusing. What if I break it? What is an A-record?"

### The Experience
1.  **ProxGuard says**: "Let's connect your domain."
2.  **User Input**: Types `my-project.com`.
3.  **System Check**: "We found your domain. To verify you own it, please add this one text line to your current registrar."
4.  **Action**: User adds the verification line.
5.  **Reassurance**: "Success! We verified ownership. Now, we will manage the technical settings for you. Please point your nameservers to `ns1.proxguard.io` and `ns2.proxguard.io`."
6.  **Win State**: "Your domain is connected and secure. Traffic is green."

---

## Phase 2: "I want a website."
**User State**: Has a static HTML portfolio on their laptop.
**Anxiety**: "How do I upload it? FTP? Do I need a server? Nginx config?"

### The Experience
1.  **ProxGuard says**: "What are we launching today?"
    - [ ] A Static Website (HTML/CSS)
    - [ ] A Blog (Ghost/WordPress)
    - [ ] An App (Docker)
2.  **User Selection**: "Static Website".
3.  **User Input**: "Drag and drop your project folder here."
4.  **System Response**: "Analyzing... Found index.html. Looks good."
5.  **Decision**: "Deploy to `my-project.com`?"
6.  **Action**: User clicks "Go Live".

---

## Phase 3: "I want it visible and working."
**User State**: Clicked deploy. Waiting.
**Anxiety**: "Is it broken? Is it hanging? Why is the screen black?"

### The Experience
1.  **Visual Status**: "Packaging your site..." (Progress bar fills smoothly).
2.  **Visual Status**: "Testing functionality..." (Checkmarks appear: Security Check ✓, Performance Check ✓).
3.  **Visual Status**: "Going Live..."
4.  **Big Win**: **"You are Online!"**
5.  **Proof**: A live screenshot of their site is displayed. A clickable link `https://my-project.com` is front and center.

---

## Phase 4: "I want to know it's safe."
**User State**: Site is up.
**Anxiety**: "Did I leave a port open? Is SSL working? Will I get hacked?"

### The Experience
1.  **Dashboard Badge**: A prominent Green Shield icon says "Secured".
2.  **Details (on hover)**: "HTTPS valid. Firewall active. No open ports."
3.  **No Configuration**: The user did not have to set up Let's Encrypt or configure a firewall. It just happened.

---

## Phase 5: "I want to see status, not logs."
**User State**: Checking in a week later.
**Anxiety**: "Do I need to read terminal logs? What does `Exit Code 127` mean?"

### The Experience
1.  **Dashboard View**: No scrolling text logs.
2.  **Status Card**:
    - **Health**: "Healthy (100% Uptime)"
    - **Activity**: "Last updated 3 days ago"
    - **Traffic**: "150 visitors today"
3.  **Problem Case**: If something *does* break.
    - **Message**: "Your text on the 'About' page has a formatting error." (Human translation of the error).
    - **Action**: "Revert to previous version" button.
