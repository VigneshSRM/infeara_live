# Database moved to Mumbai — 28 November 2026

The owner asked for the Supabase database to be in India ("supabase also change to india", after the
functions had been moved to Mumbai the day before). Supabase cannot change the region of a project that
exists ("Once you select a region for your project, you cannot change it", [Supabase: Available
regions](https://supabase.com/docs/guides/platform/regions)), so this was a move to a **new project** in
`ap-south-1` (South Asia, Mumbai), not a setting. This note records what was done, how it was checked, what
did **not** come across, what the owner still has to do, and why there is no way back to the old project.

## Where things are now

| | Project | Region | State |
| :--- | :--- | :--- | :--- |
| **Live** | `infeara-mumbai`, ref `kbelphvjlsvbsktgriwc`, organisation Alpha, free plan, Postgres 17 | **Mumbai, `ap-south-1`** | Serving the site since 21:00 UTC on 28 November 2026 (production deployment `dpl_FMrbcSLrJQBU3b7N1E3iJCA9b5tn`). |
| Old | ref `plxnxfqudvvqmieptyei` | Sydney, `ap-southeast-2` | **Deleted by the owner on 28 November 2026**, once the content and the leads had been copied and checked. Its address no longer resolves (checked at 22:37 UTC). It was only ever read from. Before it went, the live site's pages and scripts, the repository and the team's other Vercel project were checked: none referred to it. |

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

The old project was deleted by the owner on 28 November 2026, after the content and the leads had been copied and
checked, so nothing in it can be copied any more. What was left behind in it, and is therefore gone:

- **The old audit log**: 47 lines, 11 of them about the leads (their creation and edits) and the rest about the
  seed and about content edits. The new log starts with the 29 lines its own seed wrote, plus the one `import`
  line. Nothing needs the old lines to work.
- **The old owner account and its password.** It was the only account over there. It was recreated here with no
  password (see "The owner's login").
- **The original leads and notes.** They were copied, not moved. The copies in Mumbai are now the only ones, and
  the owner has since worked on them there: the audit log shows two deleted and the other two closed on
  28 November, which is why the staff area shows fewer than the four that were copied.

Counted on 28 November with the old project's key, before it was deleted (counts only, nothing else read): there
were **no drafts, scheduled or archived rows** (every content table over there had exactly the rows that were
copied), and **no uploaded files** (its media table had no rows and both storage buckets were empty).

**The old project's secret key** was read once, to copy the leads, so it was shown in the working session's logs.
It died with the project, and the Vercel variable that held it (`OLD_SUPABASE_SERVICE_ROLE_KEY`) was deleted on
28 November. The three live variables were left alone.

## What the owner still has to do

1. **Give the website its service key**, so that *Create account* and *Send invitation* work again. In
   Supabase: *Project Settings → API Keys*, the secret key named `vercel_production` (made for this), copy it.
   In Vercel: *Settings → Environment Variables*, add `SUPABASE_SERVICE_ROLE_KEY` for Production, mark it
   **Sensitive**, then redeploy. Until then `/admin/users` says the key is not set; nothing else is affected.
2. **Then disable the legacy API keys** of the new project (*API Keys → Legacy*). The legacy `service_role` key
   was shown in the working session that did this move, so treat it as exposed. Do step 1 first: the site must
   not depend on it.
3. **Set up email.** The built-in sender is limited to a couple of messages an hour and only reaches members
   of the Supabase organisation. Add an SMTP provider under *Authentication → Emails*, and set the *Reset
   Password* template to `{{ .SiteURL }}/admin/reset-password#token_hash={{ .TokenHash }}&type=recovery` as the
   README says, so a reset link works in any browser. Until then a reset email may not arrive.
4. **Plan for backups.** The new project is on the free plan, which has no automatic backups (they are a
   paid-plan feature), and there is no old project to fall back on. A free project is also paused after about a
   week without activity, and a paused project fails every request until it is restored. See the next section.
5. The database password of the new project was given to the owner once, in the chat, and is stored nowhere
   else. The website does not use it. Reset it under *Project Settings → Database* whenever direct access is
   wanted.

## The live content differs from the repository's wording in a few places

The old project never received some of the later migrations, so what it served, and what the new project now
serves, is older than the repository's seed:

- **Privacy policy and Cookie policy** said `contact@infeara.com`, while the rest of the site publishes no
  company address and routes enquiries through the form. **Fixed on 29 November 2026** with
  `20261129160000_legal_contact_form.sql`: three paragraphs now read exactly as `lib/content/legal.ts` has them
  ("submitted through the website contact form"). It was rehearsed on the live project in a transaction that was
  rolled back, applied, and read back by hash; it touched nothing else in either document, and left the `terms`
  document and the "last updated" dates alone. The earlier `20261106160000_route_contact_through_form.sql` was
  not used, because a plain `replace()` would have left "can be sent to the website contact form". To undo it,
  swap the two wordings in the migration's guards: each old sentence is in the file.
  One more sentence in the privacy policy differs from the code and was left alone: the "Children" paragraph says
  "contact us and we will delete it" where the code says "submit a request through the website contact form and we
  will delete it". It names no address.
- **`it-infrastructure` and `outsourcing-remote-support`** still carry the older name, tagline and summary
  ("IT Outsourcing & Remote Support"). **Do not run `20261106120000_service_hierarchy.sql` as it is:** it
  overwrites `seo_title` on `outsourcing-remote-support`, which was set by hand on the old project. Bring the
  wording across with a guarded refresh (`lib/content/copy-refresh.ts` and its generator) instead.
- **`industries`** differ in `sort_order` on all eight rows, and in `enterprise-offices.services`. A few
  summaries and search descriptions on the services differ too, as does `application-development.published_at`.

None of this changed at the switch: copying exactly was the point. The SEO work in PR #27 later aligned the
FAQs and the Chennai managed-IT article in the live CMS with the repository. The two points that remain (the
services' older wording, and the industries) were still true when checked again on 29 November.

## No way back to the old project

The old project is deleted, so the site cannot be pointed back at it. If the Mumbai project ever has to be
replaced, build a new one the way this move did: create a project in `ap-south-1`, apply the schema, grants, seed
and content migrations from this repository, and put the new `NEXT_PUBLIC_SUPABASE_URL` and publishable key in
Vercel. `NEXT_PUBLIC_*` values are baked into a build, so that needs a new production deployment. The two scripts
in `supabase/migrate/` copy from a project that is still alive, so they only help if the copy is made before the
source is deleted.

With nothing to fall back on, keep a copy of what cannot be rebuilt from this repository. That is the leads and
their notes: download them as CSV from the Supabase table editor now and then, or move the project to a plan
with backups.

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

Both scripts read from a source project that has to be alive. The old Sydney project is deleted, so today they have
nothing to read from; they stay as the record of how the move was done, and for the next one.

## New tables get broad default privileges (found 29 November 2026)

When the Careers table was rehearsed in this project, a table created in `public` came out holding every
privilege for `anon`, `authenticated` and `service_role`: the project's default privileges hand them to each new
table. The tables made earlier show the same for `anon` and `authenticated` (DELETE, INSERT, REFERENCES, SELECT,
TRIGGER, TRUNCATE and UPDATE on, among others, `leads`, `profiles`, `case_studies` and `white_papers`).

**Why it is not an open door today.** Row-level security is on for every table, and the policies decide.
Checked on the live project as a visitor: no rows come back from `leads`, `profiles` or the audit log, and a
visitor's write to them is refused. TRUNCATE is not something the Data API can send. But that makes the policies
the only lock: the grant is not a second one, and a table that were ever created without row-level security
would be readable and writable by anyone holding the public key.

**What was done.** The Careers migration takes the defaults back first (`revoke all` on its own table from
`anon` and `authenticated`) and then grants exactly what its policies use: visitors read, signed-in staff
manage. Nothing else was changed.

**What is not done, and is the owner's call.** Tightening the older tables the same way (revoke, then grant what
each policy needs), and changing the project's default privileges so that a new table starts with none. Both
change a live database that holds the leads, so neither was made unasked.
