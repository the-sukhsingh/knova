# Flagsmith concepts and practices

## Data model

| Resource | Defined at | State/rules at |
|---|---|---|
| Organisation | Top-level | Membership, roles, projects |
| Project | Organisation | Feature + segment definitions |
| Environment | Project | Flag states, identities |
| Feature | Project | Enabled/value per environment |
| Segment | Project | Trait-based rules (all envs) |
| Segment override | Environment | Value for matching identities |
| Identity | Environment | Identity-specific overrides + traits |

Enabling a flag in Production does not affect Development. Features/segments are project-level; states and identities are environment-scoped.

## Flag types

| Type | Enabled | Value |
|---|---|---|
| Boolean | true/false | — |
| Remote config | true/false | String, number, or JSON (returned as string; parse explicitly) |
| Multivariate | true/false | Percentage-weighted keyed options (see below) |

Enabled state and value are independent — a disabled flag can still return a config value.

## Multivariate flags

- Base *control* value + one or more *variation options* (unique string key — never `control`; label; integer % weight).
- Control receives 100 − Σ(variation %) — total must not exceed 100%.
- Assignment is deterministic per hash(identity ID + flag name); a user's bucket never changes mid-experiment.
- `getValue` returns the option key string.

## Segments and targeting rules

Segment rules: **trait key** + **operator** + **value** (types must match). Operators:

`EQUAL` · `NOT_EQUAL` · `GREATER_THAN` · `LESS_THAN` · `GREATER_THAN_INCLUSIVE` · `LESS_THAN_INCLUSIVE` · `CONTAINS` · `NOT_CONTAINS` · `REGEX` · `IS_SET` · `IS_NOT_SET` · `IN` (comma-separated) · `NOT_IN`

Rules combine with `AND` / `OR` and can nest. Segment overrides take precedence over base environment feature state.

## Percentage rollouts

Targets a portion of all identities (not trait-filtered). Deterministic — same identity always gets the same bucket. Increasing the percentage gradually expands the audience without reassigning existing participants.

## Identities and traits

Traits are typed key-value attributes (string, int, float, boolean) used in segment rules.

| Mode | Trait persistence | Supply traits |
|---|---|---|
| Remote evaluation | Persisted on Flagsmith; available in future calls | Once (or on change) |
| Local evaluation | Not persisted | Full set every call |

For PII-sensitive traits, use transient identity evaluation where the SDK supports it. The _client-side trait security_ project setting prevents client SDKs from writing traits.

## Feature versioning (v1 vs v2)

| Setting | Mutation workflow |
|---|---|
| v1 (`use_v2_feature_versioning: false`) | Update environment feature state directly — immediately live |
| v2 (`use_v2_feature_versioning: true`) | Create/update a *feature version* → explicitly *publish* it; unpublished = not live |

Always check this setting before any state mutation. Mixing v1/v2 paths produces errors or unexpected live state.

## Tags

Tags categorise features across a project (e.g. `payments`, `beta`, `cleanup-q1`). Apply tags when creating or editing a feature via the dashboard or Management API (`tags` array of tag IDs on the feature payload). Tags can be used to filter feature exports. The system automatically applies a **Stale** tag (orange alarm icon) to features that have not been modified in a configurable period.

## Stale flag detection

Available on Scale-up and Enterprise plans. Flagsmith monitors feature modification history across environments and applies the `Stale` system tag to features inactive for a configurable threshold (default: 30 days). To manage:

- **Dismiss stale tag** — manually remove it once you've reviewed the flag.
- **Opt out permanently** — apply a custom permanent tag to exclude the feature from stale detection.
- Use stale detection as a prompt to remove dead-code flags and their corresponding code paths.

## Scheduled changes

Queue a future flag state change without being present at that time:

- **Direct scheduling** — when change requests are not enforced: edit a flag → set a scheduled date/time → save. The change applies automatically.
- **Scheduled change requests** (Scale-up / Enterprise) — attach a scheduled time to a change request; the change is queued after approval and applies at the scheduled time.

Scheduled changes remove the need for manual midnight deployments or on-call deployments.

## Flag use cases

- **Release control** — deploy disabled, release independently.
- **Gradual rollout** — percentage exposure with monitoring.
- **Kill switch** — disable risky feature fast; assign owner.
- **Targeting / entitlement** — trait-based segment rules.
- **Remote config** — dynamic values without a deploy.
- **Scheduled release** — queue a flag enable for a specific date/time.
- **Experimentation** — multivariate treatments vs a metric (see `experiments.md`).

## Safe lifecycle

Name flags for the capability. Define the safe default. Test enabled and disabled paths. Roll out through non-production first. Short-lived release flags: track owner + removal date; clean up after full release. Permanent kill switches: document owner + ongoing need.

## Defensive design

- Define defaults; decide fail-open vs fail-closed explicitly for every critical flag.
- Don't couple app startup to the network — use local eval, cache, or defaults.
- Keep production and non-production environments separate.
- Test segments with representative identities including missing traits and boundary values.
- Use the dashboard's identity debug view or GET identity flags API to verify segment matching end-to-end.
