drop function public.get_revision_review_queue();
create function public.get_revision_review_queue()
returns table (
  revision_id uuid,
  lesson_slug text,
  lesson_title text,
  author_name text,
  author_avatar text,
  suggestion_type text,
  suggestion_note text,
  submitted_at timestamptz,
  active_content jsonb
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
    coalesce(r.content ->> 'note', ''), r.submitted_at,
    active_revision.content
  from public.lesson_revisions r
  join public.lessons l on l.id = r.lesson_id
  left join public.profiles p on p.id = r.author_id
  left join public.lesson_revisions active_revision on active_revision.id = l.active_revision_id
  where r.status = 'submitted'
  order by r.submitted_at asc nulls last;
end;
$$;

drop function public.review_lesson_suggestion(uuid, text, text);
create function public.review_lesson_suggestion(
  p_revision_id uuid,
  p_decision text,
  p_review_note text,
  p_published_content jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  suggestion_author uuid;
  target_lesson_id uuid;
  previous_active_revision uuid;
  next_version integer;
  published_revision uuid;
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
  if p_decision = 'accepted' then
    if p_published_content is null or coalesce(jsonb_typeof(p_published_content -> 'sections'), '') <> 'array' then
      raise exception 'A complete lesson with valid sections is required to publish' using errcode = '22023';
    end if;
    if jsonb_array_length(p_published_content -> 'sections') = 0 or exists (
      select 1 from jsonb_array_elements(p_published_content -> 'sections') as item(section)
      where jsonb_typeof(item.section) <> 'object'
        or jsonb_typeof(item.section -> 'kind') is distinct from 'string'
        or coalesce(item.section ->> 'kind', '') not in ('paragraph', 'heading', 'callout', 'quiz')
        or (item.section ->> 'kind' = 'quiz' and (jsonb_typeof(item.section -> 'prompt') is distinct from 'string' or nullif(item.section ->> 'prompt', '') is null or jsonb_typeof(item.section -> 'answer') is distinct from 'string' or nullif(item.section ->> 'answer', '') is null))
        or (item.section ->> 'kind' <> 'quiz' and (jsonb_typeof(item.section -> 'text') is distinct from 'string' or nullif(item.section ->> 'text', '') is null))
    ) then
      raise exception 'A complete lesson with valid sections is required to publish' using errcode = '22023';
    end if;
  end if;

  select r.author_id, r.lesson_id, l.active_revision_id
    into suggestion_author, target_lesson_id, previous_active_revision
  from public.lesson_revisions r
  join public.lessons l on l.id = r.lesson_id
  where r.id = p_revision_id and r.status = 'submitted'
  for update of r, l;
  if not found then
    raise exception 'Suggestion was already reviewed or no longer exists' using errcode = '22023';
  end if;

  update public.lesson_revisions
  set status = case when p_decision = 'accepted' then 'approved'::public.revision_status else 'rejected'::public.revision_status end,
      review_note = nullif(trim(p_review_note), ''),
      reviewed_by = current_user_id,
      approved_at = case when p_decision = 'accepted' then now() else null end
  where id = p_revision_id;

  if p_decision = 'accepted' then
    select coalesce(max(version), 0) + 1 into next_version
    from public.lesson_revisions where lesson_id = target_lesson_id;
    insert into public.lesson_revisions (lesson_id, author_id, version, content, status, reviewed_by, submitted_at, approved_at)
    values (target_lesson_id, suggestion_author, next_version, p_published_content, 'approved', current_user_id, now(), now())
    returning id into published_revision;

    if previous_active_revision is not null then
      insert into public.sources (revision_id, label, source_type, url, position)
      select published_revision, label, source_type, url, position
      from public.sources where revision_id = previous_active_revision;
    end if;
    update public.lessons set active_revision_id = published_revision, updated_at = now()
    where id = target_lesson_id;

    if suggestion_author is not null then
      insert into public.reputation_events (user_id, revision_id, reason, points)
      values (suggestion_author, published_revision, 'suggestion_accepted', 15);
    end if;
  end if;

  insert into public.reputation_events (user_id, revision_id, reason, points)
  values (current_user_id, p_revision_id, 'suggestion_reviewed', 5);
end;
$$;

revoke all on function public.get_revision_review_queue() from public, anon;
revoke all on function public.review_lesson_suggestion(uuid, text, text, jsonb) from public, anon;
grant execute on function public.get_revision_review_queue() to authenticated;
grant execute on function public.review_lesson_suggestion(uuid, text, text, jsonb) to authenticated;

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
  select l.id,
    case when count(distinct f.id) = 0 then 0
      else round(100.0 * count(distinct f.id) filter (where f.rating = 1) / count(distinct f.id))::integer
    end,
    greatest(count(distinct r.id) filter (
      where r.status = 'approved'::public.revision_status and not (r.content ? 'suggestion_type')
    ) - 1, 0)::integer,
    count(distinct f.id)::integer
  from public.lessons l
  left join public.feedback f on f.lesson_id = l.id
  left join public.lesson_revisions r on r.lesson_id = l.id
  where l.active_revision_id is not null
  group by l.id;
$$;

revoke all on function public.get_public_lesson_stats() from public;
grant execute on function public.get_public_lesson_stats() to anon, authenticated;
