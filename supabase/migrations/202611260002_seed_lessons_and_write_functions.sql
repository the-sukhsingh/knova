insert into public.courses (id, slug, title, summary) values
  ('20000000-0000-4000-8000-000000000014', 'web-systems', 'Web systems', 'The moving parts behind a responsive web application.'),
  ('20000000-0000-4000-8000-000000000015', 'databases', 'Databases', 'Practical foundations for storing and finding information.'),
  ('20000000-0000-4000-8000-000000000016', 'distributed-systems', 'Distributed systems', 'Reasoning about data and work across many machines.')
on conflict (slug) do nothing;

insert into public.lessons (id, course_id, slug, title, subject, summary, read_minutes) values
  ('00000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000014', 'cache-invalidation', 'Cache invalidation, without the folklore', 'Web systems', 'A cache is a copy with an expiry story. Here is how to choose one that fits the data.', 8),
  ('00000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000015', 'database-indexes', 'Indexes: a shortcut with a maintenance cost', 'Databases', 'Why a lookup gets faster, why writes get a little slower, and how to read the trade-off.', 10),
  ('00000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000016', 'distributed-consistency', 'Consistency: what does “up to date” mean?', 'Distributed systems', 'A clear path through replicas, delay, and the promises an application can make.', 12)
on conflict (slug) do nothing;

insert into public.lesson_revisions (id, lesson_id, author_id, version, content, status, submitted_at, approved_at)
select '10000000-0000-4000-8000-000000000014', l.id, l.created_by, 1,
  '{"sections":[{"kind":"paragraph","text":"A cache stores a result somewhere cheaper to reach than its original source. It can be a browser, a CDN, an application process, or a database page cache. The speed comes from reusing a previous answer."},{"kind":"heading","text":"The hard part is knowing when the answer is stale"},{"kind":"paragraph","text":"Imagine a campus map cached on your phone. If a lecture room changes, the map is useful only if it has a way to learn about the change. Every cache needs a freshness rule: a time limit, an explicit invalidation message, a version check, or a decision to tolerate stale data."},{"kind":"callout","text":"A cache does not remove work. It moves work to reads, writes, or invalidation. Pick where the complexity belongs."},{"kind":"heading","text":"Three common strategies"},{"kind":"paragraph","text":"Time to live (TTL) is simple: keep the copy for a fixed window. Write-through updates the cache when the source changes. Versioned keys make old copies unreachable by including the source version in the cache key. Each strategy trades freshness, latency, and coordination differently."},{"kind":"quiz","prompt":"A timetable changes once a semester, and a few minutes of staleness is acceptable. Which strategy is a good starting point?","answer":"A short TTL is a practical starting point: it keeps the rule simple while bounding how long an old timetable can remain visible."}]}',
  'approved', now(), now()
from public.lessons l where l.slug = 'cache-invalidation'
on conflict (id) do nothing;

insert into public.lesson_revisions (id, lesson_id, author_id, version, content, status, submitted_at, approved_at)
select '10000000-0000-4000-8000-000000000015', l.id, l.created_by, 1,
  '{"sections":[{"kind":"paragraph","text":"A database index is an additional structure that helps the engine find rows without scanning every row in a table. Like the index at the back of a textbook, it maps a value to where the useful material lives."},{"kind":"heading","text":"Faster reads are not free"},{"kind":"paragraph","text":"The database must update each relevant index when rows change. Indexes also use storage and can change which query plan the engine chooses. The right index follows a real query pattern; adding one to every column usually adds cost without a matching benefit."},{"kind":"callout","text":"Start from the slow query and its filter, join, and sort pattern. Then measure the plan before and after."},{"kind":"quiz","prompt":"Why can adding many indexes slow down writes?","answer":"Each insert, update, or delete may need to maintain several index structures as well as the table row."}]}',
  'approved', now(), now()
from public.lessons l where l.slug = 'database-indexes'
on conflict (id) do nothing;

insert into public.lesson_revisions (id, lesson_id, author_id, version, content, status, submitted_at, approved_at)
select '10000000-0000-4000-8000-000000000016', l.id, l.created_by, 1,
  '{"sections":[{"kind":"paragraph","text":"When data is copied across machines, updates take time to travel. During that interval, two readers can see different values even though both are talking to healthy systems."},{"kind":"heading","text":"Consistency is a promise about observations"},{"kind":"paragraph","text":"Strong consistency can make a read behave as if it happened after the latest completed write. Eventual consistency allows a delay but promises that replicas converge if updates stop. Neither phrase says whether the product feels correct; that depends on what a user needs to see."},{"kind":"callout","text":"Ask: after this action, which screen must reflect the change immediately, and which can catch up later?"},{"kind":"quiz","prompt":"A profile photo can take a few seconds to appear on every device. Which consistency model may be acceptable?","answer":"Eventual consistency may be acceptable if the system converges quickly and the user can still see their own upload on the device they used."}]}',
  'approved', now(), now()
from public.lessons l where l.slug = 'distributed-consistency'
on conflict (id) do nothing;

update public.lessons set active_revision_id = '10000000-0000-4000-8000-000000000014'
where slug = 'cache-invalidation' and active_revision_id is null;
update public.lessons set active_revision_id = '10000000-0000-4000-8000-000000000015'
where slug = 'database-indexes' and active_revision_id is null;
update public.lessons set active_revision_id = '10000000-0000-4000-8000-000000000016'
where slug = 'distributed-consistency' and active_revision_id is null;

insert into public.sources (id, revision_id, label, source_type, url, position) values
  ('30000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000014', 'Caching', 'MDN · reference', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching', 1),
  ('30000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000014', 'HTTP caching', 'web.dev · guide', 'https://web.dev/articles/http-cache', 2),
  ('30000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000015', 'PostgreSQL indexes', 'PostgreSQL · docs', 'https://www.postgresql.org/docs/current/indexes.html', 1),
  ('30000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000015', 'Use The Index, Luke', 'book · guide', 'https://use-the-index-luke.com/', 2),
  ('30000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000016', 'Designing Data-Intensive Applications', 'book · Kleppmann', 'https://dataintensive.net/', 1),
  ('30000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000016', 'Replication', 'PostgreSQL · docs', 'https://www.postgresql.org/docs/current/high-availability.html', 2)
on conflict (id) do nothing;

create or replace function public.submit_lesson_feedback(
  p_lesson_slug text,
  p_revision_id uuid,
  p_rating smallint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  feedback_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if p_rating not in (-1, 1) then
    raise exception 'Rating must be -1 or 1' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.lessons l
    join public.lesson_revisions r on r.id = l.active_revision_id
    where l.slug = p_lesson_slug and r.id = p_revision_id and r.status = 'approved'
  ) then
    raise exception 'Lesson revision is not currently published' using errcode = '22023';
  end if;

  insert into public.feedback (lesson_id, revision_id, user_id, rating)
  select l.id, p_revision_id, current_user_id, p_rating
  from public.lessons l where l.slug = p_lesson_slug
  on conflict (user_id, revision_id) do update set rating = excluded.rating
  returning id into feedback_id;
  return feedback_id;
end;
$$;

create or replace function public.submit_lesson_revision(
  p_lesson_slug text,
  p_suggestion_type text,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_lesson_id uuid;
  next_version integer;
  revision_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if char_length(trim(p_note)) < 12 or char_length(p_note) > 800 then
    raise exception 'Suggestion must be between 12 and 800 characters' using errcode = '22023';
  end if;
  if char_length(p_suggestion_type) < 1 or char_length(p_suggestion_type) > 80 then
    raise exception 'Invalid suggestion type' using errcode = '22023';
  end if;

  select id into target_lesson_id from public.lessons where slug = p_lesson_slug for update;
  if target_lesson_id is null then
    raise exception 'Lesson not found' using errcode = '22023';
  end if;

  select coalesce(max(version), 0) + 1 into next_version
  from public.lesson_revisions where lesson_id = target_lesson_id;

  insert into public.lesson_revisions (lesson_id, author_id, version, content, status, submitted_at)
  values (
    target_lesson_id,
    current_user_id,
    next_version,
    jsonb_build_object('suggestion_type', p_suggestion_type, 'note', trim(p_note)),
    'submitted',
    now()
  )
  returning id into revision_id;
  return revision_id;
end;
$$;

revoke all on function public.submit_lesson_feedback(text, uuid, smallint) from public, anon;
revoke all on function public.submit_lesson_revision(text, text, text) from public, anon;
grant execute on function public.submit_lesson_feedback(text, uuid, smallint) to authenticated;
grant execute on function public.submit_lesson_revision(text, text, text) to authenticated;
