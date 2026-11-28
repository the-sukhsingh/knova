-- New profiles were all named "Learner" when sign-up metadata had no name
-- (every email/password sign-up). Use the chosen username, then the OAuth name,
-- then the email's local part, and fix existing "Learner" profiles the same way.
begin;

create or replace function public.profile_name_from_user(meta jsonb, email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(left(btrim(meta ->> 'username'), 40), ''),
    nullif(left(btrim(meta ->> 'full_name'), 40), ''),
    nullif(left(btrim(meta ->> 'name'), 40), ''),
    nullif(left(regexp_replace(split_part(coalesce(email, ''), '@', 1), '[^A-Za-z0-9._-]+', '', 'g'), 40), ''),
    'Reader'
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
    public.profile_name_from_user(new.raw_user_meta_data, new.email),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

update public.profiles p
set display_name = public.profile_name_from_user(u.raw_user_meta_data, u.email)
from auth.users u
where u.id = p.id
  and p.display_name = 'Learner';

commit;
