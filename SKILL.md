---
name: commonroom-flagsmith-experiments
description: Set up, instrument, or review Flagsmith feature experiments for Commonroom lesson variants and reader outcomes. Use when work involves Flagsmith flags, experiment metrics, SDK events, rollouts, or experiment analysis in this repository.
---

# Commonroom Flagsmith experiments

Use this skill for experiments that compare approved lesson explanations or learning flows in Commonroom. Keep a safe fallback when Flagsmith is unavailable. Reader feedback informs editorial review; it must never publish a revision or increase exposure by itself.

## Understand the experiment

Before changing configuration or instrumentation, identify:

- The product question, hypothesis, and one primary success metric.
- The exact UI/content boundary being varied and its current code path.
- The event that means the learner reached the outcome, and the event name used by the Flagsmith metric.
- How the reader is identified. Keep the same identity for exposure and conversion events. This app uses the Supabase user ID when signed in and a stable browser ID otherwise.
- The intended audience, allocation, and fallback if no assignment is available.

Prefer comprehension outcomes (such as `comprehension_passed`) as the primary metric. `feedback_submitted` is useful diagnostic context, not proof that a variant teaches better. Do not choose multiple competing primary metrics after seeing results.

## Work in this repository

- SDK initialization and identity are in `src/lib/flagsmith-client.ts`.
- Published lessons, aggregate feedback stats, and the weekly leaderboard are loaded through `src/lib/learning.data.functions.ts`; the ordered SQL migrations under `supabase/migrations/` define the data and policies.
- Reader suggestions are reviewed through the reviewer-only `/review` desk. A reviewer must edit and publish a complete valid lesson revision; never publish the suggestion note itself as lesson content. The publish RPC preserves source links, switches the active revision atomically, and records reputation.
- Leaderboard participation is opt-in via `/profile`. When opted in, the public board shows the chosen display name and Google avatar; lesson credit falls back to “Community contributor” when the author opts out. The database prevents self-review and self-awarded reviewer points.
- The lesson reader obtains the cache lesson's experiment assignment in `src/routes/lessons.$slug.tsx` using `getExperimentFlag('cache_invalidation_variant')`. This call records exposure, so make it only when the experiment lesson is actually rendered and after identity has been set.
- The current event names are `comprehension_passed`, `comprehension_needs_help`, and `feedback_submitted`. Keep metric definitions exactly aligned with the case-sensitive event name sent by the SDK.
- Keep a useful control explanation available if configuration, assignment, or network access fails. Avoid flashing incorrect content while an assignment loads.
- Treat learner proposals as private drafts until a reviewer approves them. Do not auto-merge or publish based on votes, feedback percentages, or experiment outcomes.
- Keep the public client environment key in `.env.local`; never add Flagsmith management keys, Supabase service-role keys, CLI credentials, or `.env` files to source control.

## Configure or start an experiment

Use the current official [Flagsmith coding-agent experiment guide](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent) and [run an experiment guide](https://docs.flagsmith.com/experimentation/run-an-experiment) for CLI and SDK syntax; experimentation is a beta feature and command/API details can change.

1. Inspect `flagsmith --version`. If the CLI is missing or older than v2, explain the supported install choices and ask before installing software. Never request or print a management API key; the user should authenticate through the CLI using the official method.
2. Ask which Flagsmith project and environment to use if they are not already established. Do not infer Production. Bind the repository only after the target is clear. Keep CLI-local credentials/config out of commits.
3. Confirm the chosen environment has an experiment warehouse before creating an experiment. If not, explain that experiment reporting cannot run and stop before creating partial experiment resources.
4. Inspect existing flags, variants, metrics, and experiments before creating anything. Reuse an existing matching metric where appropriate. Give every experiment variant a key; ensure the code uses the corresponding variant values.
5. Present a concise plan with flag name, control and variant content, audience/allocation, primary metric/event, and expected code changes. Ask the user to confirm before creating/updating remote flags, metrics, experiments, or starting/rolling out an experiment.
6. After confirmation, make only the reviewed changes. Instrument exposure after identity assignment and at the actual variation boundary; record conversion when the defined outcome occurs. Do not send the same event repeatedly from rerenders.
7. Before starting rollout, show the final configuration and code diff, including the fallback and event names. Get confirmation to start if the user has not already clearly authorized the rollout.
8. Once running, explain how to inspect exposures, conversions, and results in the Flagsmith dashboard. Do not declare a winner from a handful of responses or without considering sample size and experiment duration. Keep editorial review as a separate approval step.

## Commonroom defaults

- Candidate flag: `cache_invalidation_variant`
- Candidate variants: `control`, `campus_map`
- Candidate outcomes: `comprehension_passed`, `comprehension_needs_help`
- Diagnostic signal: `feedback_submitted`
- Fallback: curated default lesson content

These are repository conventions, not a claim that a live Flagsmith project already contains the flag or experiment. Confirm live configuration before relying on it.
