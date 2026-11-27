# How reader improvements reach the audience

## Flow

1. A signed-in reader selects text or an editable paragraph/illustration. The app
   sends the source version, stable block key, selected quote, and replacement.
2. The server reconstructs the original from the current lesson, checks the quote,
   and checks Flagsmith's `community_edit_submission` flag. The author and original
   text come from the server, not the request. A changed chapter rejects old drafts.
3. The suggestion is private to its author and reviewers. The editor desk shows
   the complete original and replacement. Reviewers cannot approve their own edits.
4. A reviewer can edit the proposed replacement and approve it for a reader trial.
   Approval awards contributor/reviewer points once. Nothing changes the original
   lesson or its active revision. Only one live improvement per base block is allowed.
5. On a chapter request, the server checks the authenticated identity's Flagsmith
   flags, then loads approved edits matching the exact current source version.
   Rejected, pending, paused, conflicting, and stale edits are never served.
6. Each reader gets a stable bucket per edit. Only eligible buckets receive the
   replacement. The response contains no hidden candidates. Anonymous readers get
   the original. Flagsmith targeting can enable/disable eligibility per identity
   or segment; app roles continue to be enforced by Supabase, not by flags.
7. A received improvement is labeled, can be toggled back to the original, and has
   its own helpfulness controls. Whole-lesson feedback remains separate.

## Feedback and audience growth

The default audience starts at 10%. It becomes 25% after 20 independent votes,
50% after 60, and 100% after 120, provided at least 80% are helpful. A lower helpful
ratio returns the audience to the initial 10%. At least 10 votes with fewer than
50% helpful automatically reduce delivery to zero. Reviewers can pause an edit
regardless of its score.

The server calculates the audience from the current vote counts on each request.
Growth does not write to the Flagsmith management API or mutate segment rules.
Flagsmith controls eligibility, kill switches, and a maximum audience cap. Changes
take effect on the next chapter load; a page already open retains its rendered text.

A database exposure row is required before voting. A user has one mutable vote per
edit, and cannot vote on their own contribution or review. Votes on original-only
responses and repeated vote requests cannot inflate the totals. Exposure means the
server delivered the replacement; it is not a claim that the reader scrolled to it.

Pausing and resuming unchanged content preserves its feedback. A changed approved
replacement requires a new suggestion, review, identity, and fresh feedback.

## Flagsmith setup

Create these flags in the server SDK environment:

| Flag | Default | Purpose |
| --- | --- | --- |
| `community_edit_submission` | Off | Allow signed-in readers to propose portions |
| `community_edit_rollout` | Off | Serve approved improvements to eligible identities |
| `community_edit_policy` | Enabled, JSON below | Audience cap and promotion thresholds |

```json
{"maxPercent":100,"minimumVotes":20,"minimumHelpful":0.8}
```

Keep the policy global for consistent thresholds. Identity/segment overrides of the
boolean rollout flag select eligible readers. The policy parser clamps malformed
or unsafe numbers; missing keys use conservative defaults. Missing environment
keys, failed flag evaluation, and database errors fall back to original content.
Disable `community_edit_rollout` for a global stop, or set `maxPercent` to zero.

The server uses request-local SDK instances, authenticated UUID identities, and a
3-second network timeout. It does not use the shared browser SDK or cached flags
to make delivery decisions. Do not send passwords, emails, or editable role claims
to Flagsmith.

## Database setup and pending verification

Apply `supabase/content-rollouts.sql` after the existing migrations on the connected
project. It adds RLS-protected edits, exposures, feedback, reviewer decisions, and
aggregate vote counts. It is a schema script, not an applied migration. The local
Supabase CLI could not generate a migration because its Windows binary package was
unavailable. Generate a migration from this script using a working CLI before
deploying through a migration pipeline.

Set `SUPABASE_SECRET_KEY` (a server-only secret/service role key) and
`FLAGSMITH_SERVER_ENVIRONMENT_KEY`. Never place either in a `VITE_` variable. The
privileged client reads candidates and records server-decided exposures; user
clients cannot insert exposures or read other readers' private suggestions.

Live SQL queries, RLS tests, security advisors, and actual Flagsmith identity
targeting remain pending until Supabase and Flagsmith credentials are connected.
Verify: non-reviewer/own-edit approval rejection, trial/control separation,
unexposed/self-vote rejection, idempotent voting, stale-source rejection, rollout
growth/caps, pause/resume, and outage fallback before enabling the flags.

Run `npm run test:rollouts` for the local policy and SDK-isolation checks. The SDK
test uses mocked API responses, not a live Flagsmith environment.

Legacy whole-lesson reviews remain an explicit editor publishing workflow. They
are not enrolled in portion trials. The reader now respects a published full-lesson
revision instead of always rendering the bundled microprocessor document.
