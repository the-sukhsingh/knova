# Flagsmith MCP server

The Flagsmith MCP server exposes Flagsmith management operations as tools that an AI agent can call directly — no manual API calls or CLI scripts required.

## Endpoints and authentication

| Deployment | MCP endpoint |
|---|---|
| SaaS | `https://mcp.flagsmith.com` |
| Self-hosted | Configured base URL (consult deployment docs) |

**Interactive clients** (Claude Desktop, Cursor, etc.) — use OAuth 2.0. The client will redirect to Flagsmith login on first use.

**Headless / automation** — use the Organisation Management API key:

```
Authorization: Api-Key <org-management-api-key>
```

The API-key prefix is required. Never embed credentials in config files committed to source control — use environment variables or a secrets manager.

## Connecting a client

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "flagsmith": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-flagsmith"],
      "env": {
        "FLAGSMITH_API_KEY": "<org-management-api-key>"
      }
    }
  }
}
```

### Generic SSE / HTTP client

Point the client at `https://mcp.flagsmith.com` with `Authorization: Api-Key <org-key>` on each request.

## Available tools (SaaS)

Tool names and availability can vary by deployment. Always call `list_tools` or check the server manifest to confirm what is available. The categories below reflect common SaaS tooling:

| Category | Typical tools |
|---|---|
| **Projects** | `list_projects`, `get_project` |
| **Environments** | `list_environments`, `get_environment` |
| **Features** | `list_features`, `get_feature`, `create_feature`, `update_feature`, `delete_feature` |
| **Feature states** | `get_feature_state`, `update_feature_state`, `get_environment_feature_states` |
| **Feature versions (v2)** | `list_feature_versions`, `create_feature_version`, `publish_feature_version` |
| **Segments** | `list_segments`, `get_segment`, `create_segment`, `update_segment` |
| **Segment overrides** | `get_segment_overrides`, `update_segment_override` |
| **Identities** | `get_identity_flags`, `set_identity_traits` |
| **Audit log** | `list_audit_logs` |

> Enterprise-only features (e.g. SAML SSO, change requests, approval workflows) may appear in self-hosted or Enterprise plan deployments only.

## Workflow pattern

```
1. list_projects                   → find project_id
2. list_environments (project_id)  → find env key + use_v2_feature_versioning
3. get_environment_feature_states  → READ before mutating
4. [Show before-state; confirm with user for Production targets]
5a. v1: update_feature_state (enabled, value)
5b. v2: create_feature_version → update states → publish_feature_version
6. get_feature_state               → verify new live state
7. Report previous → new state; note rollback value
```

## Safety rules for MCP

- **Never mutate Production autonomously.** Summarise the proposed change (which feature, which environment, old → new state) and wait for explicit user confirmation before calling any write tool.
- **Read first.** Call `get_feature_state` or `get_environment_feature_states` before any update tool so you know the current state.
- **Check versioning.** Inspect `use_v2_feature_versioning` on the environment before choosing v1 (`update_feature_state`) vs v2 (`create_feature_version` + `publish`) paths.
- **Identify IDs precisely.** Use `list_projects` and `list_environments` to resolve IDs — never guess or infer from display names.
- **Enterprise tools.** If a tool call fails with a 404 or "not found", confirm whether the feature requires an Enterprise plan before escalating.

## Change requests and approval (Enterprise)

Some Enterprise deployments require feature state changes to go through a change-request / approval workflow before they are applied. If the environment has this enabled:

1. Create a change request via the relevant MCP tool (or Management API).
2. Have an authorised user approve it via the dashboard or API.
3. Apply or publish the approved change.

Do not attempt to bypass the approval workflow by writing directly to featurestates when change requests are required.

## Troubleshooting

| Symptom | Check |
|---|---|
| Tool call 403 | `Authorization: Api-Key` prefix present? Key has sufficient org-level permissions? |
| Tool not found | Run `list_tools` — may be Enterprise-only or absent in self-hosted build |
| Mutation has no visible effect | v2 environment? Did you call `publish_feature_version` after updating? |
| OAuth loop / redirect | Interactive client not configured for OAuth; switch to API-key auth for headless use |
| Self-hosted MCP not reachable | Confirm MCP service is deployed and base URL is correct in client config |
