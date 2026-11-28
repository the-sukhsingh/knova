-- Manual rollout percentage per patch, set by admins from the admin panel.
-- When no row exists the audience is computed from reader feedback.
-- Only the service role reads or writes this table; the server checks is_admin() first.
begin;
create table if not exists public.content_edit_rollout_overrides (
  edit_id uuid primary key references public.content_edits(id) on delete cascade,
  percent numeric(5,2) not null check (percent between 0 and 100),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.content_edit_rollout_overrides enable row level security;
revoke all on public.content_edit_rollout_overrides from anon, authenticated;
grant all on public.content_edit_rollout_overrides to service_role;
commit;
