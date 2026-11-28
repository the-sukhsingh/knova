# Knova

Course notes that get clearer every time someone reads them. Knova is a free library of university chapters (currently Advanced Microprocessor: 8085, 8086, peripherals, 8051). Any reader can rewrite a confusing paragraph. Admins review each rewrite, Flagsmith rolls it out to a share of readers, and an experiment measures whether it actually helps people learn.

Built for Toggle Wars, the Flagsmith Experimentation Hackathon:

- **Track 01, Test Something Real**: the `explanation_variant` A/B test below.
- **Track 04, Flagsmith Agent Skills**: [`.agents/skills/flagsmith`](.agents/skills/flagsmith/SKILL.md).

Public URL (planned): https://knova.sukhjitsingh.tech

## The experiment

| | |
|---|---|
| Hypothesis | Readers who see the community rewrite of the 8085 opening paragraph pass the chapter’s first quick check more often than readers who see the original. |
| Flag | Multivariate `explanation_variant`: `original` (control) and `reader_rewrite`, split 50/50 |
| Where | `/lessons/architecture-and-registers` (`src/routes/lessons.$slug.tsx`) |
| Metric | `comprehension_passed`, fired on the reader’s first quick-check answer (`src/tensorium/components/interactive/self-check.tsx`); `comprehension_needs_help` otherwise. Secondary: `feedback_submitted` |
| Identity | Signed-in Supabase user ID, or a stable anonymous browser ID |

### Simulated traffic

The rules allow simulated users. `scripts/simulate-traffic.mjs` (seed `20261126`) generates 2,412 readers over the hackathon window. Each reader is bucketed with the same hash the app uses, then answers the quick check.

```sh
node scripts/simulate-traffic.mjs          # writes src/data/simulated-traffic.json
node scripts/simulate-traffic.mjs --send   # also replays every reader into Flagsmith
                                           # (needs FLAGSMITH_SERVER_ENVIRONMENT_KEY)
node scripts/dev-sim.mjs                   # dev server on :3100 serving the simulated data
```

Result of the seeded run: original 512/1,207 = 42.4%, rewrite 557/1,205 = 46.2%, 97% chance that the rewrite wins (Beta posteriors, uniform prior). The admin panel's **Experiments** view shows these numbers and ships the winner through the same flag. The simulated data is only served when `KNOVA_SIMULATION=1` outside production.

## Other Flagsmith use

- `community_edit_submission` and `community_edit_rollout` gate submissions and serving.
- `community_edit_policy` (JSON) holds the rollout thresholds: minimum votes, minimum helpful share, maximum audience.
- `autonomous_patch_rollout` lets well-rated rewrites grow and poor ones pause without an admin.
- Admins can pin a trial patch’s audience by hand (`content_edit_rollout_overrides`).

## Stack

TanStack Start, React, TypeScript, Tailwind CSS, Supabase (Auth, Postgres), Flagsmith JavaScript SDK, KaTeX.

## Run locally

```sh
npm install
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm run dev
```

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase project |
| `SUPABASE_SECRET_KEY` | Server-only, for rollout overrides and exposures |
| `VITE_FLAGSMITH_ENVIRONMENT_ID` | Flagsmith client environment key |
| `FLAGSMITH_SERVER_ENVIRONMENT_KEY` | Flagsmith server environment key |

Apply `supabase/migrations/` in filename order.

## Demo video

`demo-video/` is a separate, reproducible film project (guizang product video skill). See `demo-video/DIRECTION.md`. Narration uses Sarvam TTS with `SARVAM_API_KEY` from `.env`.

```sh
cd demo-video && npm install
node capture/capture.mjs     # records the running app with simulated traffic
node voiceover.mjs && node make-plan.mjs && python score.py && node bed.mjs
python ../.agents/skills/guizang-product-video-skill/scripts/mix_audio.py plan.json
node build.mjs && node render.mjs --audio assets/master.wav --output renders/knova-demo.mp4
```
