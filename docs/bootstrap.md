# ProxGuard Bootstrap Guide

This guide helps you set up a **ProxGuard Managed Node** using our universal bootstrap script.

## Quick Start (Universal)

We provide a single `bootstrap.sh` script that automatically detects your OS and proceeds with installation.

1.  **Download**:
    ```bash
    curl -O https://path-to-script/bootstrap.sh
    chmod +x bootstrap.sh
    ```

2.  **Run (Root Required for Linux)**:
    ```bash
    # Normal run (Tier 1 OS)
    sudo ./bootstrap.sh
    
    # Customize configuration (Optional)
    export PROD_TAG=v1.2.3
    sudo -E ./bootstrap.sh
    ```

3.  **Verify**:
    ```bash
    curl http://localhost:8084/status
    ```

## Supported Platforms

See [Supported Platforms](supported-platforms.md) for a full list of Tier 1, 2, and 3 environments.

- **Automated**: Ubuntu, Debian, RHEL, CentOS, Rocky Linux, SUSE.
- **Manual/Helper**: macOS, Windows (WSL2).

## Script Behavior

The script is **idempotent**. You can run it multiple times to:
- Update configurations.
- Repair missing agent containers.
- Upgrade local images (if `PROD_TAG` changed).

It will **NOT**:
- Reinstall Docker if already present.
- Overwrite existing data in `/inbox`.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PROD_IMAGE` | `proxguard/production` | Production Runtime image repository. |
| `PROD_TAG` | `latest` | Version tag to pin. |
| `INBOX_PATH` | `/opt/proxguard/inbox` | Host directory for release packages. |
| `AGENT_PORT` | `8084` | Port to expose Agent API. |
| `DRY_RUN` | `false` | If true, simulates detection without install (experimental). |

## Directories

- **/opt/proxguard/inbox**: Default location for release packages.
- **/var/lib/docker**: Standard Docker storage.

## Troubleshooting

- **"Access Denied"**: Use `sudo`.
- **"Unsupported OS"**: Check `supported-platforms.md` or use the manual Docker Compose method (`agent-compose.yaml`).
- **"Runtime not found"**: Check logs `docker logs proxguard-agent`. The runtime takes a few seconds to start after the agent starts.
