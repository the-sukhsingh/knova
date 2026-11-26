alter table public.profiles
  add column leaderboard_opt_in boolean not null default false;

grant update (display_name, leaderboard_opt_in) on public.profiles to authenticated;

create or replace function public.get_public_contributor_leaderboard()
returns table (
  rank_position integer,
  display_name text,
  avatar_url text,
  points bigint,
  accepted_suggestions bigint,
  reviews_completed bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select e.user_id,
      sum(e.points)::bigint as points,
      count(*) filter (where e.reason = 'suggestion_accepted')::bigint as accepted_suggestions,
      count(*) filter (where e.reason = 'suggestion_reviewed')::bigint as reviews_completed
    from public.reputation_events e
    where e.created_at >= now() - interval '7 days'
    group by e.user_id
  ), ranked as (
    select p.display_name, p.avatar_url, t.points, t.accepted_suggestions, t.reviews_completed,
      row_number() over (order by t.points desc, t.accepted_suggestions desc, p.display_name asc)::integer as position
    from totals t join public.profiles p on p.id = t.user_id
    where t.points > 0 and p.leaderboard_opt_in = true
  )
  select position, display_name, avatar_url, points, accepted_suggestions, reviews_completed
  from ranked order by position limit 5;
$$;

create or replace function public.get_public_lesson_credits()
returns table (
  lesson_id uuid,
  contributor_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, case when p.leaderboard_opt_in then p.display_name else 'Community contributor' end
  from public.lessons l
  left join public.lesson_revisions r on r.id = l.active_revision_id
  left join public.profiles p on p.id = r.author_id
  where l.active_revision_id is not null;
$$;

revoke all on function public.get_public_contributor_leaderboard() from public;
grant execute on function public.get_public_contributor_leaderboard() to anon, authenticated;
revoke all on function public.get_public_lesson_credits() from public;
grant execute on function public.get_public_lesson_credits() to anon, authenticated;
