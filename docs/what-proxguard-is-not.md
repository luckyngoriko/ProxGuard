# What ProxGuard Is Not

ProxGuard is an opinionated platform. To keep it safe and simple for everyone, we draw strict lines.

---

## 1. Not a VPS Provider
We are not DigitalOcean or AWS EC2.
- **You do not get**: A Linux terminal with root access.
- **You do not get**: The ability to `apt-get install` system packages.
- **Why**: "Servers" require maintenance. "Services" just run. We sell Services.

## 2. Not a DNS Registrar
We are not Namecheap or GoDaddy.
- **You do not buy** domains from us.
- **You connect** domains to us.
- **Why**: Registrars focus on legal ownership. We focus on technical routing.

## 3. Not a General DevOps Panel
We are not Portainer or cPanel.
- **We do not** show you every Docker setting.
- **We do not** let you map arbitrary host paths.
- **Why**: Too many knobs leads to breakage. We curate the safe path.

## 4. Not Magic "Auto-Fix"
We monitor your site, but we cannot rewrite your code.
- If your code has a bug that crashes on startup, **it will crash**.
- We will restart it (supervision), but if it crashes again, we stop.
- **Why**: We are the road, not the car. If the car has a flat tire, the road cannot fix it.
