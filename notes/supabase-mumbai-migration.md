# Database moved to Mumbai — 28 November 2026

The owner asked for the Supabase database to be in India ("supabase also change to india", after the
functions had been moved to Mumbai the day before). Supabase cannot change the region of a project that
exists ("Once you select a region for your project, you cannot change it", [Supabase: Available
regions](https://supabase.com/docs/guides/platform/regions)), so this was a move to a **new project** in
`ap-south-1` (South Asia, Mumbai), not a setting. This note records what was done, how it was checked, what
did **not** come across, what the owner still has to do, and how to go back.

## Where things are now

| | Project | Region | State |
| :--- | :--- | :--- | :--- |
| **Live** | `infeara-mumbai`, ref `kbelphvjlsvbsktgriwc`, organisation Alpha, free plan, Postgres 17 | **Mumbai, `ap-south-1`** | Serving the site since 21:00 UTC on 28 November 2026 (production deployment `dpl_FMrbcSLrJQBU3b7N1E3iJCA9b5tn`). |
| Old | ref `plxnxfqudvvqmieptyei` | Sydney, `ap-southeast-2` | **Unchanged: it was only ever read from.** Still holds the original leads and notes, its audit log and the old owner account. Keep it, paused, for a few weeks. |

How the region is known. Supabase's own record of the new project says `region: ap-south-1`. Public DNS agrees:
`db.kbelphvjlsvbsktgriwc.supabase.co` has one address, `2406:da1a:1cb4:bf02:2ae8:faa9:c600:854b`, in Amazon's
range (AS16509), which ipinfo.io places in Mumbai, Maharashtra. The old host's address, `2406:da1c:10e4:6400::4acf`,
is Sydney.

The site's Vercel Functions already run in Mumbai (`bom1`, see `notes/hosting-region.md`), so a request is now
served and queried inside India. A test enquiry sent to the live contact form returned
`X-Vercel-Id: bom1::bom1::…` and its lead appeared in the new project.

## What was moved

**The structure and the public content.** Built on the new project from the repository at commit `db0afcc`,
in this order: `supabase/migrations/20261106090000_cms_schema.sql`, `20261109120000_grant_data_api_access.sql`,
`supabase/seed.sql`, `20261109210000_lead_notes.sql`, `20261110200000_resource_modules.sql`,
`20261110200100_resource_modules_seed.sql`, `20261111120000_blog_top_10_managed_it_chennai.sql` and
`20261121120000_seo_audit_copy.sql`. Fourteen tables, row-level security on all of them, the `media` (10 MB,
images) and `documents` (25 MB, PDF) buckets.

The five incremental migrations (`service_hierarchy`, `split_automation_application_services`,
`route_contact_through_form`, `cybersecurity_service_hub`, `publish_core_services`) were not run: they bring
an old database up to the seed, and a new project starts from the seed.

Then `supabase/migrate/01-copy-live-content.sql` copied every **public** row of the old project over the
seed, so the new project serves exactly what the site served before the switch. It reads the old project's
public API with its publishable key, which the site already sends to every browser, so no secret was involved.
It was run twice, the second time shortly before the switch. A row-by-row comparison of the nine public tables
(services 10, industries 8, insights 3, legal documents 3, FAQ groups 5, sub-services 18, blog posts 4, case
studies 3, white papers 0) against the old project's public API found **no difference**, and the live sitemap
still lists the same 64 addresses.

**The settings.** In Vercel (production), `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
(the publishable key) now point at the new project. `NEXT_PUBLIC_*` values are baked into a build, so a new
production deployment was made from `main`. On the new project, Authentication has the Site URL
`https://www.infeara.com` and allows `/admin/reset-password` and `/admin/accept-invite` as redirects. Sign-up
and the email provider are set as they are on the old project (both public settings were read from it).

**The owner's login.** `info@infeara.com` exists on the new project as `super_admin`, confirmed, with no
password. Accounts cannot be copied between projects with their passwords through the API, so the first
sign-in is a one-time link that opens `/admin/reset-password` and lets the owner choose a password. The owner signed in with that link at 21:15 UTC on 28 November and chose a password.

**The leads and the notes on them** (28 November 2026, 21:31 UTC: added after the switch, when the owner said the
old leads must come across). Four leads (two `contacted`, two `new`, received between 6 and 23 November) and the
two notes on them were copied from the old project with `supabase/migrate/02-copy-leads.sql`. Ids and dates came
across unchanged, so each lead keeps its place in the list and its notes, and a note keeps its author's name and
email as text. Who last edited a lead, and which account wrote a note, is kept where the person has an account
here (matched by email address: the owner) and left empty otherwise. It was a copy, not a move: the originals are
still in the old project. A copy is not an edit by a person, so it wrote no per-lead lines in the audit log. It
wrote one line, `import`, saying how many leads and notes came across; `/admin/audit` shows it with the actor
"System".

## How it was checked

Before the switch, on the new project:

- Its public API, asked through its real address with the publishable key, returned the right row count for
  every public table and nothing at all from `leads`, `lead_notes`, `profiles`, `audit_log` or `media`.
- An anonymous insert into `leads`, which is what the contact form does, was accepted (inside a transaction
  that was rolled back, so nothing was stored).
- A throwaway account was created through the admin API, promoted to super admin and removed again. It
  signed in with a password, read its own role (what the CMS does after sign-in), read the leads and the audit
  log, and signed in with a one-time recovery link. Using the same link a second time was refused. (The first
  attempt hit a 30-second limit in the tooling and left that throwaway account behind. It was found and
  removed, and the test was split into smaller steps.)

After the switch, on `www.infeara.com`:

- `POST /api/contact` answered `202`, the lead arrived in the new project, and the response header read
  `bom1::bom1::…`. `/admin/login` reads `iad1::bom1::…` (an edge in the US, the function in Mumbai).
- A service page, the legal pages and the sitemap render as before. The test lead and its audit row were
  deleted, so the new project holds no leads.

The leads copy, before it ran and after:

- **Rehearsed first** on a throwaway Postgres built from this repository's migrations, with the `http` extension
  replaced by a stub that answered like the old project. The data was awkward on purpose: quotes, new lines, a
  pipe, a backslash, a tab, emoji, Tamil text, empty strings, nulls, mixed-case email addresses. The copy matched
  its source column for column. A second run added nothing and left an edit made in between alone. Paging, a
  legacy key, a table with different columns and an empty source all worked. Fourteen refusals and failures (a
  wrong key, a missing notes table, a count that did not add up, stored data that differed from what was read, a
  failure halfway through writing) each left the database exactly as it was, with the triggers back on. That
  harness is not kept in the repository.
- **On the live project** the script's own check passed (every column of every row it added equals what it
  read). Independently: the public key reads 0 rows from `leads`, `lead_notes`, `audit_log` and `profiles` (the
  same question was asked before, when the tables were empty and the answer proved nothing); the owner's account
  sees 4 leads, 2 notes and 30 audit lines; the original dates are intact, and the stamp trigger did not rewrite
  the notes' dates; no note is without its lead; no trigger is left switched off; the `http` extension is gone;
  every table still has row-level security.

## Not moved

The leads were the last thing of substance in the old project. What did not come across, all of it still there:

- **The old audit log**: 47 lines, 11 of them about the leads (their creation and edits) and the rest about the
  seed and about content edits. The new log starts with the 29 lines its own seed wrote, plus the one `import`
  line. It can be copied in as well if the owner wants the trail; nothing needs it to work.
- **The old owner account and its password.** It was the only account over there. It was recreated here with no
  password (see "The owner's login").
- **The original leads and notes.** They were copied, not moved: the four originals are still in the old project.

Counted on 28 November with the old project's key (counts only, nothing else read): there are **no drafts,
scheduled or archived rows** (every content table over there has exactly the rows that were copied), and **no
uploaded files** (its media table has no rows and both storage buckets are empty).

**The old project's secret key** is still in Vercel as `OLD_SUPABASE_SERVICE_ROLE_KEY`. It was read once, to copy
the leads, so it was shown in the working session's logs. Revoke it (below): nothing needs it any more.

## What the owner still has to do

1. **Give the website its service key**, so that *Create account* and *Send invitation* work again. In
   Supabase: *Project Settings → API Keys*, the secret key named `vercel_production` (made for this), copy it.
   In Vercel: *Settings → Environment Variables*, add `SUPABASE_SERVICE_ROLE_KEY` for Production, mark it
   **Sensitive**, then redeploy. Until then `/admin/users` says the key is not set; nothing else is affected.
2. **Then disable the legacy API keys** of the new project (*API Keys → Legacy*). The legacy `service_role` key
   was shown in the working session that did this move, so treat it as exposed. Do step 1 first: the site must
   not depend on it.
3. **Revoke the old project's secret key**, then delete `OLD_SUPABASE_SERVICE_ROLE_KEY` from Vercel. In the old
   project (`plxnxfqudvvqmieptyei`): *Project Settings → API Keys → Secret keys*, delete or rotate the key. It was
   shown in the working session's logs when the leads were copied. The copy is verified and nothing else is left
   to carry, so do it soon; if the site is ever rolled back, a new key takes a minute to make.
4. **Set up email.** The built-in sender is limited to a couple of messages an hour and only reaches members
   of the Supabase organisation. Add an SMTP provider under *Authentication → Emails*, and set the *Reset
   Password* template to `{{ .SiteURL }}/admin/reset-password#token_hash={{ .TokenHash }}&type=recovery` as the
   README says, so a reset link works in any browser. Until then a reset email may not arrive.
5. **Retire the old project** after a few weeks of the new one behaving: pause it, later delete it. Look at
   `/admin/leads` once more first, and decide whether its old audit log matters to you.
6. The database password of the new project was given to the owner once, in the chat, and is stored nowhere
   else. The website does not use it. Reset it under *Project Settings → Database* whenever direct access is
   wanted.

## The live content differs from the repository's wording in a few places

The old project never received some of the later migrations, so what it served, and what the new project now
serves, is older than the repository's seed:

- **Privacy policy and Cookie policy** still say `contact@infeara.com`. The rest of the site publishes no
  company address and routes enquiries through the form. `20261106160000_route_contact_through_form.sql` is a
  plain `replace()` and is safe to run when the owner agrees.
- **`it-infrastructure` and `outsourcing-remote-support`** still carry the older name, tagline and summary
  ("IT Outsourcing & Remote Support"). **Do not run `20261106120000_service_hierarchy.sql` as it is:** it
  overwrites `seo_title` on `outsourcing-remote-support`, which was set by hand on the old project. Bring the
  wording across with a guarded refresh (`lib/content/copy-refresh.ts` and its generator) instead.
- **`industries`** differ in `sort_order` on all eight rows, and in `enterprise-offices.services`. A few
  summaries and search descriptions on the services differ too, as does `application-development.published_at`.

None of this changed at the switch: copying exactly was the point.

## Rolling back

1. In Vercel set `NEXT_PUBLIC_SUPABASE_URL` back to `https://plxnxfqudvvqmieptyei.supabase.co` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` back to the old project's publishable key
   (`sb_publishable_7mz3F3bBZTpmyldArIxLLg_mXZ8eo45`, public: it is in every page the old build sent). Rename
   `OLD_SUPABASE_SERVICE_ROLE_KEY` back to `SUPABASE_SERVICE_ROLE_KEY` (or remove the new one first, if step 1
   above was done). If the old secret key has been revoked since, make a new one in the old project and use that.
2. Make a new production deployment (a push to `main` does it). `NEXT_PUBLIC_*` values are baked in, so
   changing them without a build changes nothing. The last deployment on the old project was
   `dpl_7AqFicrudjaJ6B3xEX8n96MpJp2k`.
3. Enquiries and edits made on the new project after the switch stay there. Copy them back first if they
   matter, because the old project does not have them. The four old leads are in both projects.

## Doing it again, or doing the content copy again

`supabase/migrate/01-copy-live-content.sql` is kept as the record of how the public content was copied. Fill in
its two placeholders (the other project's reference and publishable key) and run it in the target project's SQL
editor with Role `postgres`. It **refuses to run once the target has staff accounts or leads**: from that point
the target is the live project, and copying over it would put older edits over newer ones. That is why it
cannot be run on the Mumbai project any more.

No secret belongs in this repository, and `tests/database-move.test.mjs` fails if a key, a token or a database
password turns up in a tracked file.

`supabase/migrate/02-copy-leads.sql` is the record of how the leads and their notes were copied. It needs the
other project's **secret** key, pasted into the SQL editor and nowhere else. It only ever sends `GET` requests, so
the other project is never changed; it only ever adds, so a lead or a note whose id is already here is skipped and
never overwritten (it is safe to run twice, and enquiries that arrived here since are safe); and it checks that
what it stored equals what it read, and undoes the whole run with an error if not. Its report is counts and
dates, never a name or a message.
