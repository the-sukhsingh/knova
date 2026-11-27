# Commonroom database and authentication

## Hosted project

The application is ready to connect, but a hosted Commonroom project has not yet
been created. The installed Supabase plugin must expose its project and SQL tools
before provisioning and database verification can be completed.

For a new Commonroom project:

1. Create the project through the Supabase plugin using the intended organization
   and region. Confirm any quoted infrastructure cost before provisioning.
2. Apply all files in `supabase/migrations` in filename order. They create the
   learning tables, seed lessons, profile trigger, row policies, public views,
   submission/review functions, and leaderboard settings. Do not apply them again
   to a database where they have already been installed.
   The portion trial feature also requires `supabase/content-rollouts.sql`;
   see `CONTENT_ROLLOUT.md` for its schema and Flagsmith setup.
3. Run the security advisors and verify the resulting tables and policies.
4. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_PUBLISHABLE_KEY` from that project. Keep server secret keys out of
   all `VITE_` variables. Restart Vite after changing environment variables.

## Auth settings

- Enable the Email provider and email/password sign-up.
- Keep email confirmation enabled; set the minimum password length to at least 8.
- Set the Site URL to `http://localhost:3000` for development.
- Add `http://localhost:3000/auth**` to permitted redirect URLs. Add the matching
  HTTPS URL for the production origin when deploying.
- Configure SMTP for production email delivery. Default development email limits
  apply until a mail provider is configured.
- Google remains an optional provider; configure its OAuth credentials separately.
- Use Supabase's default confirmation and recovery email templates for the PKCE
  callback. `/auth` exchanges the returned code and removes it from the URL.
  Open confirmation/reset links in the browser where the request was made.

## Application flows

- Every Sign in link opens `/auth` with a validated local return path.
- Sign-up asks for email, password, and confirmation. No password is stored in
  browser application storage or an application table.
- Sign-in uses `signInWithPassword` and the existing SSR cookie session.
- Forgotten passwords use `resetPasswordForEmail`; the recovery callback enables
  the new-password form only after a successful code exchange.
- Profiles are created by the existing `auth.users` trigger. New accounts receive
  the student role; email account metadata cannot assign reviewer access.
- Sign-out invalidates route data so protected actions refresh their auth state.

## Verification after provisioning

Use the plugin to verify the database before declaring setup complete:

```sql
select tablename, rowsecurity
from pg_tables where schemaname = 'public' order by tablename;

select count(*) as courses from public.courses;
select count(*) as lessons from public.lessons;

select trigger_name, event_object_schema, event_object_table
from information_schema.triggers
where trigger_name = 'on_auth_user_created';
```

Then exercise sign-up, confirmation, sign-in, profile creation, password recovery,
sign-out, rejected unauthenticated writes, and owner-only profile access with test
accounts. These live checks are pending until the project is connected.
