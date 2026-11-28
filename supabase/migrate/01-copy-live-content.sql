-- Infeara — copy the PUBLIC content of the current live project into a new project.
--
-- Part of moving the database to Mumbai (notes/supabase-mumbai-migration.md). Run it in the NEW
-- project's SQL editor with Role: postgres, after the schema, grants and seed are in.
--
-- Before you run it, replace the two placeholders below:
--   <OLD_PROJECT_REF>      the part of the current project's address before .supabase.co
--                          (Vercel → Settings → Environment Variables → NEXT_PUBLIC_SUPABASE_URL)
--   <OLD_PUBLISHABLE_KEY>  the current project's publishable key (NEXT_PUBLIC_SUPABASE_ANON_KEY).
--                          It is public: the site already sends it to every visitor's browser.
-- No secret is involved, and none should ever be pasted into this file.
--
-- What it does: asks the CURRENT project's public API for every row a visitor can see, and writes
-- those rows into the same tables here, matched by slug (sub-services by hub and slug). The new
-- project then shows exactly what the live site shows today, including any wording that differs
-- from the repository's seed. It needs the `http` extension for the length of the run; the last
-- statement removes it again.
--
-- What it does not do: it sees only what a visitor can see. Drafts, archived and scheduled rows,
-- leads, lead notes, staff, the audit log and uploaded files are not public and are not copied.
--
-- People columns (updated_by, created_by) are left alone: they point at staff accounts, and the
-- accounts here are different accounts. Audit triggers are off for the copy, because a copy is not
-- an edit by a person, and back on afterwards. If anything fails, the whole block rolls back,
-- triggers included. FAQ groups have no slug, so they are replaced as a set.
--
-- Safe to run again, and worth running again just before the switch so that anything edited in
-- the old admin since is carried over. It refuses to run once the new project has staff accounts
-- or leads: from that point the new project is the live one, and copying over it would replace
-- newer edits with older ones.

create extension if not exists http with schema extensions;

do $copy$
declare
  base text := 'https://<OLD_PROJECT_REF>.supabase.co/rest/v1/';  -- the CURRENT live project
  anon text := '<OLD_PUBLISHABLE_KEY>';                           -- its publishable key (public)
  t text;
  r extensions.http_response;
  rows jsonb;
  cols text[];
  col_list text;
  set_list text;
  key_cols text;
begin
  if base like '%<%' or anon like '<%' then
    raise exception 'Fill in the two placeholders at the top: the current project''s reference and its publishable key. Nothing was changed.';
  end if;

  if exists (select 1 from public.profiles) or exists (select 1 from public.leads) then
    raise exception 'This project already has staff accounts or leads, so it is in use. Copying over it would replace newer edits. Nothing was changed.';
  end if;

  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');

  foreach t in array array['services', 'industries', 'insights', 'legal_documents', 'sub_services', 'blog_posts', 'case_studies', 'white_papers']
  loop
    r := extensions.http_get(base || t || '?select=*&apikey=' || anon);
    if r.status <> 200 then
      raise exception 'The current project answered % for %. Nothing was changed.', r.status, t;
    end if;

    rows := r.content::jsonb;
    if jsonb_array_length(rows) = 0 then
      continue;
    end if;

    -- The columns both projects have, without the ones that point at people.
    select array_agg(c.column_name order by c.ordinal_position)
      into cols
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = t
      and c.column_name not in ('updated_by', 'created_by')
      and rows -> 0 ? c.column_name;

    -- Rows are matched on slug; a sub-service is identified by its hub and its slug together.
    key_cols := case when t = 'sub_services' then 'parent_slug, slug' else 'slug' end;

    select string_agg(quote_ident(x), ', ') into col_list from unnest(cols) x;
    select string_agg(format('%1$I = excluded.%1$I', x), ', ')
      into set_list
    from unnest(cols) x
    where x <> all (string_to_array(replace(key_cols, ' ', ''), ','));

    execute format('alter table public.%I disable trigger user', t);
    execute format(
      'insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, $1) on conflict (%4$s) do update set %3$s',
      t, col_list, set_list, key_cols
    ) using rows;
    execute format('alter table public.%I enable trigger user', t);
  end loop;

  -- FAQ groups have no slug. They are replaced as a set, only if the live set is not empty.
  r := extensions.http_get(base || 'faq_groups?select=*&apikey=' || anon);
  if r.status <> 200 then
    raise exception 'The current project answered % for faq_groups. Nothing was changed.', r.status;
  end if;
  rows := r.content::jsonb;
  if jsonb_array_length(rows) > 0 then
    select array_agg(c.column_name order by c.ordinal_position)
      into cols
    from information_schema.columns c
    where c.table_schema = 'public' and c.table_name = 'faq_groups'
      and c.column_name <> 'updated_by' and rows -> 0 ? c.column_name;
    select string_agg(quote_ident(x), ', ') into col_list from unnest(cols) x;

    alter table public.faq_groups disable trigger user;
    delete from public.faq_groups;
    execute format(
      'insert into public.faq_groups (%1$s) select %1$s from jsonb_populate_recordset(null::public.faq_groups, $1)',
      col_list
    ) using rows;
    alter table public.faq_groups enable trigger user;
  end if;
end $copy$;

drop extension if exists http;

-- What is in the project now.
select
  (select count(*) from public.services)        as services,
  (select count(*) from public.industries)      as industries,
  (select count(*) from public.insights)        as insights,
  (select count(*) from public.legal_documents) as legal_documents,
  (select count(*) from public.faq_groups)      as faq_groups,
  (select count(*) from public.sub_services)    as sub_services,
  (select count(*) from public.blog_posts)      as blog_posts,
  (select count(*) from public.case_studies)    as case_studies,
  (select count(*) from public.white_papers)    as white_papers;
