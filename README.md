# Commonroom · Open Study Commons

Commonroom is a collaborative learning library for university students. Readers learn from sourced field notes, check their understanding, leave feedback, and propose clearer explanations or illustrations. Editors review changes before they become a published lesson. Flagsmith can safely compare lesson variants and progressively expose approved content; reader sentiment is a signal for review, never an automatic publish switch.

This is a Toggle Wars hackathon MVP, with a strong fit for the Flagsmith track and the learning/education track.

## Stack

- TanStack Start + React + TypeScript
- Tailwind CSS, shadcn/ui setup, and Lucide icons
- Supabase Auth (Google OAuth), Postgres, and Storage
- Flagsmith JavaScript SDK for feature flags and experiment events

## Run locally

```sh
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` in place of `cp`.

Set these values in `.env.local`:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anon key |
| `VITE_FLAGSMITH_ENVIRONMENT_ID` | Flagsmith client environment key |

Without service credentials, the library remains browsable. Feedback and suggestions are stored locally in the browser demo and are clearly labelled as such. Google sign-in, database writes, and live experiment assignments require configured services.

## Supabase setup

1. Create a Supabase project and apply the SQL files in `supabase/migrations/` in filename order (using the Supabase CLI or SQL editor).
2. Enable Google under **Authentication → Sign In / Providers**. Add the Supabase callback URL to the Google OAuth client and configure allowed redirect URLs for the local and deployed app URLs (including app paths such as `/profile` and `/review`).
3. Copy the Project URL and publishable key into `.env.local`.
4. Start the app and use **Continue with Google**. Proposal and feedback RPCs require a signed-in user; row-level security remains enabled.

## Flagsmith experiment setup

The reader calls `getExperimentFlag('cache_invalidation_variant')` only after Flagsmith is initialized and the reader identity is identified. Configure this experiment/flag in the Flagsmith Development environment:

- Flag: `cache_invalidation_variant`
- Variations: `control` and `campus_map` (give each variation a key)
- Conversion events: `comprehension_passed`, `comprehension_needs_help`, and `feedback_submitted`
- Event identity: use the signed-in Supabase user ID when available; otherwise the browser's stable anonymous ID

Flagsmith experimentation requires event collection and a connected experiment warehouse. Create the flag, metric, and experiment in the dashboard or with the Flagsmith CLI. Do not start a live experiment until the metric names, sample content, audience, and rollout have been reviewed. If the experiment is not configured, the reader uses its default explanation and the experiment panel says it is a preview.

## Database model

The migrations define profiles, courses, lessons, lesson revisions, source links, reader feedback, reading events, reputation events, RLS policies, reviewer helpers, public lesson statistics, and authenticated RPCs for proposals and editorial review. Published lesson content and the weekly leaderboard load from Supabase; starter content is the fallback when the database is unavailable.

After a reviewer has signed in once, a project owner can grant reviewer access from the Supabase SQL editor:

```sql
update public.profiles set role = 'reviewer' where id = '<reviewer-auth-user-uuid>';
```

Learners can set a display name and opt in to the weekly leaderboard on `/profile`; participation is off by default. If someone opts out, their published lessons use the attribution “Community contributor.” Reviewers cannot review their own suggestions. Reviewers use `/review` to decline a suggestion or edit the full lesson sections and publish a new revision. The submitted note is never published directly; the reviewer checks and edits the full JSON lesson copy first. Accepted contributions earn contributor points, completed reviews earn reviewer points, and the public leaderboard shows opted-in reputation activity from the last seven days. A publish keeps the prior revision’s source links.

## Architecture artifacts

- [HLD/LLD diagram source](./toggle-wars-learning-platform.excalidraw)
- [Diagram preview](./toggle-wars-learning-platform.png)
- [Flagsmith experiment skill](./SKILL.md)

## Useful commands

```sh
npm run dev       # local development server
npm run build     # production build
npm run preview   # preview the production build
```
