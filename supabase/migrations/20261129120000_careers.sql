-- Infeara CMS — open roles, managed in the admin under Careers.
--
-- Until now the roles on /careers/opportunities were a list in the code (lib/content/careers.ts, empty),
-- so adding, changing or closing a role needed a developer and a deploy, and a role had no page of its
-- own to read or apply from. This adds one table for them. Same rules as the other content, enforced
-- here rather than only in the screens:
--   * Visitors read only a role that is published, whose publish time has arrived, and whose closing day
--     has not passed. Drafts, archived roles, roles scheduled for later and closed roles stay private.
--     A role therefore leaves the website on its own once its closing day is over; nobody has to remember.
--   * Super admins and editors create, change and delete. SEO managers can read everything and change the
--     SEO title and description only; the database refuses anything else.
--   * Every create, change and delete is written to the audit log by the database.
--   * A role cannot be published without its full description.
--
-- The table starts empty on purpose. The site publishes no vacancy until someone adds one here, and shows
-- its honest "no open roles" page until then.
--
-- Run it once in the Supabase SQL editor with Role = postgres (the default). The wrapper
-- supabase/apply/08-careers.sql runs this file as one statement, so it either all happens or none of it does.
-- Safe to run again: the table is created only if missing, and policies, grants and the function are
-- re-stated.
--
-- It needs 20261106090000_cms_schema.sql (profiles, the role helpers and the trigger functions) and
-- 20261110200000_resource_modules.sql (the SEO guard this file extends) to be in place already. It does not
-- touch any existing table.

-- ── Table ──────────────────────────────────────────────────────────────

-- One row per role: /careers/opportunities/<slug>. Applications are not stored here. They arrive through the
-- application form as leads whose topic reads "Careers — <title>", and are handled in Leads.
create table if not exists public.job_openings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  -- 100 at most, so that "Careers — " and the title still fit the 120 characters a lead's topic keeps.
  title text not null check (char_length(btrim(title)) between 3 and 100),
  team text not null check (char_length(btrim(team)) between 1 and 60),
  location text not null check (char_length(btrim(location)) between 1 and 120),
  -- True when the work can be done entirely remotely. It is what the role's structured data says to Google,
  -- so it has to be a fact, not a guess from the location text.
  remote boolean not null default false,
  employment_type text not null default 'full_time'
    check (employment_type in ('full_time', 'part_time', 'contract', 'internship')),
  experience text not null default '' check (char_length(experience) <= 80),
  -- The line shown in the list of roles.
  summary text not null check (char_length(btrim(summary)) between 1 and 400),
  -- The full description. A blank line starts a new paragraph.
  description text not null default '' check (char_length(description) <= 12000),
  responsibilities text[] not null default '{}'
    check (cardinality(responsibilities) <= 30 and char_length(array_to_string(responsibilities, ' ')) <= 6000),
  requirements text[] not null default '{}'
    check (cardinality(requirements) <= 30 and char_length(array_to_string(requirements, ' ')) <= 6000),
  -- The last day people can apply, in India. Empty means "until it is taken down".
  closes_on date,
  sort_order int not null default 0,
  seo_title text not null default '',
  seo_description text not null default '',
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint job_openings_published_has_a_description
    check (status <> 'published' or nullif(btrim(description), '') is not null)
);

create index if not exists job_openings_status_idx on public.job_openings (status, sort_order, published_at desc);

-- ── Row-level security ───────────────────────────────────────────────────────

alter table public.job_openings enable row level security;

-- Visitors: published, already live, and not past the closing day. The day is the India day.
drop policy if exists job_openings_public_read on public.job_openings;
create policy job_openings_public_read on public.job_openings
  for select to anon, authenticated
  using (
    status = 'published'
    and (published_at is null or published_at <= now())
    and (closes_on is null or closes_on >= (now() at time zone 'Asia/Kolkata')::date)
  );

drop policy if exists job_openings_staff_read on public.job_openings;
create policy job_openings_staff_read on public.job_openings
  for select to authenticated using (public.is_staff());

drop policy if exists job_openings_insert_editors on public.job_openings;
create policy job_openings_insert_editors on public.job_openings
  for insert to authenticated with check (public.can_edit());

drop policy if exists job_openings_update_staff on public.job_openings;
create policy job_openings_update_staff on public.job_openings
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists job_openings_delete_editors on public.job_openings;
create policy job_openings_delete_editors on public.job_openings
  for delete to authenticated using (public.can_edit());

-- Explicit grants (Supabase no longer grants new public tables to the API roles, see
-- 20261109120000_grant_data_api_access.sql). Each one matches a policy above: visitors read, staff manage,
-- and the service key keeps full access.
--
-- A project can also hand every new table broad default privileges (insert, update, delete, truncate and more,
-- to anon and authenticated). The Mumbai project does. Row-level security does not apply to TRUNCATE, and it
-- should not be the only thing between a visitor and a write, so whatever was handed out is taken back first and
-- exactly what the policies use is granted. Where there are no such defaults the revoke changes nothing.
revoke all on public.job_openings from anon, authenticated;
grant select on public.job_openings to anon;
grant select, insert, update, delete on public.job_openings to authenticated;
grant select, insert, update, delete on public.job_openings to service_role;

-- ── SEO managers: SEO fields only ────────────────────────────────────────────

-- The same function as in 20261110200000_resource_modules.sql with this table added to its per-table
-- list. Without the line a table not named in the list falls through to "no columns allowed", and an SEO
-- manager could not save even the SEO fields.
create or replace function public.enforce_seo_manager_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed text[];
  offending text;
begin
  if public.current_staff_role() is distinct from 'seo_manager' then
    return new;
  end if;

  allowed := case tg_table_name
    when 'services' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'industries' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'insights' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'legal_documents' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'sub_services' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'blog_posts' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'case_studies' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'white_papers' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'job_openings' then array['seo_title', 'seo_description', 'updated_at', 'updated_by']
    when 'faq_groups' then array['updated_at', 'updated_by']
    else array['updated_at', 'updated_by']
  end;

  select key into offending
  from jsonb_each(to_jsonb(new)) n
  where to_jsonb(new) -> key is distinct from to_jsonb(old) -> key
    and key <> all (allowed)
  limit 1;

  if offending is not null then
    raise exception 'Role seo_manager cannot change column % on %', offending, tg_table_name
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- ── Triggers: SEO guard, updated_at/updated_by, audit log ────────────────────

select public.attach_content_triggers('job_openings');
