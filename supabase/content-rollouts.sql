-- Apply after the existing migrations. Live application/advisor checks are pending a connected project.
begin;
create table public.content_edits (
  id uuid primary key default gen_random_uuid(),
  lesson_slug text not null check (lesson_slug ~ '^[a-z0-9-]{1,80}$'),
  base_version text not null check (char_length(base_version) <= 100),
  block_key text not null check (char_length(block_key) <= 100),
  kind text not null check (kind in ('paragraph', 'illustration')),
  original text not null check (char_length(original) between 1 and 20000),
  replacement text not null check (char_length(replacement) between 1 and 20000),
  author_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'submitted' check (status in ('submitted','trial','published','paused','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index content_edits_lookup on public.content_edits(lesson_slug, base_version, status);
create index content_edits_author on public.content_edits(author_id);
create index content_edits_reviewer on public.content_edits(reviewed_by);
create index content_edits_review_status on public.content_edits(status,created_at desc);
create unique index one_live_edit_per_block on public.content_edits(lesson_slug, base_version, block_key) where status in ('trial','published');
create table public.content_edit_exposures (
  edit_id uuid not null references public.content_edits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  served_at timestamptz not null default now(),
  primary key(edit_id, user_id)
);
create index content_exposures_user on public.content_edit_exposures(user_id);
create table public.content_edit_feedback (
  edit_id uuid not null references public.content_edits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating in (-1,1)),
  created_at timestamptz not null default now(),
  primary key(edit_id, user_id),
  foreign key(edit_id, user_id) references public.content_edit_exposures(edit_id,user_id) on delete cascade
);
create index content_feedback_user on public.content_edit_feedback(user_id);
alter table public.content_edits enable row level security;
alter table public.content_edit_exposures enable row level security;
alter table public.content_edit_feedback enable row level security;
revoke all on public.content_edits, public.content_edit_exposures, public.content_edit_feedback from anon, authenticated;
grant select on public.content_edits, public.content_edit_feedback to authenticated;
grant all on public.content_edits, public.content_edit_exposures, public.content_edit_feedback to service_role;
create policy content_edits_private on public.content_edits for select to authenticated using (author_id = (select auth.uid()) or (select public.is_reviewer()));
create policy content_votes_reviewers on public.content_edit_feedback for select to authenticated using ((select public.is_reviewer()));

create function public.review_content_edit(p_id uuid, p_decision text, p_replacement text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare item public.content_edits; reviewer uuid := auth.uid();
begin
  if reviewer is null or not public.is_reviewer() then raise exception 'Reviewer required' using errcode='42501'; end if;
  if p_decision not in ('trial','paused','rejected') then raise exception 'Invalid decision'; end if;
  select * into item from public.content_edits where id=p_id for update;
  if not found then raise exception 'Edit not found'; end if;
  if item.author_id = reviewer then raise exception 'Cannot review your own edit' using errcode='42501'; end if;
  if p_decision='trial' and item.status not in ('submitted','paused') then raise exception 'Edit already reviewed'; end if;
  if p_decision='paused' and item.status not in ('trial','published') then raise exception 'Edit not live'; end if;
  if p_decision='rejected' and item.status <> 'submitted' then raise exception 'Edit already reviewed'; end if;
  if p_decision='trial' then
    if item.status='paused' and p_replacement is distinct from item.replacement then raise exception 'Changed content requires a new suggestion and fresh feedback'; end if;
    if p_replacement is null or char_length(trim(p_replacement)) not between 1 and 20000 then raise exception 'Replacement required'; end if;
    perform pg_advisory_xact_lock(hashtext(item.lesson_slug || item.base_version || item.block_key));
    -- Never silently overwrite another approved edit on the same base block.
    if exists(select 1 from public.content_edits where lesson_slug=item.lesson_slug and base_version=item.base_version and block_key=item.block_key and id<>item.id and status in ('trial','published')) then raise exception 'Pause the existing edit first'; end if;
  end if;
  update public.content_edits set status=p_decision, replacement=case when p_decision='trial' then trim(p_replacement) else replacement end, reviewed_by=reviewer, reviewed_at=now() where id=p_id;
  if p_decision='trial' and item.status='submitted' then
    insert into public.reputation_events(user_id,reason,points) values(item.author_id,'suggestion_accepted',15),(reviewer,'suggestion_reviewed',5);
  end if;
end; $$;
revoke all on function public.review_content_edit(uuid,text,text) from public,anon;
grant execute on function public.review_content_edit(uuid,text,text) to authenticated;

create function public.content_edit_counts(p_ids uuid[])
returns table(edit_id uuid, positive bigint, negative bigint)
language sql stable security invoker set search_path='' as $$
  select e.id, count(f.rating) filter(where f.rating=1), count(f.rating) filter(where f.rating=-1)
  from public.content_edits e left join public.content_edit_feedback f on f.edit_id=e.id
  where e.id=any(p_ids) group by e.id;
$$;
revoke all on function public.content_edit_counts(uuid[]) from public,anon,authenticated;
grant execute on function public.content_edit_counts(uuid[]) to service_role;

create function public.vote_content_edit(p_id uuid,p_rating smallint)
returns void language plpgsql security definer set search_path='' as $$
declare voter uuid := auth.uid(); item public.content_edits;
begin
  if voter is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if p_rating not in (-1,1) then raise exception 'Invalid rating'; end if;
  select * into item from public.content_edits where id=p_id for share;
  if not found or item.status not in ('trial','published') then raise exception 'Edit no longer live'; end if;
  if voter=item.author_id or voter=item.reviewed_by then raise exception 'Cannot vote on your own contribution' using errcode='42501'; end if;
  if not exists(select 1 from public.content_edit_exposures where edit_id=p_id and user_id=voter) then raise exception 'No edited-content exposure' using errcode='42501'; end if;
  insert into public.content_edit_feedback(edit_id,user_id,rating) values(p_id,voter,p_rating)
  on conflict(edit_id,user_id) do update set rating=excluded.rating;
end; $$;
revoke all on function public.vote_content_edit(uuid,smallint) from public,anon;
grant execute on function public.vote_content_edit(uuid,smallint) to authenticated;
commit;
