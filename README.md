# Toggle Wars Learning Platform

A collaborative learning site where students read curated lessons, suggest revisions, add illustrations, and help improve explanations through feedback.

## Architecture

- [HLD and LLD (editable Excalidraw)](./toggle-wars-learning-platform.excalidraw)
- [Architecture preview](./toggle-wars-learning-platform.png)

## Planned stack

- TanStack Start, React, Tailwind CSS, and shadcn/ui
- Supabase Auth with Google OAuth, Postgres, Row Level Security, and Storage
- Flagsmith for lesson variants, staged exposure, and experimentation

## MVP direction

Start with a small set of curated lessons and one experiment per lesson. Readers can submit feedback and propose revisions. A moderator reviews each immutable revision before it becomes eligible for a staged Flagsmith rollout. Feedback and comprehension events inform the decision; they never publish content automatically.

The first hackathon experiment should compare a lesson revision with a stable control and measure comprehension-check pass rate. Helpful feedback and lesson completion can be supporting metrics.

## Status

Architecture is captured. Application scaffolding and the Flagsmith workflow skill are next.
