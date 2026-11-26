create extension if not exists pgcrypto;

create type public.revision_status as enum ('draft', 'submitted', 'in_review', 'approved', 'rejected');
create type public.profile_role as enum ('student', 'reviewer');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Learner',
  avatar_url text,
  role public.profile_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses (id) on delete set null,
  slug text not null unique,
  title text not null,
  subject text not null,
  level text not null default 'Core concept',
  read_minutes smallint not null default 8 check (read_minutes between 1 and 90),
  summary text not null default '',
  active_revision_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lesson_revisions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  version integer not null check (version > 0),
  content jsonb not null,
  status public.revision_status not null default 'draft',
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  approved_at timestamptz,
  unique (lesson_id, version)
);

alter table public.lessons
  add constraint lessons_active_revision_fk
  foreign key (active_revision_id) references public.lesson_revisions (id) on delete set null;

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  revision_id uuid not null references public.lesson_revisions (id) on delete cascade,
  label text not null,
  source_type text not null,
  url text not null check (url ~ '^https?://'),
  position smallint not null default 0,
  created_at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  revision_id uuid not null references public.lesson_revisions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating in (-1, 1)),
  note text check (char_length(note) <= 1200),
  created_at timestamptz not null default now(),
  unique (user_id, revision_id)
);

create table public.revision_votes (
  revision_id uuid not null references public.lesson_revisions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (revision_id, user_id)
);

create table public.reading_events (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  revision_id uuid references public.lesson_revisions (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  anonymous_id uuid,
  event_name text not null check (event_name in ('lesson_viewed', 'comprehension_passed', 'comprehension_needs_help', 'feedback_submitted')),
  variant text,
  created_at timestamptz not null default now(),
  check (user_id is not null or anonymous_id is not null)
);

create table public.reputation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  revision_id uuid references public.lesson_revisions (id) on delete set null,
  reason text not null,
  points integer not null check (points > 0),
  created_at timestamptz not null default now()
);

create index lesson_revisions_lesson_status_idx on public.lesson_revisions (lesson_id, status, version desc);
create index sources_revision_position_idx on public.sources (revision_id, position);
create index feedback_lesson_created_idx on public.feedback (lesson_id, created_at desc);
create index reputation_user_created_idx on public.reputation_events (user_id, created_at desc);
create index reading_events_lesson_created_idx on public.reading_events (lesson_id, created_at desc);

create or replace function public.is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'reviewer'::public.profile_role
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), 'Learner'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_revisions enable row level security;
alter table public.sources enable row level security;
alter table public.feedback enable row level security;
alter table public.revision_votes enable row level security;
alter table public.reading_events enable row level security;
alter table public.reputation_events enable row level security;

create policy "profiles are readable by their owner" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "users update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

create policy "courses are readable" on public.courses
  for select to anon, authenticated using (true);
create policy "published lessons are readable" on public.lessons
  for select to anon, authenticated using (active_revision_id is not null);
create policy "authors can read their lessons" on public.lessons
  for select to authenticated using (created_by = (select auth.uid()) or public.is_reviewer());

create policy "approved revisions are readable" on public.lesson_revisions
  for select to anon, authenticated using (status = 'approved');
create policy "authors and reviewers can read pending revisions" on public.lesson_revisions
  for select to authenticated using (author_id = (select auth.uid()) or public.is_reviewer());
create policy "authors create their own drafts" on public.lesson_revisions
  for insert to authenticated with check (author_id = (select auth.uid()) and status = 'draft');
create policy "authors edit their own drafts" on public.lesson_revisions
  for update to authenticated using (author_id = (select auth.uid()) and status = 'draft')
  with check (author_id = (select auth.uid()) and status = 'draft');
create policy "reviewers manage revision review" on public.lesson_revisions
  for update to authenticated using (public.is_reviewer()) with check (public.is_reviewer());

create policy "sources for approved revisions are readable" on public.sources
  for select to anon, authenticated using (
    exists (select 1 from public.lesson_revisions r where r.id = revision_id and r.status = 'approved')
  );
create policy "authors add sources to drafts" on public.sources
  for insert to authenticated with check (
    exists (select 1 from public.lesson_revisions r where r.id = revision_id and r.author_id = (select auth.uid()) and r.status = 'draft')
  );

create policy "users read their feedback" on public.feedback
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users submit their own feedback" on public.feedback
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users update their own feedback" on public.feedback
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "users read their votes" on public.revision_votes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users cast their own vote" on public.revision_votes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users change their own vote" on public.revision_votes
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "events may be recorded by their identity" on public.reading_events
  for insert to anon, authenticated with check (
    (user_id is null and anonymous_id is not null)
    or user_id = (select auth.uid())
  );
create policy "users read their reputation events" on public.reputation_events
  for select to authenticated using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public)
values ('lesson-illustrations', 'lesson-illustrations', true)
on conflict (id) do update set public = excluded.public;

create policy "lesson illustrations are public" on storage.objects
  for select to anon, authenticated using (bucket_id = 'lesson-illustrations');
create policy "reviewers upload lesson illustrations" on storage.objects
  for insert to authenticated with check (bucket_id = 'lesson-illustrations' and public.is_reviewer());
create policy "reviewers replace lesson illustrations" on storage.objects
  for update to authenticated using (bucket_id = 'lesson-illustrations' and public.is_reviewer())
  with check (bucket_id = 'lesson-illustrations' and public.is_reviewer());
