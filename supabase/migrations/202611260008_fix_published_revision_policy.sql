drop policy if exists "published revisions are readable" on public.lesson_revisions;
create policy "published revisions are readable" on public.lesson_revisions
  for select to anon, authenticated using (
    status = 'approved' and exists (
      select 1 from public.lessons l where l.active_revision_id = lesson_revisions.id
    )
  );
