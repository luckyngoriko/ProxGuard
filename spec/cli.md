# ProxGuard CLI (v1) – Command Tree (Allowlisted)

Principle:
- CLI is a first-class API over orchestrator.
- UI "CLI" tab uses the same commands via POST /api/v1/cli/execute.
- NO SHELL. Commands map to orchestrator operations.

## Global
- All commands require auth (token).
- All commands are audited.
- Default env: sim.

## Commands

### status
Shows orchestrator status.
Example:
- proxguard status

### sim plan
Fast: diff + risk only (no package).
Example:
- proxguard sim plan --change examples/change-min.yaml

### sim run
Runs deterministic simulation pipeline: render, validate, policy, diff, risk, (optional smoke).
Example:
- proxguard sim run --change examples/change-min.yaml --smoke

### sim diff
Shows diff for a run.
Example:
- proxguard sim diff --run run_01HX...

### sim evidence show
Shows evidence summary for a run.
Example:
- proxguard sim evidence show --run run_01HX...

### release list
Lists releases.
Example:
- proxguard release list

### release show
Shows release detail.
Example:
- proxguard release show --release rel_01HX...

### release submit
Submits release for production pickup.
Example:
- proxguard release submit --release rel_01HX... --targets node-a,node-b

### logs tail (read-only)
Tails logs via orchestrator (proxy to Loki).
Example:
- proxguard logs tail --env sim --component simulation --since 10m
