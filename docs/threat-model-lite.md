# Threat Model Lite (Practical Security)

We worry about the infrastructure so you don't have to. Here is what we handle, and what you handle.

---

## 1. What can go wrong?

### "Someone hacks my server."
- **ProxGuard Protection**: We run your apps in **Containers**. If an app is hacked, they are trapped in a small box. They cannot touch the host server or your other apps.
- **Strict Network**: We block all ports by default. Only ports you explicitly open (like 80 for web) are accessible.

### "I accidentally delete my database."
- **ProxGuard Protection**: We take **Snapshots** (future feature) and enforce **Permissions**.
- **The Limit**: If you log into standard Wordpress admin and click "Delete Post", we cannot stop you. That is valid app usage.

### "My site gets DDOSed (attacked with traffic)."
- **ProxGuard Protection**: We sit behind an **Edge Proxy**. We can absorb standard noise.
- **The Limit**: A massive, nation-state level attack might require a specialized provider (Cloudflare), which we integrate with.

---

## 2. What ProxGuard DOES strictly
1.  **Strict Isolation**: Customer A cannot see Customer B.
2.  **HTTPS Everywhere**: We auto-provision SSL. No unencrypted traffic.
3.  **No Root Access**: You do not get SSH root access to the host. This prevents you (or a hacker) from breaking the underlying engine.

---

## 3. What we explicitly do NOT protect
1.  **Weak Passwords**: If your WordPress password is `12345`, you will be hacked. We cannot fix that.
2.  **Bad Code**: If you upload a PHP script that deletes all files, it will run. We ensure it only deletes *your* files, not ours.
3.  **Social Engineering**: If someone emails you pretending to be support and you give them your login, we cannot stop them.
