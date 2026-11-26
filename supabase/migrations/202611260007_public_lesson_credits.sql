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
  select l.id, coalesce(p.display_name, 'Commonroom editors')
  from public.lessons l
  left join public.lesson_revisions r on r.id = l.active_revision_id
  left join public.profiles p on p.id = r.author_id
  where l.active_revision_id is not null;
$$;

revoke all on function public.get_public_lesson_credits() from public;
grant execute on function public.get_public_lesson_credits() to anon, authenticated;
