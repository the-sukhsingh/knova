# Flagsmith management interfaces

## Interface selection

| Interface | Use for |
|---|---|
| Flags API / SDK | Read and evaluate flags for an environment or identity |
| Management API | Create/change projects, environments, features, segments |
| MCP server | Assistant-managed resources via Management API |
| CLI | Authenticated workflows, scripting, direct API calls |

Never use the Flags API to change configuration. Confirm org, project, and environment IDs before any mutation.

## Credentials

| Credential | Use | Handling |
|---|---|---|
| Client-side env key | Client SDK, remote evaluation | Public by design; scope to correct env |
| Server-side env key | Server SDK, local evaluation | Secret; never send to browsers |
| Organisation Management API key | Management API, MCP, automation | Secret; restrict permissions; never commit |

- SaaS Flags API: `https://edge.api.flagsmith.com/`
- SaaS Management API: `https://api.flagsmith.com/`
- Management API auth header: `Authorization: Api-Key <org-key>` (prefix required)
- MCP SaaS endpoint: `https://mcp.flagsmith.com` (OAuth for interactive; API-key for headless)

## Flags API

```bash
# Environment flags
curl 'https://edge.api.flagsmith.com/api/v1/flags/' \
  -H 'X-Environment-Key: <client-side-key>'

# Identity + traits (single request)
curl -X POST 'https://edge.api.flagsmith.com/api/v1/identities/' \
  -H 'X-Environment-Key: <client-side-key>' \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"user_123","traits":[{"trait_key":"plan","trait_value":"pro"}]}'
```

## Management API examples

All requests: `Authorization: Api-Key <org-key>` + `Content-Type: application/json`.

```bash
# List projects
curl 'https://api.flagsmith.com/api/v1/projects/' -H 'Authorization: Api-Key <org-key>'

# Create a feature
curl -X POST 'https://api.flagsmith.com/api/v1/projects/<project_id>/features/' \
  -H 'Authorization: Api-Key <org-key>' -H 'Content-Type: application/json' \
  -d '{"name":"new_checkout_flow","type":"STANDARD","default_enabled":false}'
# type: STANDARD | MULTIVARIATE

# Get featurestates (find IDs before mutating)
curl 'https://api.flagsmith.com/api/v1/environments/<env-api-key>/featurestates/' \
  -H 'Authorization: Api-Key <org-key>'

# Update featurestate (v1 environments)
curl -X PATCH 'https://api.flagsmith.com/api/v1/environments/<env-api-key>/featurestates/<id>/' \
  -H 'Authorization: Api-Key <org-key>' -H 'Content-Type: application/json' \
  -d '{"enabled":true}'

# Create segment
curl -X POST 'https://api.flagsmith.com/api/v1/projects/<project_id>/segments/' \
  -H 'Authorization: Api-Key <org-key>' -H 'Content-Type: application/json' \
  -d '{
    "name":"pro_users","project":<project_id>,
    "rules":[{"type":"ALL","rules":[{"type":"CONDITION","conditions":[
      {"operator":"EQUAL","property":"plan","value":"pro"}
    ]}]}]
  }'
```

**Pagination:** `?page=<n>&page_size=<n>`; response has `count`, `next`, `previous` — iterate until `next` is null.

## v1 vs v2 feature versioning

Always check `use_v2_feature_versioning` on the target environment before mutating:

- **v1:** `PATCH featurestates/<id>/` — immediately live.
- **v2:** `POST feature-versions/` → `PATCH feature-version-featurestates/` → `POST publish/` — not live until published.

## CLI workflow

```bash
# 1. Confirm auth
flagsmith auth status

# 2. Find project
flagsmith project list

# 3. Find environments (note env key + versioning setting)
flagsmith environment list --project <project_id>

# 4. READ before mutating
flagsmith api /api/v1/environments/<env-api-key>/featurestates/

# 5. Optional: set local working context
flagsmith init --project <project_id> --environment <env-key>

# 6. Mutate (show user and confirm for Production first)
flagsmith api /api/v1/environments/<env-api-key>/featurestates/<id>/ \
  --method PATCH --data '{"enabled":true}'

# 7. Verify
flagsmith api /api/v1/environments/<env-api-key>/featurestates/<id>/
```

> **Production rule:** always run step 4 before step 6. Present before-state; request confirmation; never proceed autonomously on production.

| Command | Purpose |
|---|---|
| `flagsmith auth login` / `logout` | Manage credentials |
| `flagsmith api <path>` | Authenticated GET |
| `flagsmith api <path> --method POST\|PATCH --data '<json>'` | Create / update |
| `flagsmith --help` / `flagsmith <cmd> --help` | Syntax reference |

## MCP

See `references/mcp.md` for the full MCP reference — endpoint config, authentication, available tools, workflow pattern, and production safety rules.

## Webhooks

Configure project-level webhooks in Project Settings → Webhooks. Payload contains changed feature state. Verify the shared-secret header to authenticate deliveries. Use to sync state to audit logs, CI/CD, or observability tools.

## Audit log

```bash
GET /api/v1/audit/logs/?project=<id>&environment=<id>&feature=<id>
```

Filter by project, environment, feature, or log_level. Use for incident review and compliance.

## CI/CD integration

### GitHub Actions — Code References

Scan your codebase on every push to map which flags are referenced in code (helps identify stale flags). Add to `.github/workflows/flagsmith-code-references.yml`:

```yaml
name: Flagsmith Code References
on:
  push:
    branches: [main]
jobs:
  collect-code-references:
    name: Collect
    uses: Flagsmith/ci/.github/workflows/collect-code-references.yml@v1.0.0
    permissions:
      contents: read
    with:
      flagsmith_project_id: ${{ fromJSON(vars.FLAGSMITH_PROJECT_ID) }}
      flagsmith_admin_api_url: https://api.flagsmith.com
    secrets:
      flagsmith_admin_api_key: ${{ secrets.FLAGSMITH_CODE_REFERENCES_API_KEY }}
```

### Baking flag defaults into a build

Pull the environment document at build time so the app has offline fallback flag values baked in:

```bash
# In your CI build step (before bundling):
flagsmith environment document > src/flagsmith-defaults.json
# or
flagsmith get <ENVIRONMENT_API_KEY> > src/flagsmith-defaults.json
```

Load this JSON as the SDK's `defaultFlags` / offline handler at runtime.

### Environment clone

Clone a Production environment to create a staging or preview copy:

```bash
# CLI
flagsmith environment clone --source <source-env-key> --name "Preview-PR-123"

# Management API
curl -X POST 'https://api.flagsmith.com/api/v1/environments/<source-env-api-key>/clone/' \
  -H 'Authorization: Api-Key <org-key>' -H 'Content-Type: application/json' \
  -d '{"name":"Preview-PR-123"}'
```

### Feature import / export

Export features (filtered by tag) from an environment:

```bash
# Dashboard: Project Settings → Import/Export → Export
# API: GET /api/v1/features/feature-export/?environment_id=<id>&tag_id=<id>
```

Import into a target environment (choose merge strategy):

```bash
# POST /api/v1/features/feature-import/<target_environment_id>/
# Strategies: "SKIP" (keep existing) | "OVERWRITE_DESTRUCTIVE" (replace existing)
```

Note: tags and feature owners are excluded from bulk exports.

## Local Compose

Dashboard/API: `http://localhost:8000`. Task processor: `http://localhost:8001`. Event URL: `http://localhost:8000/api/`. Load CLI credentials from the env file; never copy to source control. Use the deployment guide for production self-hosting.
