"""CLI command allowlist and router for ProxGuard Orchestrator.

Maps allowlisted CLI commands to internal API operations.
NO SHELL EXECUTION - all commands are parsed and routed to handlers.
"""
import re
import shlex
from typing import Tuple, Optional, Any


class CliRouter:
    """Routes CLI commands to internal handlers."""
    
    def __init__(self, runs_handler, health_handler, release_create_handler=None, release_submit_handler=None):
        """
        Args:
            runs_handler: Callable to create runs (takes change_ref, smoke)
            health_handler: Callable to get health status
            release_create_handler: Callable to create release (takes run_id)
            release_submit_handler: Callable to submit release (takes release_id)
        """
        self.runs_handler = runs_handler
        self.health_handler = health_handler
        self.release_create_handler = release_create_handler
        self.release_submit_handler = release_submit_handler
    
    def parse_command(self, command: str) -> Tuple[str, dict]:
        """Parse a CLI command string into (action, args).
        
        Returns:
            Tuple of (action_name, parsed_args_dict)
        """
        parts = shlex.split(command.strip())
        if not parts:
            return ("unknown", {})
        
        # Handle 'proxguard' prefix if present
        if parts[0] == "proxguard":
            parts = parts[1:]
        
        if not parts:
            return ("unknown", {})
        
        cmd = parts[0]
        args = parts[1:]
        
        # Route based on command
        if cmd == "status":
            return ("status", {})
        
        elif cmd == "sim":
            return self._parse_sim_command(args)
        
        elif cmd == "release":
            return self._parse_release_command(args)
        
        elif cmd == "logs":
            return self._parse_logs_command(args)
        
        return ("unknown", {"raw": command})
    
    def _parse_sim_command(self, args: list) -> Tuple[str, dict]:
        """Parse sim subcommands: plan, run, diff, evidence."""
        if not args:
            return ("unknown", {})
        
        subcmd = args[0]
        rest = args[1:]
        
        if subcmd == "run":
            return ("sim_run", self._parse_sim_run_args(rest))
        elif subcmd == "plan":
            return ("sim_plan", self._parse_sim_run_args(rest))
        elif subcmd == "diff":
            return ("sim_diff", self._parse_run_id_arg(rest))
        elif subcmd == "evidence":
            if rest and rest[0] == "show":
                return ("sim_evidence", self._parse_run_id_arg(rest[1:]))
            return ("sim_evidence", self._parse_run_id_arg(rest))
        
        return ("unknown", {})
    
    def _parse_sim_run_args(self, args: list) -> dict:
        """Parse args for sim run/plan: --change <path> [--smoke]"""
        result = {"change_ref": None, "smoke": False}
        
        i = 0
        while i < len(args):
            if args[i] == "--change" and i + 1 < len(args):
                result["change_ref"] = args[i + 1]
                i += 2
            elif args[i] == "--smoke":
                result["smoke"] = True
                i += 1
            else:
                i += 1
        
        return result
    
    def _parse_run_id_arg(self, args: list) -> dict:
        """Parse --run <run_id> argument."""
        result = {"run_id": None}
        
        i = 0
        while i < len(args):
            if args[i] == "--run" and i + 1 < len(args):
                result["run_id"] = args[i + 1]
                i += 2
            else:
                i += 1
        
        return result
    
    def _parse_release_command(self, args: list) -> Tuple[str, dict]:
        """Parse release subcommands: list, show, create, submit."""
        if not args:
            return ("release_list", {})
        
        subcmd = args[0]
        rest = args[1:]
        
        if subcmd == "list":
            return ("release_list", {})
        elif subcmd == "show":
            return ("release_show", self._parse_release_id_arg(rest))
        elif subcmd == "create":
            return ("release_create", self._parse_run_id_arg(rest))
        elif subcmd == "submit":
            return ("release_submit", self._parse_release_submit_args(rest))
        
        return ("unknown", {})
    
    def _parse_release_id_arg(self, args: list) -> dict:
        """Parse --release <release_id> argument."""
        result = {"release_id": None}
        
        i = 0
        while i < len(args):
            if args[i] == "--release" and i + 1 < len(args):
                result["release_id"] = args[i + 1]
                i += 2
            else:
                i += 1
        
        return result
    
    def _parse_release_submit_args(self, args: list) -> dict:
        """Parse release submit args: --release <id> [--targets <nodes>]"""
        result = {"release_id": None, "targets": None}
        
        i = 0
        while i < len(args):
            if args[i] == "--release" and i + 1 < len(args):
                result["release_id"] = args[i + 1]
                i += 2
            elif args[i] == "--targets" and i + 1 < len(args):
                result["targets"] = args[i + 1].split(",")
                i += 2
            else:
                i += 1
        
        return result
    
    def _parse_logs_command(self, args: list) -> Tuple[str, dict]:
        """Parse logs subcommands: tail."""
        if not args:
            return ("unknown", {})
        
        if args[0] == "tail":
            return ("logs_tail", self._parse_logs_tail_args(args[1:]))
        
        return ("unknown", {})
    
    def _parse_logs_tail_args(self, args: list) -> dict:
        """Parse logs tail args: --env <env> --component <comp> --since <time>"""
        result = {"env": "sim", "component": None, "since": "10m"}
        
        i = 0
        while i < len(args):
            if args[i] == "--env" and i + 1 < len(args):
                result["env"] = args[i + 1]
                i += 2
            elif args[i] == "--component" and i + 1 < len(args):
                result["component"] = args[i + 1]
                i += 2
            elif args[i] == "--since" and i + 1 < len(args):
                result["since"] = args[i + 1]
                i += 2
            else:
                i += 1
        
        return result
    
    def execute(self, command: str) -> Tuple[int, str, dict, list]:
        """Execute a CLI command and return (exit_code, stdout, result, warnings).
        
        Returns:
            Tuple of (exit_code, stdout_msg, result_dict, warnings_list)
        """
        action, args = self.parse_command(command)
        
        if action == "status":
            return self._handle_status()
        
        elif action == "sim_run":
            return self._handle_sim_run(args)
        
        elif action == "sim_plan":
            return self._handle_sim_plan(args)
        
        elif action == "sim_diff":
            return self._handle_sim_diff(args)
        
        elif action == "sim_evidence":
            return self._handle_sim_evidence(args)
        
        elif action == "release_create":
            return self._handle_release_create(args)
        
        elif action == "release_submit":
            return self._handle_release_submit(args)
        
        elif action in ("release_list", "release_show"):
            return (1, f"Release list/show commands not yet implemented\n", {"error": "not_implemented"}, [])
        
        elif action == "logs_tail":
            return (1, f"Logs commands not yet implemented\n", {"error": "not_implemented"}, [])
        
        return (1, f"Unknown or invalid command: {command}\n", {"error": "unknown_command"}, [])
    
    def _handle_status(self) -> Tuple[int, str, dict, list]:
        """Handle 'status' command."""
        try:
            health = self.health_handler()
            stdout = f"ProxGuard Orchestrator\nStatus: {health.get('status', 'unknown')}\nVersion: {health.get('version', 'unknown')}\n"
            return (0, stdout, health, [])
        except Exception as e:
            return (1, f"Failed to get status: {e}\n", {"error": str(e)}, [])
    
    def _handle_sim_run(self, args: dict) -> Tuple[int, str, dict, list]:
        """Handle 'sim run' command."""
        change_ref = args.get("change_ref")
        if not change_ref:
            return (1, "Error: --change is required\n", {"error": "missing_change_ref"}, [])
        
        try:
            result = self.runs_handler(
                change_ref=change_ref,
                smoke=args.get("smoke", False)
            )
            run_id = result.get("run_id", "unknown")
            status = result.get("status", "unknown")
            stdout = f"Simulation completed\nRun ID: {run_id}\nStatus: {status}\n"
            return (0 if status == "passed" else 1, stdout, result, [])
        except Exception as e:
            return (1, f"Simulation failed: {e}\n", {"error": str(e)}, [])
    
    def _handle_sim_plan(self, args: dict) -> Tuple[int, str, dict, list]:
        """Handle 'sim plan' command (fast diff + risk only)."""
        change_ref = args.get("change_ref")
        if not change_ref:
            return (1, "Error: --change is required\n", {"error": "missing_change_ref"}, [])
        
        # For v1, plan is same as run without smoke
        try:
            result = self.runs_handler(change_ref=change_ref, smoke=False)
            run_id = result.get("run_id", "unknown")
            stdout = f"Plan complete\nRun ID: {run_id}\n"
            return (0, stdout, result, [])
        except Exception as e:
            return (1, f"Plan failed: {e}\n", {"error": str(e)}, [])
    
    def _handle_sim_diff(self, args: dict) -> Tuple[int, str, dict, list]:
        """Handle 'sim diff' command."""
        run_id = args.get("run_id")
        if not run_id:
            return (1, "Error: --run is required\n", {"error": "missing_run_id"}, [])
        
        # TODO: Implement when GET /runs/{id}/diff handler is accessible
        return (0, f"Diff for run {run_id} (stub)\n", {"run_id": run_id}, [])
    
    def _handle_sim_evidence(self, args: dict) -> Tuple[int, str, dict, list]:
        """Handle 'sim evidence show' command."""
        run_id = args.get("run_id")
        if not run_id:
            return (1, "Error: --run is required\n", {"error": "missing_run_id"}, [])
        
        # TODO: Implement when evidence handler is accessible
        return (0, f"Evidence for run {run_id} (stub)\n", {"run_id": run_id}, [])
    
    def _handle_release_create(self, args: dict) -> Tuple[int, str, dict, list]:
        """Handle 'release create --run <run_id>' command."""
        run_id = args.get("run_id")
        if not run_id:
            return (1, "Error: --run is required\n", {"error": "missing_run_id"}, [])
        
        if not self.release_create_handler:
            return (1, "Release create handler not configured\n", {"error": "not_configured"}, [])
        
        try:
            result = self.release_create_handler(run_id=run_id)
            release_id = result.get("release_id", "unknown")
            status = result.get("status", "unknown")
            stdout = f"Release created\nRelease ID: {release_id}\nStatus: {status}\n"
            return (0, stdout, result, [])
        except Exception as e:
            return (1, f"Release create failed: {e}\n", {"error": str(e)}, [])
    
    def _handle_release_submit(self, args: dict) -> Tuple[int, str, dict, list]:
        """Handle 'release submit --release <release_id>' command."""
        release_id = args.get("release_id")
        if not release_id:
            return (1, "Error: --release is required\n", {"error": "missing_release_id"}, [])
        
        if not self.release_submit_handler:
            return (1, "Release submit handler not configured\n", {"error": "not_configured"}, [])
        
        try:
            result = self.release_submit_handler(release_id=release_id)
            status = result.get("status", "unknown")
            stdout = f"Release submitted\nRelease ID: {release_id}\nStatus: {status}\n"
            return (0, stdout, result, [])
        except Exception as e:
            return (1, f"Release submit failed: {e}\n", {"error": str(e)}, [])

