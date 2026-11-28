# Flagsmith integrations

Integrations are configured project-level in the Flagsmith dashboard under **Project Settings → Integrations**. Most send flag evaluation or change-event data to external systems; some (like Amplitude cohorts) also pull data *into* Flagsmith.

## Analytics integrations

These integrations receive identity flag states so you can segment users in your analytics tool by which flag/variant they experienced.

| Integration | What is sent | Notes |
|---|---|---|
| **Amplitude** | Identity flag states on evaluation | Bi-directional: also pulls Amplitude cohorts as Flagsmith segments |
| **Mixpanel** | Identity flag states on evaluation | Sends as Mixpanel people properties |
| **Segment** | Identity flag states on evaluation | Works via Segment's SDK destination |
| **Heap** | Identity flag states on evaluation | — |
| **Adobe Analytics** | Identity flag states on evaluation | — |
| **RudderStack** | Identity flag states on evaluation | — |

**Setup pattern (all analytics integrations):**
1. In Flagsmith dashboard: Project Settings → Integrations → select the tool → paste API key / write key.
2. Enable analytics in the SDK (`enableAnalytics: true` for JS; check the language SDK docs for the equivalent).
3. Ensure `identify()` is called before flag evaluation so user identity is included in the payload.

```javascript
await flagsmith.init({
  environmentID: '<CLIENT_SIDE_KEY>',
  enableAnalytics: true,  // sends flag evaluation data to connected analytics integrations
});
await flagsmith.identify('user-42', { plan: 'pro' });
```

### Amplitude cohort sync

Amplitude cohorts can be used as Flagsmith segments, so you can target flags at users already defined in Amplitude:

1. Connect Amplitude integration in Flagsmith (requires Amplitude Data key).
2. In Amplitude, add the Flagsmith destination and choose sync cadence (real-time, hourly, or daily).
3. The cohort appears as a segment in Flagsmith — apply it as a segment override on any flag.

## Observability / APM integrations

These integrations stream flag *change events* (created, updated, deleted) into your monitoring platform, so you can correlate deployments and flag changes with performance metrics.

| Integration | What is sent |
|---|---|
| **Datadog** | Flag change events → Datadog event stream; also supports Datadog RUM via JS SDK |
| **New Relic** | Flag change events → New Relic events |
| **Grafana** | Flag change events → Grafana annotations |
| **Dynatrace** | Flag change events |
| **AppDynamics** | Flag change events |
| **Sentry** | Flag change events |
| **Prometheus** | Flag evaluation metrics |

### Datadog specifics

- **Event stream:** configure in Flagsmith with your Datadog API key and site. Flag changes appear as events labelled with source `flagsmith`.
- **Datadog RUM:** pass identity flag values using the JS SDK's Datadog integration helper (see Datadog RUM SDK docs for `addFeatureFlagEvaluation`). Enables session replay correlation with flag states.

## Notification integrations

| Integration | What is sent | Channel |
|---|---|---|
| **Slack** | Formatted audit messages on flag create/update/delete | Chosen Slack channel per environment |

### Slack setup

1. Project Settings → Integrations → Slack → **Add to Slack** (OAuth).
2. Choose which environments trigger notifications and which channel receives them.
3. The Flagsmith bot posts a formatted message for every flag create, update, or delete in those environments.

Slack is useful for giving non-engineering stakeholders (product, support) visibility into flag changes without dashboard access.

## Pulling cohorts into Flagsmith

| Source | Mechanism |
|---|---|
| Amplitude | Amplitude → Flagsmith cohort sync (real-time / hourly / daily) |

Cohorts appear as project-level segments and can be applied as segment overrides in any environment.

## Integration troubleshooting

| Symptom | Check |
|---|---|
| Analytics tool not receiving flag data | `enableAnalytics: true` in SDK; `identify()` called before evaluation; integration API key correct |
| Datadog events missing | Datadog API key and site configured; Flagsmith can reach Datadog ingest endpoint |
| Slack messages not appearing | Flagsmith bot has permission to post in target channel; correct environments selected |
| Amplitude cohort not appearing as segment | Amplitude destination configured with Flagsmith as destination; sync has completed at least one run |
