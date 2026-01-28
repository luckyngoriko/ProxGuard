# SPEC RULES (v1)

- No endpoint changes without updating spec/openapi-orchestrator.yaml
- No CLI behavior changes without updating spec/cli.md
- No release format changes without updating spec/release-package.md
- AI must be OPTIONAL; simulation must run without AI provider
- UI and CLI MUST connect ONLY to proxguard-orchestrator
- Production MUST NOT run simulation or AI
