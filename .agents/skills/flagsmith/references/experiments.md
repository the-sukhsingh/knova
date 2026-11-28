# Flagsmith experimentation

> **Beta.** Confirm the deployment, plan, and SDK version support experimentation before implementing.

## Prerequisites

1. **Warehouse** — connect a supported warehouse (BigQuery, Snowflake, Redshift, etc.) to the environment.
2. **Multivariate feature** — control value + keyed variation options (key ≠ `control`; each option needs a unique key/label).
3. **Metric** — select aggregation (`occurrence` / `count` / `sum` / `mean`), event name (case-sensitive), and direction (higher or lower is better).
4. **Experiment** — set hypothesis, feature, rollout %, variation splits, and primary metric. Variation weights + control = 100% exactly.
5. **Start** — dashboard wizard handles start for UI-created experiments. API/CLI may need a separate start call. Starting **locks** the flag config — do not add options or change splits while running.

## Variation split arithmetic

Control % = 100 − Σ(variation %s). Example: variant A 25% + variant B 25% → control 50%. Assignment is deterministic per hash(identity ID + flag name); buckets do not change mid-experiment.

## SDK minimum versions

| SDK | Min version for experiments |
|---|---|
| JS/React `@flagsmith/flagsmith` | 12.4.0 |
| Node.js `@flagsmith/nodejs` | 9.1.0 |
| Python `flagsmith` | 6.3.0 |
| Java | 8.2.0 |
| Go | v5.3.0 |
| Flutter | 6.2.0 |

## Instrumentation

Use the **same identity** for evaluation, exposure, and conversion. Enable events and flush before process exit.

```javascript
await flagsmith.init({ environmentID: 'CLIENT_KEY', enableEvents: true });
await flagsmith.identify('user-42');

const flag = flagsmith.getExperimentFlag('checkout_button'); // records exposure
renderButton(flag.value); // flag.value is the variation key string

button.addEventListener('click', () => {
  flagsmith.trackEvent('purchase', { value: 99.5 }); // after the actual conversion
});

await flagsmith.flushEvents(); // before process / request exits
```

React: `useExperiment(name)` records exposure when its component renders. If evaluation and display are separate, use normal flag retrieval and explicitly record exposure only at display time, for enrolled identities only.

```python
from flagsmith.analytics import EventProcessorConfig

client = Flagsmith(
    environment_key=os.environ['FLAGSMITH_SERVER_KEY'],
    enable_analytics=True,
    event_processor_config=EventProcessorConfig(max_buffer_items=1),  # flush immediately
)
flags = client.get_identity_flags('user-42', traits={'plan': 'pro'})
variant = flags.get_feature_value('checkout_button')
client.track_event('user-42', 'purchase', {'value': 99.5})
```

## Event flushing

Always call `flushEvents()` (JS/Node) or the SDK equivalent before:
- Server response returns (SSR, server action)
- Serverless function exits
- Script / batch job completes

Event ingestion URL for local Compose: `http://localhost:8000/api/`.

## Results and troubleshooting

Minimum refresh interval: **once every 5 minutes** — do not poll faster.

| Symptom | Check |
|---|---|
| No exposures | Warehouse connected; `enableEvents: true`; consistent identity; `flushEvents()` called |
| No conversions | Exact event-name casing; same identity as exposure; event sent *after* exposure |
| Numeric aggregation wrong | Event `value` is numeric; metric aggregation is `sum` or `mean` |
| Stale results | Lag behind events by warehouse sync interval — wait for next refresh |
| Config changed mid-experiment | Stop experiment before changing flag config; restart cleanly |

Enable SDK debug logging and inspect the exposure/results views in the dashboard for deeper diagnostics.

## Statistical significance

Flagsmith's experiment results view shows whether the difference between variants is statistically significant. Key concepts:

| Term | Meaning |
|---|---|
| **p-value** | Probability the observed difference occurred by chance; p < 0.05 is a common significance threshold |
| **Confidence interval** | Range within which the true effect likely falls; wider = less data |
| **Minimum detectable effect (MDE)** | Smallest improvement worth detecting; smaller MDE needs a larger sample |
| **Sample size** | More users → narrower confidence intervals → earlier significance |

**Rules of thumb:**
- Do not stop an experiment early because it *looks* significant — results fluctuate early (peeking problem).
- Do not extend an experiment indefinitely after reaching the planned sample size.
- Confirm the rollout percentage is large enough to reach significance within your expected timeline.
- One primary metric per experiment; treat secondary metrics as exploratory only.
