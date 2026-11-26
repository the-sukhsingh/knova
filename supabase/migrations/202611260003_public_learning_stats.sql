create or replace function public.get_public_lesson_stats()
returns table (
  lesson_id uuid,
  helpful_percent integer,
  edit_count integer,
  feedback_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    l.id,
    case when count(distinct f.id) = 0 then 0
      else round(100.0 * count(distinct f.id) filter (where f.rating = 1) / count(distinct f.id))::integer
    end,
    greatest(count(distinct r.id) filter (where r.status = 'approved'::public.revision_status) - 1, 0)::integer,
    count(distinct f.id)::integer
  from public.lessons l
  left join public.feedback f on f.lesson_id = l.id
  left join public.lesson_revisions r on r.lesson_id = l.id
  where l.active_revision_id is not null
  group by l.id;
$$;

revoke all on function public.get_public_lesson_stats() from public;
grant execute on function public.get_public_lesson_stats() to anon, authenticated;
