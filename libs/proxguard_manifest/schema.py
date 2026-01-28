"""ProxGuard Service Manifest Schema Export and Validation.

Provides:
- JSON Schema export
- Validation with human-readable error codes
- Error formatting helpers
"""

import json
from typing import Any, Dict, List, Optional, Tuple
from pydantic import ValidationError as PydanticValidationError

from .models import ServiceManifest


# =============================================================================
# Error Codes
# =============================================================================

ERROR_CODES = {
    # Structure errors (E0xx)
    "apiVersion": "E001_INVALID_API_VERSION",
    "kind": "E002_INVALID_KIND",
    "metadata": "E003_MISSING_METADATA",
    "metadata.name": "E004_INVALID_NAME",
    "metadata.project": "E005_MISSING_PROJECT",
    "spec": "E006_MISSING_SPEC",
    
    # Image errors (E1xx)
    "spec.image": "E100_MISSING_IMAGE",
    "spec.image.name": "E101_MISSING_IMAGE_NAME",
    "spec.image.tag": "E102_INVALID_IMAGE_TAG",
    "spec.image.pullPolicy": "E103_INVALID_PULL_POLICY",
    
    # Port errors (E2xx)
    "spec.ports": "E200_INVALID_PORTS",
    "spec.ports.containerPort": "E201_INVALID_CONTAINER_PORT",
    "spec.ports.hostPort": "E202_INVALID_HOST_PORT",
    "spec.ports.protocol": "E203_INVALID_PROTOCOL",
    
    # Volume errors (E3xx)
    "spec.volumes": "E300_INVALID_VOLUMES",
    "spec.volumes.mountPath": "E301_INVALID_MOUNT_PATH",
    "spec.volumes.hostPath": "E302_INVALID_HOST_PATH",
    
    # Secret errors (E4xx)
    "spec.secrets": "E400_INVALID_SECRETS",
    "spec.secrets.source": "E401_INVALID_SECRET_SOURCE",
    
    # Healthcheck errors (E5xx)
    "spec.healthcheck": "E500_INVALID_HEALTHCHECK",
    "spec.healthcheck.port": "E501_HEALTHCHECK_PORT_NOT_FOUND",
    
    # Scaling errors (E6xx)
    "spec.scaling": "E600_INVALID_SCALING",
    "spec.scaling.replicas": "E601_INVALID_REPLICAS",
    "spec.scaling.autoscale": "E602_INVALID_AUTOSCALE",
    
    # Resource errors (E7xx)
    "spec.resources": "E700_INVALID_RESOURCES",
    "spec.resources.cpu": "E701_INVALID_CPU",
    "spec.resources.memory": "E702_INVALID_MEMORY",
    
    # Networking errors (E8xx)
    "spec.networking": "E800_INVALID_NETWORKING",
    "spec.networking.dns": "E801_INVALID_DNS",
    "spec.networking.ingress": "E802_INVALID_INGRESS",
    
    # Policy errors (E9xx)
    "spec.policies": "E900_INVALID_POLICIES",
    "spec.policies.allowedPorts": "E901_INVALID_ALLOWED_PORTS",
    "spec.policies.allowedHostPaths": "E902_INVALID_ALLOWED_PATHS",
}


# =============================================================================
# Structured Validation Error
# =============================================================================

class ManifestValidationError:
    """Structured validation error with human-readable code."""
    
    def __init__(
        self,
        code: str,
        field: str,
        message: str,
        value: Any = None
    ):
        self.code = code
        self.field = field
        self.message = message
        self.value = value
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary."""
        result = {
            "code": self.code,
            "field": self.field,
            "message": self.message
        }
        if self.value is not None:
            result["value"] = str(self.value)[:100]  # Truncate long values
        return result
    
    def __repr__(self) -> str:
        return f"ManifestValidationError({self.code}: {self.field} - {self.message})"


# =============================================================================
# Schema Export
# =============================================================================

def get_json_schema() -> Dict[str, Any]:
    """
    Export the ServiceManifest JSON Schema.
    
    Returns:
        JSON Schema dict compliant with JSON Schema Draft 2020-12.
    """
    schema = ServiceManifest.model_json_schema()
    # Add schema metadata
    schema["$schema"] = "https://json-schema.org/draft/2020-12/schema"
    schema["$id"] = "https://proxguard.io/schema/service-manifest-v1.json"
    schema["title"] = "ProxGuard Service Manifest v1"
    schema["description"] = "Canonical manifest format for deploying services across runtimes"
    return schema


def get_json_schema_string(indent: int = 2) -> str:
    """Export JSON Schema as formatted string."""
    return json.dumps(get_json_schema(), indent=indent)


# =============================================================================
# Validation
# =============================================================================

def _get_error_code(field_path: str) -> str:
    """Get error code for a field path, with fallback to parent paths."""
    # Try exact match
    if field_path in ERROR_CODES:
        return ERROR_CODES[field_path]
    
    # Try parent paths
    parts = field_path.split(".")
    for i in range(len(parts) - 1, 0, -1):
        parent = ".".join(parts[:i])
        if parent in ERROR_CODES:
            return ERROR_CODES[parent]
    
    # Generic error
    return f"E999_VALIDATION_ERROR"


def _convert_pydantic_error(error: Dict[str, Any]) -> ManifestValidationError:
    """Convert a Pydantic validation error to our structured format."""
    loc = error.get("loc", ())
    field_path = ".".join(str(part) for part in loc if not isinstance(part, int))
    
    # Handle array indices in path
    if any(isinstance(part, int) for part in loc):
        # Format: spec.ports.0.containerPort -> spec.ports[0].containerPort
        parts = []
        for part in loc:
            if isinstance(part, int):
                parts[-1] = f"{parts[-1]}[{part}]"
            else:
                parts.append(str(part))
        field_path = ".".join(parts)
    
    code = _get_error_code(field_path)
    message = error.get("msg", "Validation error")
    value = error.get("input")
    
    return ManifestValidationError(
        code=code,
        field=field_path,
        message=message,
        value=value
    )


def validate_manifest(
    data: Dict[str, Any]
) -> Tuple[Optional[ServiceManifest], List[ManifestValidationError]]:
    """
    Validate a manifest dict and return structured errors.
    
    Args:
        data: Raw manifest dictionary (e.g., from YAML/JSON)
    
    Returns:
        Tuple of:
        - ServiceManifest if valid, None if invalid
        - List of ManifestValidationError (empty if valid)
    
    Example:
        >>> data = {"metadata": {"name": "my-app", "project": "prod"}, "spec": {"image": {"name": "nginx"}}}
        >>> manifest, errors = validate_manifest(data)
        >>> if errors:
        ...     for e in errors:
        ...         print(f"{e.code}: {e.field} - {e.message}")
    """
    try:
        manifest = ServiceManifest.model_validate(data)
        return manifest, []
    except PydanticValidationError as e:
        errors = [_convert_pydantic_error(err) for err in e.errors()]
        return None, errors


def validate_manifest_strict(data: Dict[str, Any]) -> ServiceManifest:
    """
    Validate manifest and raise on error.
    
    Raises:
        ValueError: With all validation errors formatted
    """
    manifest, errors = validate_manifest(data)
    if errors:
        error_lines = [f"  {e.code}: {e.field} - {e.message}" for e in errors]
        raise ValueError(
            f"Manifest validation failed with {len(errors)} error(s):\n" +
            "\n".join(error_lines)
        )
    return manifest


# =============================================================================
# Convenience Functions
# =============================================================================

def parse_yaml(yaml_content: str) -> Tuple[Optional[ServiceManifest], List[ManifestValidationError]]:
    """
    Parse YAML content and validate as ServiceManifest.
    
    Requires pyyaml to be installed.
    """
    try:
        import yaml
    except ImportError:
        return None, [ManifestValidationError(
            code="E998_YAML_NOT_AVAILABLE",
            field="",
            message="PyYAML is not installed"
        )]
    
    try:
        data = yaml.safe_load(yaml_content)
    except yaml.YAMLError as e:
        return None, [ManifestValidationError(
            code="E997_YAML_PARSE_ERROR",
            field="",
            message=str(e)
        )]
    
    return validate_manifest(data)


def format_errors_for_ui(errors: List[ManifestValidationError]) -> List[Dict[str, str]]:
    """Format errors for UI display."""
    return [
        {
            "code": e.code,
            "field": e.field,
            "message": e.message,
            "displayMessage": f"[{e.code}] {e.message}"
        }
        for e in errors
    ]
