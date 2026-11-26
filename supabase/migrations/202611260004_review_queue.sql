drop policy if exists "approved revisions are readable" on public.lesson_revisions;
create policy "published revisions are readable" on public.lesson_revisions
  for select to anon, authenticated using (
    status = 'approved' and exists (
      select 1 from public.lessons l where l.active_revision_id = id
    )
  );

create or replace function public.get_revision_review_queue()
returns table (
  revision_id uuid,
  lesson_slug text,
  lesson_title text,
  author_name text,
  author_avatar text,
  suggestion_type text,
  suggestion_note text,
  submitted_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_reviewer() then
    raise exception 'Reviewer access required' using errcode = '42501';
  end if;

  return query
  select r.id, l.slug, l.title,
    coalesce(p.display_name, 'Learner'), p.avatar_url,
    coalesce(r.content ->> 'suggestion_type', 'Suggested edit'),
    coalesce(r.content ->> 'note', ''), r.submitted_at
  from public.lesson_revisions r
  join public.lessons l on l.id = r.lesson_id
  left join public.profiles p on p.id = r.author_id
  where r.status = 'submitted'
  order by r.submitted_at asc nulls last;
end;
$$;

create or replace function public.review_lesson_suggestion(
  p_revision_id uuid,
  p_decision text,
  p_review_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  suggestion_author uuid;
begin
  if current_user_id is null or not public.is_reviewer() then
    raise exception 'Reviewer access required' using errcode = '42501';
  end if;
  if p_decision not in ('accepted', 'rejected') then
    raise exception 'Decision must be accepted or rejected' using errcode = '22023';
  end if;
  if char_length(coalesce(p_review_note, '')) > 800 then
    raise exception 'Review note is too long' using errcode = '22023';
  end if;

  update public.lesson_revisions
  set status = case when p_decision = 'accepted' then 'approved'::public.revision_status else 'rejected'::public.revision_status end,
      review_note = nullif(trim(p_review_note), ''),
      reviewed_by = current_user_id,
      approved_at = case when p_decision = 'accepted' then now() else null end
  where id = p_revision_id and status = 'submitted'
  returning author_id into suggestion_author;

  if not found then
    raise exception 'Suggestion was already reviewed or no longer exists' using errcode = '22023';
  end if;

  if p_decision = 'accepted' and suggestion_author is not null then
    insert into public.reputation_events (user_id, revision_id, reason, points)
    values (suggestion_author, p_revision_id, 'suggestion_accepted', 15);
  end if;
  insert into public.reputation_events (user_id, revision_id, reason, points)
  values (current_user_id, p_revision_id, 'suggestion_reviewed', 5);
end;
$$;

revoke all on function public.get_revision_review_queue() from public, anon;
revoke all on function public.review_lesson_suggestion(uuid, text, text) from public, anon;
grant execute on function public.get_revision_review_queue() to authenticated;
grant execute on function public.review_lesson_suggestion(uuid, text, text) to authenticated;
