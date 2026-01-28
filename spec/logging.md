# ProxGuard Logging (v1)

## Storage
- Loki is the log store for raw logs.
- Production, Simulation, Orchestrator, UI, CLI all log to Loki.

## Required labels (ALL streams)
- env: prod | sim | orchestrator | ui | cli
- service: proxguard
- component: nginx | waf | run | simulation | orchestrator | webui | cli
- node: <node_id>
- tenant: <tenant_id> (optional v1; required v2 multi-tenant)

## Recommended JSON fields (log body)
- ts (RFC3339)
- level (debug/info/warn/error)
- msg
- request_id (optional)
- release_id (optional)
- run_id (optional)
- actor (optional)
- event_type (optional)
- data (object)

## Examples

### proxguard-run log
{
  "ts":"2026-01-25T12:00:00+02:00",
  "level":"info",
  "msg":"release applied",
  "event_type":"release.applied",
  "release_id":"rel_01HX...",
  "data":{"node":"node-a","duration_ms":220}
}

### nginx access log (JSON)
{
  "ts":"2026-01-25T12:00:01+02:00",
  "remote_addr":"1.2.3.4",
  "host":"example.com",
  "method":"GET",
  "uri":"/",
  "status":200,
  "request_time":0.031,
  "request_id":"req_...",
  "release_id":"rel_01HX..."
}
