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
| Old | ref `plxnxfqudvvqmieptyei` | Sydney, `ap-southeast-2` | **Not touched.** Still holds the private data listed below. Keep it for a few weeks. |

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
sign-in is a one-time link that opens `/admin/reset-password` and lets the owner choose a password.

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

## Not moved

These stayed in the old project, which was not touched:

- **Leads and lead notes** sent through the contact form before the switch.
- **Drafts, scheduled and archived content.** Only what a visitor can see was copied.
- **The audit log** of the old project. The new one starts with the 29 rows the seed wrote.
- **Staff accounts other than the owner's, and everyone's passwords.** Colleagues need to be added again from
  `/admin/users`.
- **Uploaded files** in the `media` and `documents` buckets (the media library of the new project is empty).
  Pages and posts do not point at the old project's storage: no copied row contains its address.

The old project's service key is still in Vercel, renamed to `OLD_SUPABASE_SERVICE_ROLE_KEY` (its value was
not read), so that a later copy of this data remains possible with the owner's say-so, and a rollback does not
need it fetched again.

## What the owner still has to do

1. **Sign in** with the one-time link from the hand-over message and choose a password. A link works once and
   for an hour; ask for another if it has lapsed.
2. **Give the website its service key**, so that *Create account* and *Send invitation* work again. In
   Supabase: *Project Settings → API Keys*, the secret key named `vercel_production` (made for this), copy it.
   In Vercel: *Settings → Environment Variables*, add `SUPABASE_SERVICE_ROLE_KEY` for Production, mark it
   **Sensitive**, then redeploy. Until then `/admin/users` says the key is not set; nothing else is affected.
3. **Then disable the legacy API keys** of the new project (*API Keys → Legacy*). The legacy `service_role` key
   was shown in the working session that did this move, so treat it as exposed. Do step 2 first: the site must
   not depend on it.
4. **Set up email.** The built-in sender is limited to a couple of messages an hour and only reaches members
   of the Supabase organisation. Add an SMTP provider under *Authentication → Emails*, and set the *Reset
   Password* template to `{{ .SiteURL }}/admin/reset-password#token_hash={{ .TokenHash }}&type=recovery` as the
   README says, so a reset link works in any browser. Until then a reset email may not arrive.
5. **Decide what to do with the old private data**: copy the leads and notes across, or leave them. Copying
   needs the old project's service key (it is in Vercel as `OLD_…`) and the owner's explicit word.
6. **Retire the old project** after a few weeks of the new one behaving: pause it, later delete it, and delete
   `OLD_SUPABASE_SERVICE_ROLE_KEY` from Vercel.
7. The database password of the new project was given to the owner once, in the chat, and is stored nowhere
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
   `OLD_SUPABASE_SERVICE_ROLE_KEY` back to `SUPABASE_SERVICE_ROLE_KEY` (or remove the new one first, if step 2
   above was done).
2. Make a new production deployment (a push to `main` does it). `NEXT_PUBLIC_*` values are baked in, so
   changing them without a build changes nothing. The last deployment on the old project was
   `dpl_7AqFicrudjaJ6B3xEX8n96MpJp2k`.
3. Enquiries and edits made on the new project after the switch stay there. Copy them back first if they
   matter, because the old project does not have them.

## Doing it again, or doing the content copy again

`supabase/migrate/01-copy-live-content.sql` is kept as the record of how the public content was copied. Fill in
its two placeholders (the other project's reference and publishable key) and run it in the target project's SQL
editor with Role `postgres`. It **refuses to run once the target has staff accounts or leads**: from that point
the target is the live project, and copying over it would put older edits over newer ones. That is why it
cannot be run on the Mumbai project any more.

No secret belongs in this repository, and `tests/database-move.test.mjs` fails if a key, a token or a database
password turns up in a tracked file.
