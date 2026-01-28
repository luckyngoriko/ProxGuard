# Manifest Templates (Customer Intent)

These templates bridge the gap between "I want X" and the system's YAML reality.

---

## 1. "I want a simple landing page"
**Intent:** User has HTML/CSS files and wants them online at their domain.

### Manifest (Static Site)
```yaml
kind: deployment
spec:
  image: nginx:alpine
  ports:
    - host: 80
      container: 80
  volumes:
    - source: ./html
      target: /usr/share/nginx/html
      type: bind
  healthcheck:
    test: ["CMD", "wget", "-q", "-O-", "http://localhost"]
```

### Defaults
- **Network Mode**: `bridge`
- **Restart Policy**: `always`
- **Privileged**: `false`

### Guardrails (Not Configurable)
- Cannot run as root user (if image supports user switching).
- Cannot mount host paths outside of project directory.
- Cannot change Nginx config (use default safe config).

---

## 2. "I want a tech blog"
**Intent:** User wants a standard Ghost blog with a database, manageable via admin panel.

### Manifest (Ghost Blog)
```yaml
kind: deployment
spec:
  image: ghost:5-alpine
  env:
    url: "https://blog.example.com"
    database__client: "sqlite3"
    database__connection__filename: "/var/lib/ghost/content/data/ghost.db"
  ports:
    - host: 2368
      container: 2368
  volumes:
    - source: ghost-content
      target: /var/lib/ghost/content
      type: volume
  healthcheck:
    test: ["CMD", "wget", "-q", "-O-", "http://localhost:2368/ghost/"]
```

### Defaults
- **Database**: SQLite (managed file in volume) for simplicity.
- **Port**: Auto-mapped 2368.

### Guardrails
- **Database Switch**: Cannot switch to external MySQL in "Simple" mode.
- **Theme Uploads**: Must be done via Ghost UI, not direct file mount.

---

## 3. "I want a WordPress site"
**Intent:** User needs standard WordPress for a business site or store.

### Manifest (WordPress)
```yaml
kind: deployment
spec:
  image: wordpress:6-php8.1-apache
  env:
    WORDPRESS_DB_HOST: "db:3306"
    WORDPRESS_DB_USER: "user"
    WORDPRESS_DB_PASSWORD: "secure_password"
    WORDPRESS_DB_NAME: "wordpress"
  ports:
    - host: 80
      container: 80
  volumes:
    - source: wp-content
      target: /var/www/html/wp-content
      type: volume
  # Note: Requires linked DB container in same network (handled by system composition)
  healthcheck:
    test: ["CMD", "curl", "-f", "http://localhost"]
```

### Defaults
- **DB Connection**: Auto-wired to isolated MariaDB container.
- **Plugins**: Persisted in `wp-content` volume.

### Guardrails
- **Core Files**: Core WP files are immutable (inside image).
- **DB Access**: No direct external access to the database port.

---

## 4. "I want to manage my domain DNS"
**Intent:** User bought a domain and wants to point it to their server (and maybe Gmail).

### Manifest (DNS Zone)
```yaml
kind: dns_zone
spec:
  domain: example.com
  records:
    - type: A
      name: "@"
      value: "1.2.3.4"  # Auto-filled with Host IP
      ttl: 3600
    - type: CNAME
      name: "www"
      value: "@"
```

### Defaults
- **TTL**: 1 hour (3600s).
- **A Record**: Automatically set to the server's public IP.

### Guardrails
- **NS Records**: Cannot change Nameservers for the root zone (must match provider).
- **SOA Record**: Managed automatically.

---

## 5. "I want email for my domain"
**Intent:** User wants `me@example.com` to work (using a provider like Google Workspace or Proton).

### Manifest (DNS Email Config)
```yaml
kind: dns_zone
spec:
  domain: example.com
  records:
    # MX Records (e.g., Google Workspace)
    - type: MX
      name: "@"
      value: "aspmx.l.google.com"
      priority: 1
    - type: MX
      name: "@"
      value: "alt1.aspmx.l.google.com"
      priority: 5
    # Verification (SPF/DKIM/DMARC)
    - type: TXT
      name: "@"
      value: "v=spf1 include:_spf.google.com ~all"
    - type: TXT
      name: "_dmarc"
      value: "v=DMARC1; p=none;"
```

### Defaults
- **Templates**: One-click sets for Google, Office365, Proton, Zoho.
- **SPF**: "Soft fail" (~all) default to prevent delivery issues.

### Guardrails
- **Conflict**: Prevents conflicting MX records from different providers.
