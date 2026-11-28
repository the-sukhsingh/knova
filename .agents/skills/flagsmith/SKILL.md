---
name: flagsmith
description: Implement and operate Flagsmith feature flags, remote config, targeting and experimentation. Use when integrating Flagsmith SDKs, evaluating flags for environments or identities, managing projects/features/segments through MCP, CLI or API, configuring local evaluation or self-hosting, troubleshooting Flagsmith behaviour, or contributing to the Flagsmith repository. Trigger whenever a request mentions Flagsmith or its feature flags, remote config, rollouts or experiments, even if Flagsmith is only implied.
---

# Flagsmith

## Route the task

| Context | Action |
|---|---|
| SDK integration | Detect language + SDK version → `references/sdks.md` |
| Repository contribution | Follow `AGENTS.md`/`AGENTS.local.md`; read area README; `make install-hooks`; British English |
| Flag management / CLI | Establish org→project→env IDs first → `references/flag-management.md` |
| MCP server | Setup, auth, tools, production safety → `references/mcp.md` |
| Integrations | Analytics, observability, Slack → `references/integrations.md` |
| Experimentation | Confirm warehouse + SDK version → `references/experiments.md` |
| Edge Proxy | Use for serverless or key-isolation; configure proxy with server-side key → `references/sdks.md` |
| Self-hosting | Use deployment guide; Docker Compose for local dev only |
| Troubleshooting | See quick reference below |

## Evaluation mode

| Mode | Use when | Key |
|---|---|---|
| Remote (client) | Browser / mobile | Client-side env key (public) |
| Remote (server) | Trusted server, serverless | Server-side env key (secret) |
| Local | Long-lived server, low-latency | Server-side env key (secret) |
| Edge Proxy | Serverless + local-eval speed, key isolation | Server key on proxy; client key to proxy |

Fail closed on access-control flags unless explicitly specified otherwise.

## Flagsmith model

Org → Project (features, segments) → Environment (flag states, segment overrides, identities). Features and segments are project-level; states and identities are environment-scoped. Flags hold enabled + typed value; multivariate flags add percentage-weighted options (`control` is reserved, never an option key).

## References

| Need | File |
|---|---|
| SDK code, Edge Proxy, caching, SSR | `references/sdks.md` |
| Data model, segment rules, versioning, tags, scheduled changes | `references/core-concepts.md` |
| Management API, Flags API, CLI workflow, CI/CD, webhooks, import/export | `references/flag-management.md` |
| MCP server: setup, tools, auth, workflow, safety | `references/mcp.md` |
| Analytics, observability, Slack, Amplitude cohorts | `references/integrations.md` |
| Experiments, metrics, instrumentation, results, significance | `references/experiments.md` |

## Workflow (management tasks)

```
1. flagsmith auth status
2. flagsmith project list  →  note project_id
3. flagsmith environment list --project <id>  →  note env key + v2 versioning flag
4. READ current state before any mutation
5. Confirm target + show before-state to user; request approval for Production
6. MUTATE  (v1: PATCH featurestate; v2: create version → update → publish)
7. READ back to verify; report previous→new state; note rollback value
```

SDK tasks: detect language → load `sdks.md` → init + evaluation + defaults + error handling.
Experiment tasks: warehouse → feature → metric → experiment → instrument → flush → verify exposures.

## Production safety

Before mutating any Production or customer-facing environment:

| Check | Rule |
|---|---|
| Identify | Confirm env name + ID explicitly; never infer |
| Read first | Fetch current state; include it in confirmation summary |
| Show impact | What changes, who is affected, reversible? (flag states reversible; deleting features is not) |
| Confirm | One-line summary → wait for user approval; never proceed autonomously |
| Versioning | Check `use_v2_feature_versioning` before choosing mutation path |
| Verify | Read back after mutation; flag any discrepancy |
| Rollback | Record previous state so the user knows exactly what to revert |

## Safety rules

- SDK env keys and Management API keys are distinct credentials with different permissions. Client-side keys are public; server-side and Management keys are secrets — never log, embed, or print them.
- Use Flags API to read; Management API to write config. Never mix.
- Do not embed real keys, PII, or production values in code, tests, or examples.
- Short-lived release flags need an owner + removal date. Permanent kill switches need an owner + ongoing justification.

## Troubleshooting

| Symptom | Check |
|---|---|
| SDK returns default / flag not found | Key type (client vs server), env ID, flag exists + enabled in that env |
| Local eval stale / missing overrides | Refresh interval; `enable_local_evaluation`; Environment SDK setting for identity overrides |
| Traits not matching segment | Trait type matches rule type (string ≠ number); written before eval; client-trait security setting |
| Experiment has no exposures | Warehouse connected; `enableEvents: true`; consistent identity; `flushEvents()` called |
| Management API 403 | `Authorization: Api-Key <org-key>` prefix required; key permissions |
| v2 update not live | `publish` step called after creating/updating the feature version? |
| Edge Proxy not returning flags | Server-side key on proxy config; proxy upstream URL; correct `X-Environment-Key` sent by clients |
