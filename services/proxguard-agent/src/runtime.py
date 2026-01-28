"""Runtime Supervisor - Manages Production Runtime container lifecycle.

This module handles:
- Pulling the production image
- Starting/stopping the container
- Health monitoring
- Auto-restart on crash

Security boundary: This supervisor NEVER reads package contents or writes to DB.
"""
import os
import time
import json
import logging
from typing import Dict, Any, Optional
from datetime import datetime, timezone

try:
    import docker
    from docker.errors import NotFound, APIError, ImageNotFound
except ImportError:
    docker = None

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("agent.runtime")


class RuntimeSupervisor:
    """Supervises the Production Runtime container."""
    
    def __init__(
        self,
        image: str,
        tag: str,
        container_name: str,
        inbox_path: str,
    ):
        self.image = image
        self.tag = tag
        self.full_image = f"{image}:{tag}"
        self.container_name = container_name
        self.inbox_path = inbox_path
        self.client = None
        self._init_docker()

    def _log(self, action: str, details: Dict[str, Any] = None, level: str = "info"):
        """Emit structured log event."""
        payload = {
            "ts": datetime.now(timezone.utc).isoformat(),
            "component": "agent.runtime",
            "action": action,
        }
        if details:
            payload.update(details)
        
        msg = json.dumps(payload)
        if level == "error":
            log.error(msg)
        elif level == "warning":
            log.warning(msg)
        else:
            log.info(msg)

    def update_config(self, image: str, tag: str) -> bool:
        """Update runtime configuration (image pinning)."""
        if self.image == image and self.tag == tag:
            return False
            
        self.image = image
        self.tag = tag
        self.full_image = f"{image}:{tag}"
        self._log("config_update", {"image": image, "tag": tag, "full_image": self.full_image})
        return True

    
    def _init_docker(self) -> None:
        """Initialize Docker client."""
        if docker is None:
            log.error("Docker SDK not available")
            return
        
        try:
            self.client = docker.from_env()
            self.client.ping()
            self._log("docker_init", {"status": "ok", "image": self.full_image})
        except Exception as e:
            log.error(f"Failed to connect to Docker: {e}")
            self.client = None
    
    def _get_container(self) -> Optional[Any]:
        """Get container by name, or None if not found."""
        if not self.client:
            return None
        try:
            return self.client.containers.get(self.container_name)
        except NotFound:
            return None
        except Exception as e:
            log.error(f"Error getting container: {e}")
            return None
    
    def pull_image(self) -> bool:
        """Pull the production image."""
        if not self.client:
            return False
        
        try:
            self._log("pull_start", {"image": self.full_image})
            self.client.images.pull(self.image, tag=self.tag)
            self._log("pull_finish", {"image": self.full_image, "result": "ok"})
            return True
        except ImageNotFound:
            log.error(f"Image not found: {self.full_image}")
            return False
        except APIError as e:
            log.error(f"Failed to pull image: {e}")
            return False
    
    def start_container(self) -> bool:
        """Start the production runtime container."""
        if not self.client:
            return False
        
        # Check if already running
        container = self._get_container()
        container = self._get_container()
        if container and container.status == "running":
            # Check if running container matches our target image
            # Note: This is simplified. In production, we'd check image ID/digest.
            # But the container object has image info.
            self._log("check_running", {"container": self.container_name, "status": "running"})
            return True
        
        # Remove existing stopped container
        if container:
            try:
                container.remove(force=True)
                self._log("cleanup", {"container": self.container_name, "action": "remove"})
            except Exception as e:
                self._log("cleanup", {"container": self.container_name, "error": str(e)}, level="warning")
        
        # Environment for production runtime
        env = {
            "INBOX_PATH": "/inbox",
            "POLL_INTERVAL": os.getenv("PROD_POLL_INTERVAL", "2"),
            "DB_HOST": os.getenv("DB_HOST", "proxguard-db"),
            "DB_PORT": os.getenv("DB_PORT", "5432"),
            "DB_NAME": os.getenv("DB_NAME", "proxguard"),
            "DB_USER": os.getenv("DB_USER", "prod_writer"),
            "DB_PASSWORD": os.getenv("DB_PASSWORD", "prod_writer_pass"),
        }
        
        # Construct DATABASE_URL for db.py
        db_user = env["DB_USER"]
        db_pass = env["DB_PASSWORD"]
        db_host = env["DB_HOST"]
        db_port = env["DB_PORT"]
        db_name = env["DB_NAME"]
        env["DATABASE_URL"] = f"postgresql://{db_user}:{db_pass}@{db_host}:{db_port}/{db_name}"
        
        # Volume mounts
        volumes = {
            self.inbox_path: {"bind": "/inbox", "mode": "rw"},
        }
        # Volume mounts
        volumes = {
            self.inbox_path: {"bind": "/inbox", "mode": "rw"},
        }
        self._log("start_attempt", {"image": self.full_image, "volumes": str(volumes)})
        
        try:
            container = self.client.containers.run(
                self.full_image,
                name=self.container_name,
                detach=True,
                environment=env,
                volumes=volumes,
                network=os.getenv("DOCKER_NETWORK", "dev_default"),
                restart_policy={"Name": "unless-stopped"},
            )
            self._log("start_success", {"container_id": container.short_id})
            return True
        except APIError as e:
            log.error(f"Failed to start container: {e}")
            return False
    
    def stop_container(self) -> bool:
        """Stop the production runtime container."""
        container = self._get_container()
        if not container:
            return True
        
        try:
            container.stop(timeout=10)
            self._log("stop_container", {"container": self.container_name})
            return True
        except Exception as e:
            log.error(f"Failed to stop container: {e}")
            return False
    
    def restart(self) -> bool:
        """Restart the production runtime container."""
        self.stop_container()
        time.sleep(1)
        return self.start_container()
    
    def ensure_running(self) -> bool:
        """Ensure the production runtime is running.
        
        Pull image if needed, then start container.
        """
        if not self.client:
            log.error("Docker client not available")
            return False
        
        # Check if image exists locally
        try:
            self.client.images.get(self.full_image)
        except ImageNotFound:
            if not self.pull_image():
                return False

        # Pin enforcement: If running but wrong image, restart
        container = self._get_container()
        if container and container.status == "running":
            # Compare current image tags with target
            current_tags = container.image.tags
            if self.full_image not in current_tags:
                # If using :latest in dev, tags might be tricky, but in prod we rely on pinned tags.
                # If full_image is not in current tags, we assume it's stale (unless image ID matches exactly)
                # For robust pin enforcement: restart
                 self._log("pin_mismatch", {
                     "expected": self.full_image,
                     "actual": current_tags
                 }, level="warning")
                 return self.restart()

        return self.start_container()
    
    def is_running(self) -> bool:
        """Check if runtime container is running."""
        container = self._get_container()
        return container is not None and container.status == "running"
    
    def get_status(self) -> Dict[str, Any]:
        """Get runtime container status."""
        container = self._get_container()
        
        if not container:
            return {
                "status": "not_found",
                "container_id": None,
                "uptime_seconds": None,
            }
        
        # Calculate uptime
        uptime_seconds = None
        if container.status == "running":
            try:
                started_at = container.attrs["State"]["StartedAt"]
                # Parse ISO format
                start_time = datetime.fromisoformat(started_at.replace("Z", "+00:00"))
                uptime_seconds = int((datetime.now(timezone.utc) - start_time).total_seconds())
            except Exception:
                pass
        
        return {
            "status": container.status,
            "container_id": container.short_id,
            "uptime_seconds": uptime_seconds,
        }
