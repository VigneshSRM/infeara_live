-- Rollback for 20261204200000_close_unused_api_access.sql.
--
-- Puts the Mumbai project's privileges back as they were on 3 December 2026, before that migration: every
-- table (except job_openings, which was already narrow) and the audit sequence open to anon and authenticated,
-- every function in public callable by anyone, the public read policy on the media bucket, and the lead_notes
-- policy without the select wrapper. That is the broad state the migration was written to close. Use it only if
-- something that worked stopped working and you need the site back while it is looked at; row-level security
-- still decides which rows anyone can see or change.
--
-- Run it in the Supabase SQL editor (Run as one query). Safe to run again.

grant all on
  public.blog_posts, public.case_studies, public.faq_groups, public.industries, public.insights,
  public.legal_documents, public.media, public.services, public.sub_services, public.white_papers,
  public.leads, public.lead_notes, public.profiles, public.audit_log
to anon, authenticated;
grant all on sequence public.audit_log_id_seq to anon, authenticated;

grant execute on function public.attach_content_triggers(text) to public, anon, authenticated, service_role;
grant execute on function public.enforce_seo_manager_columns() to public, anon, authenticated, service_role;
grant execute on function public.handle_new_user() to public, anon, authenticated, service_role;
grant execute on function public.lead_notes_stamp() to public, anon, authenticated, service_role;
grant execute on function public.log_audit() to public, anon, authenticated, service_role;
grant execute on function public.touch_row() to public, anon, authenticated, service_role;
grant execute on function public.current_staff_role() to public, anon, authenticated, service_role;
grant execute on function public.is_staff() to public, anon, authenticated, service_role;
grant execute on function public.can_edit() to public, anon, authenticated, service_role;
grant execute on function public.is_super_admin() to public, anon, authenticated, service_role;

alter policy lead_notes_insert_staff on public.lead_notes
  with check (public.is_staff() and author_id = auth.uid());

drop policy if exists media_objects_public_read on storage.objects;
create policy media_objects_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media');
drop policy if exists media_objects_staff_read on storage.objects;
