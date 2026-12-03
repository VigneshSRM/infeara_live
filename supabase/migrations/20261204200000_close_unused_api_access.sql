-- Infeara CMS — close the Data API access that nothing uses.
--
-- Why. 20261109120000_grant_data_api_access.sql says it "leaves closed what no policy uses: anon on
-- profiles and audit_log, truncate, references, trigger", and that "where a project still auto-exposes
-- tables these statements are no-ops". The Mumbai project does auto-expose: its default privileges hand every
-- new public table, sequence and function to anon and authenticated. So on Mumbai that intent never took
-- effect (found by reading the live grants on 3 December 2026):
--
--   * anon and authenticated held TRUNCATE, REFERENCES and TRIGGER on every table. Row-level security does
--     not guard TRUNCATE, and nothing in the app uses any of the three.
--   * anon held INSERT, UPDATE and DELETE on every table, and every privilege on leads, lead_notes, profiles
--     and audit_log. Row-level security refused the rows; a missing privilege is the second lock.
--   * every function in public could be called by anyone through /rest/v1/rpc. The one that matters is
--     attach_content_triggers(target text): SECURITY DEFINER, it drops and re-creates triggers on whatever
--     public table it is given, with no check on the name. log_audit() has no guard against its own table, so
--     attached to audit_log it would write an audit row for every audit row until Postgres stopped it with a
--     stack-depth error, and every audited write (a lead, an edit) would fail with it. Attached to a table with
--     no updated_at column, touch_row() would fail every update of that table. The function is only ever run
--     by migrations, as the table owner.
--   * trigger functions and the role helpers were callable too. A trigger function does not need EXECUTE to
--     fire (Postgres checks it only when the trigger is created); the helpers do, but only for the role that
--     evaluates a policy that uses them, which is authenticated. anon's policies call no function.
--   * the policy media_objects_public_read let anyone list every file in the public "media" bucket. A public
--     bucket serves its files by address without any policy, so only staff need to read the list.
--   * lead_notes_insert_staff called auth.uid() once per row; (select auth.uid()) is evaluated once.
--
-- Row-level security is on for every table and no policy was changed to open anything, so this only
-- removes: every privilege kept below matches a policy in 20261106090000_cms_schema.sql,
-- 20261109210000_lead_notes.sql, 20261110200000_resource_modules.sql or 20261129120000_careers.sql.
--
-- Not changed on purpose: the default privileges (other people's future migrations may rely on them; give each
-- new table explicit grants, as 20261129120000_careers.sql does, and tests/api-access.test.mjs checks that
-- every table is covered here), service_role (it bypasses row-level security and is the app's own key), and
-- the four role helpers, which stay callable by authenticated.
--
-- Safe to run again: REVOKE and GRANT do nothing for a privilege that is already as stated, and the policies are
-- dropped before they are made. supabase/rollback/10-close-unused-api-access-rollback.sql puts the broad
-- privileges back. Plain statements on purpose: the dashboard SQL editor can split a pasted script.

-- Tables the public reads and staff manage. The policies narrow both: anon sees published, live rows only.
revoke all on
  public.blog_posts, public.case_studies, public.faq_groups, public.industries, public.insights,
  public.job_openings, public.legal_documents, public.media, public.services, public.sub_services,
  public.white_papers
from anon, authenticated;

grant select on
  public.blog_posts, public.case_studies, public.faq_groups, public.industries, public.insights,
  public.job_openings, public.legal_documents, public.media, public.services, public.sub_services,
  public.white_papers
to anon;

grant select, insert, update, delete on
  public.blog_posts, public.case_studies, public.faq_groups, public.industries, public.insights,
  public.job_openings, public.legal_documents, public.media, public.services, public.sub_services,
  public.white_papers
to authenticated;

-- leads: a visitor can submit one and can never read one back; staff read and manage them.
revoke all on public.leads from anon, authenticated;
grant insert on public.leads to anon;
grant select, insert, update, delete on public.leads to authenticated;

-- lead_notes: staff read and add notes, and a super admin deletes one. No policy lets anyone change a note.
revoke all on public.lead_notes from anon, authenticated;
grant select, insert, delete on public.lead_notes to authenticated;

-- profiles: staff read the team and a super admin changes roles. Profiles are created by the signup trigger
-- or the service key, never by a visitor or from the browser.
revoke all on public.profiles from anon, authenticated;
grant select, update, delete on public.profiles to authenticated;

-- audit_log: staff read it and only database triggers write it (as the table owner, so they need nothing here).
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
revoke all on sequence public.audit_log_id_seq from anon, authenticated;

-- Functions. Nothing in the app calls .rpc(); the database calls these itself.
revoke execute on function public.attach_content_triggers(text) from public, anon, authenticated, service_role;
revoke execute on function public.enforce_seo_manager_columns() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.lead_notes_stamp() from public, anon, authenticated;
revoke execute on function public.log_audit() from public, anon, authenticated;
revoke execute on function public.touch_row() from public, anon, authenticated;

-- The role helpers: row-level security calls them as the signed-in role, so authenticated keeps them.
revoke execute on function public.current_staff_role() from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.can_edit() from public, anon;
revoke execute on function public.is_super_admin() from public, anon;
grant execute on function public.current_staff_role() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.can_edit() to authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- The policy that called auth.uid() for every row now calls it once.
alter policy lead_notes_insert_staff on public.lead_notes
  with check (public.is_staff() and author_id = (select auth.uid()));

-- The media bucket is public, so its files are served by address with no policy. Listing them is for staff, as
-- it already is for the documents bucket (documents_objects_staff_read). Removing a file needs to read it, so
-- staff keep SELECT.
drop policy if exists media_objects_staff_read on storage.objects;
create policy media_objects_staff_read on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and public.is_staff());
drop policy if exists media_objects_public_read on storage.objects;
