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
    where t.points > 0
  )
  select position, display_name, avatar_url, points, accepted_suggestions, reviews_completed
  from ranked order by position limit 5;
$$;

revoke all on function public.get_public_contributor_leaderboard() from public;
grant execute on function public.get_public_contributor_leaderboard() to anon, authenticated;
