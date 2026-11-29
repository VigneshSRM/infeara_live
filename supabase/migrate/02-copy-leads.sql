-- Infeara — copy the leads, and the notes on them, from another project into this one.
--
-- Part of moving the database to Mumbai (notes/supabase-mumbai-migration.md). Run it in the NEW
-- project's SQL editor with Role: postgres, once. Running it again adds nothing.
--
-- Before you run it, replace the two placeholders below:
--   <OLD_PROJECT_REF>  the part of the other project's address before .supabase.co
--   <OLD_SECRET_KEY>   that project's SECRET key (Project Settings -> API Keys -> Secret keys, it starts
--                      sb_secret_), or its legacy service_role key.
-- A visitor cannot read leads, so this key is what lets the script read them. Paste it into the SQL
-- editor only. Never save it in a file, a commit, a ticket or a chat. When the copy is done, delete or
-- rotate that key in the other project, and close the editor tab.
--
-- What it does:
--   * reads every lead from the other project over its REST API. It only ever sends GET requests:
--     nothing is changed over there;
--   * writes them here with their own ids and dates, so a lead keeps its place in the list and its notes;
--   * does the same for the notes on them (lead_notes). The other project needs that table, which is
--     supabase/migrations/20261109210000_lead_notes.sql; if it has none, the script stops and says so;
--   * keeps who wrote what. Staff accounts are matched by email address. A note always keeps its author's
--     name and email, which are stored as text on the note; 'last edited by' on a lead, and the link from
--     a note to an account, are kept for people who have an account here and left empty for the rest;
--   * leaves one line in the audit log, saying how many leads and notes were copied.
--
-- What it does not do: touch anything that is already here. A lead or a note whose id is already in this
-- project is skipped, never overwritten, so enquiries that arrived here after the switch, and whatever
-- staff have done with them since, are safe. Nothing is deleted.
--
-- It reads everything first and writes afterwards, so the tables are locked for a moment, not for the
-- length of the downloads. It is all or nothing: after writing, it checks that what is stored equals
-- what was read (every column of every row it added), and if not it stops with an error, which undoes
-- the whole run. Audit triggers are off while the rows go in, because a copy is not an edit by a person,
-- and on again afterwards. It needs the `http` extension for the length of the run; the last statement
-- removes it. If the script stops with an error, run `drop extension if exists http;` yourself.
--
-- The result is a short report: counts and dates, never a name, an address or a message.

create extension if not exists http with schema extensions;

drop table if exists pg_temp._leads_copy_report;
create temp table _leads_copy_report (n serial, k text, v text);

-- One GET against the other project.
create or replace function pg_temp.old_get(base text, key text, path text, with_count boolean default false)
returns extensions.http_response
language plpgsql
as $f$
declare
  hs extensions.http_header[] := array[extensions.http_header('apikey', key)];
begin
  -- A secret key (sb_secret_...) goes in the apikey header alone. A legacy key is a JWT, which is
  -- also sent as the bearer token.
  if not starts_with(key, 'sb_secret_') then
    hs := hs || extensions.http_header('Authorization', 'Bearer ' || key);
  end if;
  if with_count then
    hs := hs || extensions.http_header('Prefer', 'count=exact');
  end if;
  return extensions.http(('GET', base || path, hs, null, null)::extensions.http_request);
end
$f$;

do $copy$
declare
  base text := 'https://<OLD_PROJECT_REF>.supabase.co/rest/v1/';  -- the OTHER project
  old_key text := '<OLD_SECRET_KEY>';                              -- its secret key: paste here, never save
  page constant int := 500;
  r extensions.http_response;
  chunk jsonb;
  off int;
  expected int;
  pmap jsonb;
  leads_rows jsonb := '[]'::jsonb;
  notes_rows jsonb := '[]'::jsonb;
  lcols text[];
  ncols text[];
  l_list text;
  l_sel text;
  n_list text;
  n_sel text;
  extra_l text;
  extra_n text;
  new_lead_ids uuid[] := '{}';
  new_note_ids uuid[] := '{}';
  sum_read text;
  sum_stored text;
  n_leads_read int;
  n_notes_read int := 0;
  n_leads_new int := 0;
  n_notes_new int := 0;
begin
  if base like '%<%' or old_key like '<%' then
    raise exception 'Fill in the two placeholders at the top: the other project''s reference and its secret key. Nothing was changed.';
  end if;

  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '15000');

  -- 1. Read everything. Nothing is written until all of it has arrived.

  r := pg_temp.old_get(base, old_key, 'profiles?select=id,email');
  if r.status <> 200 then
    raise exception 'The other project answered % when asked for its staff list. Is the key a secret key of that project? Nothing was changed.', r.status;
  end if;
  select coalesce(jsonb_object_agg(o ->> 'id', p.id::text), '{}'::jsonb)
    into pmap
  from jsonb_array_elements(r.content::jsonb) o
  join public.profiles p on lower(p.email) = lower(o ->> 'email');

  off := 0;
  loop
    r := pg_temp.old_get(base, old_key,
           format('leads?select=*&order=created_at.asc,id.asc&limit=%s&offset=%s', page, off), off = 0);
    if r.status not in (200, 206) then
      raise exception 'The other project answered % when asked for its leads. Nothing was changed.', r.status;
    end if;
    if off = 0 then
      select case when s.v ~ '^[0-9]+$' then s.v::int end
        into expected
      from (select split_part(h.value, '/', 2) as v from unnest(r.headers) h where lower(h.field) = 'content-range') s;
    end if;
    chunk := r.content::jsonb;
    leads_rows := leads_rows || chunk;
    exit when jsonb_array_length(chunk) < page;
    off := off + page;
  end loop;
  n_leads_read := jsonb_array_length(leads_rows);
  if expected is not null and n_leads_read <> expected then
    raise exception 'Read % leads, but the other project says it has %. Nothing was changed.', n_leads_read, expected;
  end if;

  if n_leads_read > 0 then
    r := pg_temp.old_get(base, old_key, 'lead_notes?select=id&limit=1');
    if r.status = 404 and (r.content like '%PGRST205%' or r.content like '%42P01%') then
      raise exception 'The other project has no lead_notes table. Apply supabase/migrations/20261109210000_lead_notes.sql there first, then run this again. Nothing was changed.';
    elsif r.status <> 200 then
      raise exception 'The other project answered % when asked about its lead notes. Nothing was changed.', r.status;
    end if;

    off := 0;
    loop
      r := pg_temp.old_get(base, old_key,
             format('lead_notes?select=*&order=created_at.asc,id.asc&limit=%s&offset=%s', page, off));
      if r.status not in (200, 206) then
        raise exception 'The other project answered % when asked for its lead notes. Nothing was changed.', r.status;
      end if;
      chunk := r.content::jsonb;
      notes_rows := notes_rows || chunk;
      exit when jsonb_array_length(chunk) < page;
      off := off + page;
    end loop;
    n_notes_read := jsonb_array_length(notes_rows);

    -- The columns both projects have. The people columns are handled separately, below.
    select array_agg(c.column_name order by c.ordinal_position)
      into lcols
    from information_schema.columns c
    where c.table_schema = 'public' and c.table_name = 'leads'
      and c.column_name <> 'updated_by'
      and jsonb_exists(leads_rows -> 0, c.column_name);
    if lcols is null or not ('id' = any (lcols)) then
      raise exception 'The leads read from the other project have no id column. Nothing was changed.';
    end if;
    select string_agg(quote_ident(x), ', '), string_agg('r.' || quote_ident(x), ', ')
      into l_list, l_sel
    from unnest(lcols) x;
    select string_agg(k, ', ') into extra_l
    from jsonb_object_keys(leads_rows -> 0) k
    where k <> 'updated_by' and k <> all (lcols);

    if n_notes_read > 0 then
      select array_agg(c.column_name order by c.ordinal_position)
        into ncols
      from information_schema.columns c
      where c.table_schema = 'public' and c.table_name = 'lead_notes'
        and c.column_name <> 'author_id'
        and jsonb_exists(notes_rows -> 0, c.column_name);
      if ncols is null or not ('id' = any (ncols)) then
        raise exception 'The notes read from the other project have no id column. Nothing was changed.';
      end if;
      select string_agg(quote_ident(x), ', '), string_agg('r.' || quote_ident(x), ', ')
        into n_list, n_sel
      from unnest(ncols) x;
      select string_agg(k, ', ') into extra_n
      from jsonb_object_keys(notes_rows -> 0) k
      where k <> 'author_id' and k <> all (ncols);
    end if;

    -- 2. Write. Audit triggers are off for the copy, and back on straight after.

    alter table public.leads disable trigger user;
    alter table public.lead_notes disable trigger user;

    execute format($q$
      with ins as (
        insert into public.leads (%1$s, updated_by)
        select %2$s, ($2 ->> r.updated_by::text)::uuid
        from jsonb_populate_recordset(null::public.leads, $1) r
        on conflict (id) do nothing
        returning id
      ) select coalesce(array_agg(id), '{}'::uuid[]) from ins
    $q$, l_list, l_sel)
      into new_lead_ids using leads_rows, pmap;
    n_leads_new := cardinality(new_lead_ids);

    if n_notes_read > 0 then
      execute format($q$
        with ins as (
          insert into public.lead_notes (%1$s, author_id)
          select %2$s, ($2 ->> r.author_id::text)::uuid
          from jsonb_populate_recordset(null::public.lead_notes, $1) r
          on conflict (id) do nothing
          returning id
        ) select coalesce(array_agg(id), '{}'::uuid[]) from ins
      $q$, n_list, n_sel)
        into new_note_ids using notes_rows, pmap;
      n_notes_new := cardinality(new_note_ids);
    end if;

    alter table public.lead_notes enable trigger user;
    alter table public.leads enable trigger user;

    -- 3. Check that what is stored equals what was read, for every row this run added.

    execute format($q$
      select md5(string_agg(x::text, '|' order by x.id))
      from (select %1$s from jsonb_populate_recordset(null::public.leads, $1) r where r.id = any ($2)) x
    $q$, l_sel) into sum_read using leads_rows, new_lead_ids;
    execute format($q$
      select md5(string_agg(x::text, '|' order by x.id))
      from (select %1$s from public.leads r where r.id = any ($1)) x
    $q$, l_sel) into sum_stored using new_lead_ids;
    if sum_read is distinct from sum_stored then
      raise exception 'What is stored here differs from what was read from the other project (leads). Everything was undone.';
    end if;

    if n_notes_new > 0 then
      execute format($q$
        select md5(string_agg(x::text, '|' order by x.id))
        from (select %1$s from jsonb_populate_recordset(null::public.lead_notes, $1) r where r.id = any ($2)) x
      $q$, n_sel) into sum_read using notes_rows, new_note_ids;
      execute format($q$
        select md5(string_agg(x::text, '|' order by x.id))
        from (select %1$s from public.lead_notes r where r.id = any ($1)) x
      $q$, n_sel) into sum_stored using new_note_ids;
      if sum_read is distinct from sum_stored then
        raise exception 'What is stored here differs from what was read from the other project (lead notes). Everything was undone.';
      end if;
    end if;

    if exists (
      select 1 from pg_trigger t
      where t.tgrelid in ('public.leads'::regclass, 'public.lead_notes'::regclass)
        and not t.tgisinternal and t.tgenabled <> 'O'
    ) then
      raise exception 'A trigger was left switched off. Everything was undone.';
    end if;

    -- 4. One line in the audit log, so the import can be seen from the CMS.

    if n_leads_new + n_notes_new > 0 then
      insert into public.audit_log (action, table_name, diff)
      values (
        'import', 'leads',
        jsonb_build_object(
          'name', format('%s leads and %s notes copied from another project', n_leads_new, n_notes_new),
          'leads', n_leads_new,
          'lead_notes', n_notes_new
        )
      );
    end if;
  end if;

  insert into _leads_copy_report (k, v) values
    ('leads read from the other project', n_leads_read::text),
    ('leads copied by this run', n_leads_new::text),
    ('leads already here, left alone', (n_leads_read - n_leads_new)::text),
    ('notes read from the other project', n_notes_read::text),
    ('notes copied by this run', n_notes_new::text),
    ('notes already here, left alone', (n_notes_read - n_notes_new)::text),
    ('staff on the other project matched here by email', (select count(*) from jsonb_object_keys(pmap))::text),
    ('leads with a last editor over there', (select count(*) from jsonb_array_elements(leads_rows) e where e ->> 'updated_by' is not null)::text),
    ('... of which carried over by this run', (select count(*) from public.leads where id = any (new_lead_ids) and updated_by is not null)::text),
    ('notes with an account over there', (select count(*) from jsonb_array_elements(notes_rows) e where e ->> 'author_id' is not null)::text),
    ('... of which carried over by this run', (select count(*) from public.lead_notes where id = any (new_note_ids) and author_id is not null)::text),
    ('columns over there that this project lacks (not copied)', coalesce(nullif(coalesce(extra_l, '') || coalesce(' / ' || extra_n, ''), ''), 'none')),
    ('leads in this project now', (select count(*) from public.leads)::text),
    ('notes in this project now', (select count(*) from public.lead_notes)::text);
end $copy$;

drop function pg_temp.old_get(text, text, text, boolean);
drop extension if exists http;

select k, v from _leads_copy_report order by n;
