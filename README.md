# Infeara Technologies — website

Production website for Infeara Technologies (Chennai). One Next.js application serves the
public marketing site and the `/admin` CMS.

**Current state:** the public site is complete — 36 published routes plus a 404, a 410 for two
retired account routes, and a 301 for every legacy URL. The CMS is built: Supabase Auth,
Postgres with row-level security, three staff roles, an audit trail and a media library. The
site is open to search engines (since 21 November 2026; `SITE_INDEXABLE=false` closes it, see
[Launch gate](#launch-gate)). The database migration must be applied once (see [Content management](#content-management)).

## Stack

| Layer | Choice |
| :--- | :--- |
| Framework | Next.js 16.4.5 (App Router, Turbopack), React 19.3.1, TypeScript |
| Styling | Tailwind CSS v4, design tokens in `app/globals.css` |
| Fonts | Inter (body), Manrope (UI headings), Space Grotesk (display), self-hosted variable faces in `app/fonts` via `next/font/local` |
| Data | Supabase — Auth, Postgres with RLS, Storage |
| Hosting | Vercel |

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dev                  # http://localhost:3000
npm run build && npm run start
```

The three variable faces are checked into `app/fonts`, so a build needs no network access. To
refresh them from the `@fontsource-variable` packages, run `node scripts/sync-fonts.mjs`.

## Environment

| Variable | Purpose |
| :--- | :--- |
| `SITE_URL` | Canonical origin used by metadata, sitemap, Open Graph and JSON-LD. |
| `SITE_INDEXABLE` | Leave it out: search engines are let in. `true` opens the site everywhere, any other value (`false`) closes it: `noindex, nofollow` on every page, an empty sitemap and `Disallow: /`. Not set: open, except on a Vercel preview deployment. See [Launch gate](#launch-gate). |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public project URL and publishable key. Required for the CMS and for database-backed content. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only. Needed only to invite users from the CMS; never exposed to the browser. |
| `NEXT_PUBLIC_GA4_ID` | GA4 measurement ID (`G-…`). Loaded in the visitor's browser only after they press **Allow analytics**. It is baked into the build, so changing it needs a new deployment. |
| `GA4_PROPERTY_ID` | Server-only. The numeric **Property ID** of the same GA4 property (not the `G-…` ID). With the next variable it lets the CMS Overview read visitor numbers back. |
| `GA4_SERVICE_ACCOUNT_JSON` | Server-only secret. The whole JSON key of a Google service account that is a Viewer on that property. In Vercel mark it **Sensitive**. |

Without the Supabase variables the public site renders the checked-in seed content and the
CMS shows a setup notice. Without the two `GA4_…` server variables the CMS Overview shows a
setup card in place of visitor numbers; nothing else changes.

## Hosting region

Where the site's server-side code runs (Vercel Functions: the page renderer, the five-minute page rebuilds,
the staff area and the contact form's API) is set in `vercel.json`:

```json
{ "regions": ["bom1"] }
```

`bom1` is Mumbai, India. Vercel's default is `iad1`, Washington, D.C., where this project ran until
27 November 2026. The owner asked for India. The setting lives in code because the connected Vercel tooling
cannot change a project's Function Region, and a file in git is reviewed and survives a stray click.

- **The Hobby plan allows one region.** A second entry makes the deployment fail before the build starts, so
  `tests/hosting-region.test.mjs` insists on exactly `["bom1"]`. It also fails if a route picks its own
  region or the edge runtime.
- **Pages and files that Vercel caches are served from the edge nearest each visitor, wherever the functions
  run.** The region decides where the uncached work starts: the staff area, `POST /api/contact` and the
  rebuilds.
- **The database is in Mumbai too.** Since 28 November 2026 the site reads and writes a Supabase project in
  `ap-south-1` (South Asia, Mumbai). Until then it was a project in Sydney (`ap-southeast-2`). Supabase cannot
  change a project's region, so this was a move to a new project: `notes/supabase-mumbai-migration.md` records
  what was copied (the public content, then on the same day the four leads and the two notes on them), what
  was not (the old audit log, which only holds history, and the old owner account; there were no drafts and no
  uploaded files), what the owner still has to do, and why there is no way back. The old Sydney project was only
  ever read from, and the owner deleted it on 28 November 2026 once everything had been copied and checked. A
  request is now served and queried inside India. Pages are still cached on Vercel's edge near each visitor and
  analytics is run by Google and by Vercel, so no page may claim that *all* data stays in India.
- **`SUPABASE_SERVICE_ROLE_KEY` is not set in production yet.** The new project's secret key (named
  `vercel_production` in its API Keys) has to be added by the owner, as a Sensitive variable, then redeployed.
  Until then *Create account* and *Send invitation* in `/admin/users` say the key is missing; nothing else is
  affected. The old project's key died with the old project, and the Vercel variable that held it was
  deleted.

`notes/hosting-region.md` has the evidence, how to check the live region after a deployment (`regions` in the
deployment record, and the second part of the `X-Vercel-Id` header), and how to check the database's region.
`supabase/migrate/01-copy-live-content.sql` is the script that copied the public content across; it refuses to
run on a project that already has staff accounts or leads. `supabase/migrate/02-copy-leads.sql` copied the
leads and their notes: it only reads from the other project, only adds here (an id that already exists is
skipped, never overwritten) and undoes the whole run if what it stored differs from what it read.

## What the site says about where Infeara is

**Infeara has no public physical office address.** The owner confirmed the service model on 29 November
2026: hybrid delivery, combining remote management with onsite service when a task or project requires
physical access. Client discussions are arranged online or at the client's premises. Chennai is the
operating base, not a customer-facing office.

- The **About** page has a section for it ("How we are set up"), repeats it in "Where we work" (`Office:
  None`) and in "What we do not claim". Its search description says it too.
- The **Contact** page says `Office: None. We are a virtual company, so we meet online or at your site.`
  where a visitor looks for an address, and the **footer** says `Virtual company, no office.` on every page.
- Nothing may imply premises: no street address, no "visit us", no "our office". `npm run test:http`
  fails if a public page says "our office", "Infeara's office", "our headquarters", "visit our premises" or
  "Infeara is headquartered". Words about a *client's* offices or headquarters, or about other companies, are
  fine.
- The home city, Chennai, is still named as the base. It is a city, not an office.
- **CMS is the live source of truth.** The `infeara-mumbai` Supabase project in Mumbai
  (`ap-south-1`), under the Alpha organisation, holds the published page content. The hybrid delivery
  statements were updated in the relevant published CMS FAQs, service FAQs and Chennai managed-IT blog
  sections on 29 November 2026. The code fallback is aligned in `lib/content/copy-refresh.ts` and
  `lib/content/index.ts`; do not edit already-applied seed files to change live copy. The Chennai
  comparison article now distinguishes a headquarters from a company-stated operating base and
  explicitly notes that Infeara has no public office address.

## Structure

```
app/
  page.tsx                 homepage (16 sections)
  services/<hub>/[slug]    the 18 sub-services under Cybersecurity, Cloud & Datacenter,
                           AI Automations and Application Development (database-managed)
  industries/[slug]        8 sector pages
  insights/[slug]          editorial guides
  blogs/[slug]             posts (database-managed)
  case-studies/[slug]      case studies (database-managed)
  white-papers/[slug]      PDF white papers (database-managed)
  legal/[slug]             privacy, terms, cookies
  about, approach, why-infeara, partners, sla, faq, careers, contact
  careers/opportunities/[slug]  one open role: description, facts, application form (database-managed)
  llms.txt                 plain-text description of the site for AI tools (route handler)
  og/[...path]             the picture shown when a service, guide, post, case study or industry page is shared
  api/contact              validated form; writes to the leads table
  admin/                   CMS (login, dashboard, content, leads, media, audit, users)
  login, forgot-password   route handlers returning 410 Gone
components/site/           shared layout, cards, figures, forms, consent
components/admin/          CMS form and navigation primitives
lib/content/               typed content + Supabase reads with seed fallback; nav.ts builds the header menu
lib/auth/dal.ts            session → staff identity and permission checks
lib/admin/                 server actions, form helpers, error mapping
lib/redirects.ts           legacy URL map (see below)
supabase/migrations/       schema, roles, RLS, audit triggers, storage policies
supabase/seed.sql          generated content parity seed
supabase/apply/            single-statement copies of the SQL you paste by hand (03 to 08 are committed)
scripts/generate-seed.mjs  regenerates the seed from lib/content
scripts/generate-resource-seed.mjs  the same for sub-services, blogs and case studies (script 05)
scripts/generate-blog-migrations.mjs  one additive migration per blog post added later (script 06)
scripts/generate-copy-refresh-migration.mjs  the wording changes of lib/content/copy-refresh.ts as guarded UPDATEs (script 07)
scripts/sync-fonts.mjs     refreshes app/fonts from @fontsource-variable, and assets/og from @fontsource/manrope
notes/                     build log, live-site audit, QA evidence
```

Content accessors in `lib/content/index.ts` are async and read from Supabase. If the database
is unreachable or the schema has not been applied, they fall back to the checked-in TypeScript
seed so a build never fails. Once the tables exist, an empty table really is empty — the seed
is not resurrected.

### Images

`Figure` and `Schematic` render photography from `public/site/` through
`next/image`, in the 1200x760 frame the original placeholder drawings used, so no page layout
changed. Which photograph a placeholder gets is decided in one place, `lib/site-images.ts`:

- a `Figure` is picked by the numeric `seed` its page already passes (1-9 are the practice
  pages, 11-18 the sector pages, the rest are the fixed pages);
- a `Schematic` is picked by its `label`, with the eight sector "Service map" frames resolved
  from the caption, which names the sector.

Every page therefore shows two different photographs, and each one carries descriptive alt text
taken from the library entry while the caption stays in the `figcaption`. To change a picture,
drop the file in `public/site/`, add it to `siteImages`, and repoint the seed or label — no page
needs editing. Licensed photography can replace any entry the same way.

### The Technical resources menu

The **Technical resources** item in the header is a dropdown of four pages: Insights
(`/insights`), Blogs (`/blogs`), Case Studies (`/case-studies`) and White Papers
(`/white-papers`). The menu is the `nav` array in `lib/content/site.ts`, and the footer's
Resources column is `footerColumns` in the same file. A menu that has a hub page sets
`overviewLabel` to get a closing link to its own `href` ("All services"); Technical resources has
no hub page, so it has no closing link. Case Studies is also still listed under About.

The four service groups in the **Services** dropdown (Cybersecurity, Cloud & Datacenter, AI
Automations, Application Development) are the one part of the menu that is not written in
`site.ts`: their sub-services come from the database, so the menu always matches the pages (see
[Sub-services, blogs, case studies and white papers](#sub-services-blogs-case-studies-and-white-papers)).

## Content management

### First setup (one-time)

1. Create a Supabase project, then copy the project URL and **publishable** key
   (`sb_publishable_…`) into `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`. If you want to create accounts from the CMS, also set
   `SUPABASE_SERVICE_ROLE_KEY` to the project's **secret** key (`sb_secret_…`, or the legacy
   `service_role` JWT). It is server-only and must never be exposed to the browser.
2. Apply the schema, then the seed. The migration creates the tables, roles, policies, audit
   triggers and the public `media` storage bucket. The seed copies the frontend content in and
   skips any table that already has rows, so it is safe to re-run. That also means it only ever
   fills an empty table: it never adds a page that is missing from a table that already has
   rows, so a database seeded before a page existed does not get it by re-running the seed (see
   [Core services missing from the site](#core-services-missing-from-the-site)).

   The dashboard SQL editor splits a pasted script into statements and can cut a
   `create policy … for update …` statement in half (`syntax error at or near "for"`). If that
   happens, use the single-statement wrappers instead - each file is one `do $$ … $$` block
   holding the real script as base64, so nothing can split it:

   ```bash
   node scripts/make-apply-blobs.mjs
   ```

   Then paste `supabase/apply/01-schema.sql` into a **new** SQL editor tab and run it, followed
   by `supabase/apply/02-seed.sql`. Both should report "Success. No rows returned."

   Alternatively, with a personal access token (`sbp_…`, not an API key):

   ```bash
   SUPABASE_ACCESS_TOKEN=sbp_... node scripts/apply-sql.mjs \
     supabase/migrations/20261106090000_cms_schema.sql supabase/seed.sql
   ```

   The internal notes chat on leads has its own file,
   `supabase/migrations/20261109210000_lead_notes.sql`. Run it in the SQL editor with
   **Role: postgres**, after the schema. It is safe to run again. If the editor splits it and
   reports a syntax error, paste `supabase/apply/03-lead-notes.sql` instead: the same SQL as a
   single statement, committed to the repository (the unit tests fail if the two ever differ;
   regenerate it with `node scripts/make-apply-blobs.mjs`). Until the file is applied the CMS
   keeps working: lead pages show the old single notes box and a short notice.

   A database that was seeded before AI Automations and Application Development existed needs
   one more file, `supabase/apply/04-core-services.sql` (readable copies:
   `20261106150000_split_automation_application_services.sql` and
   `20261110090000_publish_core_services.sql`). Run it with **Role: postgres**. A database made
   from the current seed already has both services, so skip the file there: it would only reset
   their text to the version in the repository. The symptom and the check are under
   [Core services missing from the site](#core-services-missing-from-the-site).

   Sub-services, blog posts, case studies and white papers are managed from the CMS once one more
   script has been run: `supabase/apply/05-resource-modules.sql` (readable copies:
   `20261110200000_resource_modules.sql` and `20261110200100_resource_modules_seed.sql`). Run it
   in the SQL editor with **Role: postgres**, after the schema. It creates the four tables, their
   grants, policies and audit triggers, and the `documents` storage bucket for white-paper PDFs,
   then copies in what the site shows today (18 sub-services, 3 blog posts, 3 case studies) so
   nothing disappears. It is safe to run again: it never overwrites anything, and it adds the starter
   rows only to a table that is completely empty. Until it
   has been run, the four new CMS screens show a notice that says so, and the site keeps showing
   its built-in copy of that content. Details are under
   [Sub-services, blogs, case studies and white papers](#sub-services-blogs-case-studies-and-white-papers).

   One blog post is added by a separate script, because 05 has already been run on the live
   database and only fills tables that are empty: `supabase/apply/06-blog-top-10-managed-it-chennai.sql`
   (readable copy: `20261111120000_blog_top_10_managed_it_chennai.sql`) adds **Top 10 Managed IT
   Services Companies in Chennai**. Run it the same way, with **Role: postgres**, after 05. It stops
   with a clear message if the blog table is missing, adds the post only if no post already has that
   address, and so is safe to run again: it never overwrites an edit made in the CMS. If the post is
   deleted in the CMS, running it again brings it back. The post shows on `/blogs` within five
   minutes of the script running (the pages refresh on a five-minute timer). Details are under
   [Top 10 Managed IT Services Companies in Chennai](#top-10-managed-it-services-companies-in-chennai).

   The SEO audit of 21 November 2026 also changed some wording that lives in the database, so it
   has its own script: `supabase/apply/07-seo-audit-copy.sql` (readable copy:
   `20261121120000_seo_audit_copy.sql`). Run it the same way, with **Role: postgres**, after 05.
   It puts the place name into the search titles of the 28 service and focused-service pages, gives
   four thin pages (Managed IT, Penetration Testing, Vulnerability Assessment, Cloud Disaster
   Recovery & Business Continuity) their fuller text, and shortens one blog title that was a
   character too long. A page is changed only while it still holds the wording it was seeded with,
   so a title or text edited in the CMS is never overwritten, and running it again changes nothing.
   Details are under [SEO audit fixes](#seo-audit-fixes-21-november-2026).

   Open roles are managed from the CMS once one more script has been run:
   `supabase/apply/08-careers.sql` (readable copy: `20261129120000_careers.sql`). Run it the same way,
   with **Role: postgres**, after 05 (it extends the SEO-manager guard that script installs). It
   creates one table, `job_openings`, with its policies, grants and audit trigger. It adds no roles:
   the website says there are no open roles until someone publishes one. It is safe to run again and
   touches no other table. Until it has been run, **Careers** in the CMS says so, and the website's
   careers pages show their "no open roles" state. Details are under
   [Careers: open roles](#careers-open-roles).

   Supabase no longer exposes new `public` tables to the API on its own: that is the default for
   projects created since 30 May 2026 and applies to every project from 30 October 2026. On such
   a project, also run `supabase/migrations/20261109120000_grant_data_api_access.sql` after the
   schema. It only adds the grants the policies already describe, so it is safe to run on any
   project and to repeat. Without it a correct sign-in cannot read its staff profile.
3. Under **Authentication → Users**, create your own account.
4. Promote it once in the SQL editor:

   ```sql
   update public.profiles
   set role = 'super_admin'
   where email = 'you@infeara.com';
   ```

   If it reports `UPDATE 0`, the address matched no profile: either it is spelled differently
   from the account you created, or the account was created before the schema was applied, so
   the signup trigger never made its profile. Use the statements under
   [Signed in, but the CMS will not open](#signed-in-but-the-cms-will-not-open), which create the
   missing profile as well.

5. Sign in at `/admin/login`.

Regenerate the seed after editing `lib/content` with `node scripts/generate-seed.mjs`.

### Roles

| Role | Can do |
| :--- | :--- |
| Super admin | Everything, including user roles and deleting content. |
| Editor | Create, edit, publish and delete content, leads and media. |
| SEO manager | Edit SEO title, meta description and publish dates only. |
| Pending | No access. Every public signup lands here. |

Roles are enforced in the database, not just the UI. Content tables use RLS for staff reads
and editor writes; a trigger (`enforce_seo_manager_columns`) rejects any non-SEO column change
from an SEO manager. Public visitors can read published rows only, and can insert a lead but
not read one back.

### Publishing behaviour

- Public content pages revalidate every 5 minutes (`export const revalidate = 300`). Saving in
  the CMS also revalidates the affected paths immediately.
- Draft and archived rows never reach the public site. A `published_at` in the future keeps a
  published row hidden until that time; the admin picker treats input as IST (`+05:30`).
- Slugs are frozen after creation so published URLs do not break. Insights, sub-services, blog
  posts, case studies and white papers allow new slugs without a deploy (a new page is built the
  first time it is visited); services, sectors and legal pages are prebuilt from the database
  at build time.
- Every insert, update and delete on content and leads is written to `audit_log` with the
  actor and changed fields. The log is readable by staff and written only by the database.

### Sub-services, blogs, case studies and white papers

Four content types are edited in the CMS, next to Insights, and shown at their usual addresses:

| CMS screen | Public pages | Notes |
| :--- | :--- | :--- |
| Sub-services | `/services/<service>/<slug>` and the lists on each service page and on `/services` | 18 to start: Cybersecurity 4, Cloud & Datacenter 7, AI Automations 4, Application Development 3. The service group is chosen on creation and fixed afterwards. |
| Blogs | `/blogs`, `/blogs/<slug>` | Posts: a title, an excerpt, sections, related service links and a picture. A post can hold links, bullets and sub-headings (see Text in a blog post below). |
| Case studies | `/case-studies`, `/case-studies/<slug>` | Three representative studies to start. |
| White papers | `/white-papers`, `/white-papers/<slug>` | A PDF uploaded in the CMS, or a link to a file kept elsewhere. |

Insights (`/insights`) stays the place for the long-form guides. A blog post is a focused piece, mostly short; one of them is a ten-company list, which is longer, and says so in its reading time.

**Setup.** Run `supabase/apply/05-resource-modules.sql` once (see First setup). Until then each new
screen explains what to run and the website uses its built-in copy. Existing content is
database-first: once the tables exist, a page that is not published is not shown, and the built-in
copy never brings it back. The built-in copy is used only when Supabase is not configured, a table
is missing, or a read fails.

**Lists.** Every table in the CMS searches, filters and pages in the database: Leads, Users and
roles, Practices, Sectors, Insights, Legal documents, FAQ groups, the audit log, and the four modules
above. It is 20 rows a page (the audit log shows 40), with the search, filters and page number in the
address (`?q=…&status=…&page=…`) so a view can be bookmarked or shared. Content lists filter by status:
All, Published, Scheduled (published, with a date still ahead), Draft or Archived. Published includes
the scheduled ones, as the badges do. Sub-services also filter by service and case studies by kind. A
filter change starts again at page 1, and a page number past the end shows the last page.

| List | Search looks in | Filters |
| :--- | :--- | :--- |
| Leads | name, email, company, phone, topic, message | The status buttons, each showing how many enquiries match the current search, and when it arrived (last 24 hours, 7, 30 or 90 days). |
| Users and roles | name, email | Role. A notice above the list counts the accounts waiting for access and links to them, and changing a role returns to the same view and page. |
| Practices | name, short name, slug, tagline | Status. |
| Sectors | name, slug, tagline | Status. |
| Legal documents | title, slug, label, description | Status. |
| FAQ groups | title, introduction (not the text of the questions) | Status. |
| Audit log | the actor's email, the record id | Record type, action (created, updated, deleted) and when (last 24 hours, 7 or 30 days). |

The Practices screen still warns when one of the six core services is hidden from visitors, and it
judges that from its own read of those six rows, so a search or a page never causes a false warning.
The Media library is a gallery of images with an edit form on each, not a table, and is not paged.

**Rules, enforced by the database and not only by the screens.**

- Visitors see only rows that are published and whose publish date has arrived.
- Super admins and editors create, change and delete. An SEO manager can read everything and change
  only the SEO title and description. They cannot create or delete.
- The address (slug) of a page is fixed once it exists; a sub-service's service group is fixed too.
- A **representative** case study names no client and carries no figures. A **client** case study needs
  the client's name and recorded approval before it can be published. Nothing on these pages invents
  a client, a figure or an outcome.
- A published white paper must have a PDF or a link to one.
- A post or paper published with no date is dated the moment it is published, so its date on the site
  is the day it went live. Dates are shown as the Indian calendar day.
- Every create, change and delete is written to the audit log.

**White-paper PDFs.** Choose the PDF in the editor: it is uploaded from the browser straight to
Supabase Storage (the `documents` bucket, PDF only, up to 25 MB) and attached when the paper is
saved. The upload does not pass through the app, because a CMS form is limited to 1 MB. Readers open
the file from the paper's page with no form in front of it; the bucket is public, so anyone with the
link can open the file. A replaced PDF, a removed PDF and a deleted paper all delete the stored file.

**Pictures.** Sub-services and blog posts pick one of the site's photographs by number
(`lib/site-images.ts`, shown in the editor as a preview). Uploading a cover image is not built yet.

**Header menu and contact form.** The sub-services under each service in the header menu, and the
service choices in the contact form, are the published sub-services, in their saved order, so adding,
renaming, reordering, unpublishing or deleting one needs no code change and cannot leave a dead
link behind. Saving or deleting a sub-service refreshes every page. The rest of the menu is still
`nav` in `lib/content/site.ts`, and so is the 404 page's copy of it, which is rebuilt at each deploy.

**Changing the starter content in code.** The starter content is in `lib/content/` (`subservices.ts`
with its older source files, `blogs.ts`, `case-studies.ts`). After editing any of it, regenerate the
scripts: `node scripts/generate-resource-seed.mjs`, then `node scripts/make-apply-blobs.mjs`. The unit
tests fail if the committed SQL no longer matches. A database that already has rows is not changed by
re-running script 05; edit those rows in the CMS.

The three starter blog posts (`starterBlogPosts` in `blogs.ts`) are what 05 seeded, and that
migration is never edited again. A post added later goes in `laterBlogPosts`, with an entry in
`scripts/generate-blog-migrations.mjs` that gives it its own migration and its own paste-ready script
(then `node scripts/generate-blog-migrations.mjs` and `node scripts/make-apply-blobs.mjs`); a test
fails if the entry is missing. The blog fallback in code is both lists together.

**Text in a blog post.** In the editor each section has a heading and a box of paragraphs, one per
line. Four conventions turn a line into more than plain text:

| Type | You get |
| :--- | :--- |
| `### Heading` | A sub-heading inside the section. |
| `- item` | A bullet. Bullets that follow one another make one list. |
| `[text](https://example.com)` | A link to another site; it opens in a new tab. `[text](/contact)` is a link to a page on this site. |
| `**text**` | Bold. |

Anything else is shown exactly as typed. A link address that is not `https://`, `http://` or a path
that starts with one `/` (so not `javascript:` and not `//other.site`) is refused when saving, and if
one ever reached the page it would show as text, never as a link. The page builds its elements from
the parsed text and never inserts it as HTML.

**One page per keyword.** Do not publish a second list for a search that a post already answers
("Best managed IT companies in Chennai" next to "Top 10 Managed IT Services Companies in Chennai"):
two near-identical pages compete with each other. Update the existing post in place. The blog
editor says so under the title, and `tests/blog-directory.test.mjs` fails if two shipped posts overlap
on subject.

### Top 10 Managed IT Services Companies in Chennai

`/blogs/top-10-managed-it-services-companies-in-chennai` lists ten companies and links to each one's
official website. A list of other companies is held to a stricter standard than a guide, and the
tests pin it:

- **Criteria, not a ranking.** Five published criteria (a Chennai head office; managed IT as a
  published service line; business customers; details a reader can check; still operating). The
  companies are in alphabetical order, the page says position means nothing, and no sentence calls a
  company the best, the leader or the first. Revenue, size, awards, reviews and advertising were not used.
- **Everything is the company's own claim, attributed to it.** Each entry has a description, services,
  a location and an official website. The facts were read from each company's own website on 11
  November 2026 (for one company's head office, from its owner's announcement, which that entry
  names) and the page says so. `notes/chennai-managed-it-sources.md` records the pages read,
  who was left out and why, and how to re-check.
- **Infeara is one of the ten because it meets the same criteria,** written in the same format and
  in alphabetical order, with the publisher's interest declared in the first section. It makes no
  certification, client or figure claim that its own FAQ says it will not make.
- **The Infeara enquiry is separate**: the last section, "Talk to Infeara about managed IT", is a short
  pointer. It links to the Managed IT page from inside a sentence ("its [managed IT services] page") and
  to `/contact`, and it does not restate the service: the page describes it, so the guide stays
  informational. The list itself contains only the ten outside links.
- **Structured data.** Each blog post carries `BlogPosting` (schema.org's Article subtype for blog
  posts) with a headline, description, picture, author, publisher, dates (midnight India time, with
  the offset) and its address, and `BreadcrumbList` (Home, Blogs, the post) with absolute addresses.
  Both are built in `lib/seo/schema.ts`, and `<` is escaped in the JSON so a title cannot close the
  script tag.

It is dated 11 November 2026. Companies change, so re-check the list every few months (see the note),
and change the dates in the post when you do.

### Managed IT: the commercial landing page

`/services/managed-it` is the page that sells the primary practice, and the one the Chennai guide
points to. Two kinds of content make it up, and they are edited in different places:

| What | Where it lives | How it changes |
| :--- | :--- | :--- |
| The service's own record: summary, introduction, the eight deliverables, outcomes, the nine questions, the search title and description | The database (`services`, slug `managed-it`) | Admin → Resources → Services |
| **Scope** (systems managed, and what is outside the standard scope), **Delivery from Chennai** (remote first, onsite by arrangement, the facts at a glance, the monsoon planning note), **Industries we support**, **How support works** | Code: `lib/content/managed-it.ts` (the words), `components/site/ManagedItSections.tsx` (the layout) | A change to the code, then a pull request |

- The four built sections come after the shared "Delivery model" block and before the questions
  (`ServiceDetailPage` takes them as `after`; no other service page uses that slot).
- **Industries are not typed in.** The page lists the sectors whose own page lists managed IT among its
  services, so editing a sector in the admin changes this page within five minutes.
- **The support model is written once**, in `lib/content/support-model.ts`: the four severities, the
  escalation path and the monthly report. `/sla` and this page both read it. Response numbers are
  deliberately absent from both: they are set per client in the service schedule.
- **Every line restates something the site already says** (the service's questions, `/about`,
  `/contact`, `/sla`), or something read from a named source: the Chennai planning note's monsoon season
  and the December 2015 floods come from World Weather Attribution, and what December 2023 did to the city
  from BBC News. There is no figure, client, certification or office.
  `tests/managed-it-landing.test.mjs` pins all of it, and `npm run test:http` fails if any page claims an
  office.
- **What a visitor can still not read here** is what only the owner knows: the part of Chennai the team
  visits at short notice, an onsite response commitment, languages, the sizes of organisation served. The
  page says what is true today; add the rest under the heading it belongs to, once it is true.
- Three small pieces of the record changed by migration, not by hand:
  `supabase/migrations/20261208150000_managed_it_landing_page.sql` (made by
  `scripts/generate-managed-it-landing-migration.mjs`; rollback in
  `supabase/rollback/11-managed-it-landing-page-rollback.sql`). It rewrites the search description, one
  question ("Where is managed IT delivered from?" became "Do you provide managed IT services in
  Chennai?") and the guide's last section, and only while each still reads as it did on 8 December 2026,
  so a page edited in the admin is left as the editor wrote it. The words are in
  `managedItLanding` in `lib/content/copy-refresh.ts`, which the code fallback reads too.
- A migration does not tell Bing, so the pages are announced the first time they are saved in the admin
  (IndexNow, see `notes/indexnow.md`): open the page and the guide, press Save.

### Careers: open roles

`/careers/opportunities` lists the open roles, and each role has a page of its own at
`/careers/opportunities/<slug>` with its description, the facts about it and the application form.
Roles are added and managed in the CMS under **Careers**; none is in the code. The site never makes
one up: until someone publishes a role it says there are no open roles and offers the speculative
application.

| Where | What it does |
| :--- | :--- |
| `/admin/careers` | The list: search (title, slug, team, location), filter by status and type, a flag on any published role past its last day, **Applications** (the leads whose topic starts "Careers") and **New role**. |
| `/admin/careers/<id>` | The editor. The address is locked after the role is created. Editors and super admins can also delete a role; SEO managers see only the search listing. |
| `/careers` | The careers page; it counts the open roles. |
| `/careers/opportunities` | The list, with **View role** and **Apply** on each role, and the speculative application below. |
| `/careers/opportunities/<slug>` | One role. The form below it already has the role chosen. |

**What a role holds.** A title (3 to 100 characters: with "Careers — " in front it still fits the 120
characters a lead keeps as its topic), an address, a team, a location, a box to tick when the work
can be done entirely remotely, a type (full time, part time, contract or internship), an optional
experience line, an optional last day to apply, an order, a summary (up to 400 characters, shown in
the list), the full description (up to 12,000 characters; a blank line starts a paragraph), two lists
of up to 30 lines each (what the person will do, what we are looking for), an optional search title
and description, a status and a publish time. A role cannot be published without a description.
State only the real scope: no salary, benefit or perk that has not been agreed.

**When a role shows.** A visitor sees a role only while it is Published, its publish time has come
and its last day to apply (an India date) has not passed. A role past its last day leaves the website
by itself, and the CMS list flags it "Closed: not shown on the site". Drafts, archived, scheduled and
closed roles are private. The database enforces this with row-level security; the pages do not
merely hide them. Saving in the CMS refreshes the careers pages and the sitemap at once.

**Who can do what.** Super admins and editors create, change and delete roles. SEO managers can read
every role and change its search title and description, and the database refuses anything else.
Every create, change and delete is written to the audit log (filter it by `job_openings`).

**Applying.** Each form posts to the same `/api/contact` as the contact form, so an application
arrives in **Leads** with the topic "Careers — <role title>" (just "Careers" for a speculative
application) and the page it was sent from. A CV or portfolio link is added to the message. The form
takes no attachments, on purpose: there are no files to store or protect. Nothing is added to a
marketing list.

**Search engines.** A role page carries schema.org `JobPosting` data built only from what the page
shows (title, description, type, posting date, last day, the company). It has no salary and no street
address. A role marked remote says `TELECOMMUTE` and is open to applicants in India. Any other role
names the base city and region (Chennai, Tamil Nadu, India), because the company has no office to
name. The sitemap lists the open roles without a last-modified date, and the list page carries an
`ItemList` of links to them.

**Setup.** Run `supabase/apply/08-careers.sql` once (see First setup). Until then the CMS screen says
what to run and the website keeps its "no open roles" page. The built-in list in
`lib/content/careers.ts` is empty on purpose and is used only when Supabase is not configured, the
table is missing, or a read fails.

### Contact form and leads

`/api/contact` validates the submission, ignores honeypot hits, applies a best-effort
per-instance rate limit and inserts into `leads` using the anonymous publishable key. Staff
see the enquiries at `/admin/leads`: 20 a page, searchable, with filters for status and for how
recently they arrived (see Lists above). There they can set a status (new, contacted, qualified,
closed, spam) and keep internal notes as a chat (see below). Nothing on that screen is public.

### Overview: visitors and leads

`/admin` shows two live sections under the quick numbers.

**Website visitors** is read from Google Analytics through the Data API: active now, visitors,
new visitors, sessions, page views, average engagement time and engagement rate (each against
the previous period), a bar per day, and the top pages, channels, sources, countries, cities
and devices. The tabs switch between 7, 30 and 90 days (`?range=7|30|90`); days follow
Asia/Kolkata. Reports are cached for ten minutes (the "active now" figure for one minute, a
failure for 30 seconds), so a reload is cheap and the numbers can lag a little. Only visitors
who press **Allow analytics** on the cookie banner are counted. The consent rule is unchanged,
so these figures are lower than real traffic.

**Leads overview** comes from the database, so it works without Google: enquiries today, in the
last 7 and 30 days against the period before, how many are still **new** after a day, a bar per
day, the split by status, and the topics and pages people wrote from.

One-time Google setup (about ten minutes):

1. In Google Cloud (any project), open **APIs & Services › Library** and enable **Google
   Analytics Data API**.
2. In **IAM & Admin › Service accounts**, create a service account (it needs no roles), then
   **Keys › Add key › JSON**. Copy the account's email address.
3. In Google Analytics, open **Admin › Property access management** and add that email as a
   **Viewer**.
4. In **Admin › Property details**, copy the numeric **Property ID**.
5. In Vercel add `GA4_PROPERTY_ID` (the number) and `GA4_SERVICE_ACCOUNT_JSON` (the whole key
   file, marked **Sensitive**) for Production, then redeploy.

Until that is done the Overview shows a setup card that lists what is set and what is missing.
When Google refuses a request the card names the likely cause and the fix. It never prints
Google's own error text.

| The card says | What to do |
| :--- | :--- |
| `GA4_PROPERTY_ID holds the G-… tracking id` | Use the numeric Property ID from **Admin › Property details**. |
| The Google Analytics Data API is switched off | Enable it in the same Google Cloud project as the service account (step 1). |
| The service account cannot read this property | Add the account's email as a Viewer (step 3) and check the Property ID. |
| Google rejected the service account key | Create a new JSON key and update `GA4_SERVICE_ACCOUNT_JSON`. |
| Google Analytics is limiting requests | The property's allowance is used up. Reports are cached, so it clears by itself. |

Check that tracking works with a private window: open the public site, press **Allow
analytics**, and look for yourself in Google Analytics under **Reports › Realtime**. The
measurement ID is read at build time and only in the Vercel environments it is added to
(Production, in this project), so preview deployments do not track.

### Vercel Web Analytics

A second, simpler count of visits, read in the **Vercel dashboard** (the project's **Analytics** tab), not in
this CMS. It is switched on in the Vercel project, and the site loads its script with the `@vercel/analytics`
package. It needs no environment variable.

- **Only after consent.** `components/analytics/VercelAnalytics.tsx` renders the package's component only once
  the visitor has pressed **Allow analytics**, the same choice that gates Google Analytics. Before that nothing
  is rendered and nothing is fetched, so the banner's "Nothing is loaded before you choose" stays true.
  Pressing **Essential only** keeps it off. If the choice is withdrawn while a page is open, the script
  (which cannot be unloaded) is refused every event until the next page load. Under `/admin` it is not
  rendered at all, even for a staff member who allowed analytics on the public site.
- **What Vercel says it collects.** From [Vercel's privacy page](https://vercel.com/docs/analytics/privacy-policy):
  it works "without using any third-party cookies", visitors are identified by a hash created from the
  incoming request, and a visitor session is discarded after 24 hours. A data point may hold the time, the
  page address and its route pattern, the referrer, filtered query parameters, the visitor's approximate
  location (country, region, city), the device's operating system, browser and type, and the script version.
  Vercel also tells customers to remove personal data from page addresses themselves, which is what the next
  point does.
- **What leaves the browser.** `lib/analytics/vercel-events.ts` decides, before each event is sent: never the
  CMS (any address under `/admin`), and the page address without its hash and with only the `utm_` campaign
  tags from its query. The query is cut because a form sent by the browser itself, before the page has
  finished loading, puts what the visitor typed in the address.
- **Where it works.** Only on a Vercel deployment. Vercel gives the package the script's and intake
  addresses when it builds the site, so they are not fixed paths. Locally, and on a plain `next start`, there
  is nothing to load and nothing is counted; the package only logs a message in the browser console. In
  `next dev` it runs in its development mode, which logs events to the console and sends nothing.
- **Not the same numbers as Google Analytics.** Each counts only the visitors who allowed analytics, and they
  count differently, so do not expect them to match.
- **The policies.** The banner and the cookie-preferences box name both tools. The cookie policy document in
  the CMS (`/admin/legal`) still names Google only: add the paragraph given in `notes/build-log.md`
  (29 November 2026, Vercel Web Analytics) to its "Analytics cookies" section.

### Internal notes on leads

Each lead has a private chat for staff, under `/admin/leads/<id>`. A note is sent with **Send**
(Enter on a keyboard, Shift+Enter for a new line) and becomes its own message with the author's
name and the time. Everyone on staff can read the whole history, and an open page picks up a
colleague's message within a few seconds without a reload.

- Messages are up to 4,000 characters and cannot be edited.
- Every staff role (super admin, editor, SEO manager) can read and send. Only a **super admin**
  can delete a message, after a confirmation, and the deletion is written to the audit log.
- The author and the time are stamped by the database, not trusted from the browser.
- The old single notes field is kept: its text appears as the first message ("Earlier note").
- `supabase/migrations/20261109210000_lead_notes.sql` creates the table, its policies and
  grants (paste-ready copy: `supabase/apply/03-lead-notes.sql`). If the lead page says the notes
  are not switched on, that file has not been applied yet (see First setup, step 2).

### Invitations and email

There are two ways to add a colleague, both under `/admin/users`:

- **Create account** sets a temporary password directly and marks the email confirmed, so it
  works without any mail provider. Share the password over a channel you trust; the person can
  change it at `/admin/account` after signing in.
- **Send invitation** emails a Supabase invitation link to `/admin/accept-invite`. It needs a
  configured SMTP provider (the built-in sender is rate-limited and unreliable) and
  `SUPABASE_SERVICE_ROLE_KEY`.

Both paths require the service key. Without it, create the account in the Supabase dashboard
under **Authentication → Users** and assign the role in `/admin/users`. Staff who know their
password can change it at `/admin/account`; staff who have forgotten it use the reset page
below.

### Password reset

`/admin/reset-password` is the one page for a forgotten password. The sign-in page links to it
("Forgot password?"), and like `/admin/login` it is reachable without a session.

1. The person enters their email address and Supabase emails a link back to the same page. The
   page gives the same answer whether or not the address has an account.
2. The link opens a "Choose a new password" form (12 characters minimum, entered twice).
   Saving signs them in, signs out every other session on the account, and opens `/admin`.

It needs working SMTP, for the same reason as invitations (the built-in sender is rate-limited
and unreliable). It does not need `SUPABASE_SERVICE_ROLE_KEY`.

**One-time setup** in the Supabase dashboard, under **Authentication → URL Configuration**: add
`https://<your-domain>/admin/reset-password` to **Redirect URLs**, once for each origin that
serves the CMS (production, any preview domain you test on, `http://localhost:3000`). An address
that is not listed is ignored and Supabase sends the link to the **Site URL** instead.

**Which browser opens the link.** Supabase's default "Reset Password" email uses PKCE, so the
link only works in the browser that requested it. Opened on another device, or after clearing
cookies, the page says so and offers a new request. To make the link work anywhere, set the
**Reset Password** template under **Authentication → Emails** to link to:

```text
{{ .SiteURL }}/admin/reset-password#token_hash={{ .TokenHash }}&type=recovery
```

`{{ .SiteURL }}` is the Site URL in Supabase, not this app's `SITE_URL` variable, so the link
always opens that origin. The token sits in the URL fragment, which keeps it out of server logs
and `Referer` headers, and a mail scanner that only fetches the link does not use it up.
`?token_hash=…&type=recovery` in the query string works as well.

### Troubleshooting the Supabase dashboard

**"Unable to load rows from `auth.users`. Please try again or contact support."**
This is the Table Editor's foreign-key picker. It opens when you insert a row into
`public.profiles` or edit its `id`, which references `auth.users`. The picker reads `auth.users`
as the role chosen in the **Role** selector at the top of the Table Editor, and `anon` and
`authenticated` cannot read that table, so it fails whenever the selector is on one of them (or
on an impersonated user).

1. Set **Role** back to `postgres` and reopen the picker.
2. Or skip the picker. The `on_auth_user_created` trigger creates profiles, so set a role in
   the SQL editor instead of the row editor. The statements are safe to re-run. The first does
   nothing unless `profiles` predates the `updated_by` column (without it every update fails
   with `record "new" has no field "updated_by"`); the second adds a `pending` profile for any
   account that existed before the schema was applied.

   ```sql
   alter table public.profiles
     add column if not exists updated_by uuid references public.profiles (id) on delete set null;

   insert into public.profiles (id, email, full_name, role)
   select u.id, coalesce(u.email, ''), nullif(u.raw_user_meta_data ->> 'full_name', ''), 'pending'
   from auth.users u
   on conflict (id) do nothing;

   update public.profiles set role = 'super_admin' where email = 'you@infeara.com';
   ```

If the picker still fails with **Role** on `postgres`, run `select count(*) from auth.users;` in
the SQL editor. If that fails too, the fault is in the database rather than the dashboard: keep
the exact error text and look at it before changing anything.

### Signed in, but the CMS will not open

Signing in checks the password. Opening the CMS also needs a staff role on the account's
`public.profiles` row. If a correct password brings you back to `/admin/login`, the page says
why above the form and shows which account is signed in, with a **Sign out** button:

| The page says | What it means | What to do |
| :--- | :--- | :--- |
| "…this account has no CMS role yet" | The account has no profile row, or its role is `pending`. | Give it a role, below. |
| "…the database blocked the staff lookup" | Postgres answered `permission denied` when the CMS read `profiles`: the API roles have no table grants on this project. | Run `supabase/migrations/20261109120000_grant_data_api_access.sql` in the SQL editor. |
| "…the staff lookup did not complete" | Any other failure: project paused, schema not applied, network. | Check the project is running and the schema is applied. The server log has the database's own message under `[auth] staff profile lookup failed`. |

**Giving an account a role.** In the SQL editor, list the accounts and their roles (the role is
empty where there is no profile row), then promote the one you sign in with. Replace the
address; an address that matches nobody changes nothing, so run the list again to check.

```sql
select u.email, p.role
from auth.users u
left join public.profiles p on p.id = u.id
order by u.created_at, u.email;

insert into public.profiles (id, email, role)
select id, coalesce(email, ''), 'super_admin'
from auth.users
where lower(email) = lower('you@infeara.com')
on conflict (id) do update set role = 'super_admin';
```

Then reload `/admin/login`. The session is still valid, so the CMS opens without signing in again.

### Core services missing from the site

The home page and `/services` show six core services: IT Infrastructure, Cybersecurity,
Cloud & Datacenter, Turnkey Projects, AI Automations and Application Development. If a grid
shows fewer cards than its heading says, and the missing service's own page (for example
`/services/ai-automations`) answers "That page is not on the map", the database has no
**published** row for it.

The site reads services from the database and the database wins. A service that is not there,
or is a draft, archived or dated for later, is left out of the grid without a message, and its
page is a 404. The checked-in seed is not a fallback for this: the site uses it only when
Supabase is not configured or a read fails outright (for example, the schema has not been
applied). That is deliberate, so that unpublishing a page in the CMS can never bring it back.

**How you find out.** `/admin/services` shows a notice that names each core service visitors
cannot see and why: not in the database, a draft, archived, or dated for later. It stays quiet
when all six are live, and while the table is empty (the empty state already says to run the
seed).

**Not in the database.** This is what happens to a project that was seeded before the page
existed: the seed skips a table that already has rows, and the content migrations below are not
part of it. In the SQL editor, with **Role: postgres**, paste and run
`supabase/apply/04-core-services.sql`. It renames the old combined "Automation & Custom
Software" row in place if there is one, adds whichever of AI Automations and Application
Development is missing, publishes both, then checks what a visitor can see. If either is still
hidden it stops with an error that names it and keeps none of its changes. Success reads
"Success. No rows returned." If the two services already exist and someone has edited them in the
CMS, the file puts their text back to the version in the repository (the earlier wording stays in
`audit_log`), so in that case use **Exists but hidden**, below, instead. To check:

```sql
select slug, status
from public.services
where slug in ('it-infrastructure', 'cybersecurity', 'cloud-datacenter',
               'turnkey-projects', 'ai-automations', 'application-development')
order by sort_order;
```

All six rows should say `published`. The public pages are cached for up to five minutes
(`revalidate = 300`) and a SQL run does not clear the cache, so allow five to ten minutes
before judging the site, or redeploy. Saving in the CMS does refresh straight away.

**Exists but hidden.** Open the service under `/admin/services` and set **Status** to
**Published**, and clear a publish date that is still in the future.

**Other content migrations.** Each of these rewrites page text in an existing database. A
database made from the current seed already has their result, so they matter only for one made
earlier, and each is safe to run again. They overwrite the wording they set, so look at the
CMS first if anyone has edited those pages there.

| Migration | What it does to an existing database |
| :--- | :--- |
| `20261106120000_service_hierarchy.sql` | Rewrites the wording of IT Infrastructure and Remote IT Services. |
| `20261106150000_split_automation_application_services.sql` | Replaces the old combined Automation & Custom Software service with AI Automations and Application Development. Included in `04`. |
| `20261106160000_route_contact_through_form.sql` | Replaces the published email address in the legal documents with "the website contact form", wherever it appears. Never run in production: it would leave sentences such as "can be sent to the website contact form". Replaced by the next row. |
| `20261129160000_legal_contact_form.sql` | Sets three paragraphs of the Privacy Policy and the Cookie Policy to the wording in `lib/content/legal.ts` (the contact form instead of an email address), only where they still hold the old wording, so an edit made in the CMS is never overwritten. Run on the live project on 29 November 2026. One statement, so it can be pasted into the dashboard SQL editor as it is. |
| `20261107120000_cybersecurity_service_hub.sql` | Rewrites the wording of the Cybersecurity page. |
| `20261110090000_publish_core_services.sql` | Publishes AI Automations and Application Development if they exist as drafts, and checks they are visible. Included in `04`. |

When a change needs a new row or a new page in the database, not just new wording, it ships as
a migration like these, and it has to be run on the live project: merging and deploying the code
does not change the database.

## Redirects

`lib/redirects.ts` was written for the 77 URLs of the previous sitemap, and has grown since:

- 66 old addresses → 301 to the closest new page (63 when the site was rebuilt; most recently
  `/index.html` was added, which Search Console reported). Nothing a visitor might want goes to the
  homepage; the one address that does is `/index.html`, which is the home page.
  `tests/legacy-redirects.test.mjs` checks that the map is exact paths, never more than one hop, and
  never shrinks.
- `/login` and `/forgot-password` → 410 via route handlers. There is no public account area.
- The remaining 12 URLs already exist under the same path (`/about`, `/services`,
  `/industries/healthcare`, …).
- An address that ends in `.php` cannot be redirected: Vercel answers 403 for those before the
  request reaches the site, so a rule here would never run.

The bare host (`infeara.com`) is redirected to `https://www.infeara.com`, path and query kept, with
a 308 (permanent). Vercel's domain setting does it; the host rule in `next.config.ts` repeats it as a
safety net. **Until 21 November 2026 none of that could run:** the bare domain's DNS pointed at
Hostinger, which refused or 404ed every path. The owner moved it to Vercel that day
(`A @ 216.198.79.1`; email records untouched), and it was checked from outside afterwards: an old
address now takes one 308 to `www` and then one 301 or a 200. The evidence is in
`notes/search-console-404.md` ("Status") and `notes/seo-audit.md`; the Hostinger steps are kept there
in case the records are ever changed again (Option A of the DNS cutover runbook in
`concepts_brief.md`).

### Search Console: "Not found (404)"

On 21 November 2026 Search Console listed 49 addresses as *Not found (404)*: 44 on the bare domain
`infeara.com` and 5 on `www`. The 44 reached Hostinger, not this site, so no code could
answer them. The owner's DNS change above was the fix; since it, each takes a 308 to `www` and then
the 301 in `lib/redirects.ts`. Of the five on `www`, four already answered correctly, and `/terms.php`
cannot be changed (Vercel's Firewall answers 403 for `.php`). `/index.html` and `/resources/blog` were
corrected. What is left is Google's re-check. The validation the owner started on 21 November (*Started*) is
running: an address leaves the *Not found (404)* list when Google re-crawls it, and nothing more needs
pressing. The two `.php` addresses can stay as they are.
`notes/search-console-404.md` has the evidence, all 46 paths with what each does, the Hostinger
steps, what to do in Search Console, and how to add the next address.
`tests/legacy-redirects.test.mjs` and the HTTP check keep every one of the 49 answered.

### Search Console: "Page with redirect"

Two days after the DNS change the page indexing report added **Page with redirect** (12 pages on
25 November 2026, every one an address from the list above). It is a status, not an error: Google
does not index a URL that redirects, only the page it leads to, and an old address is meant to be
listed there. Nothing is wrong and there is nothing to validate, so do not press *Validate fix*. What
would be wrong is a page that redirects by mistake, a sitemap entry that redirects, or a link on the
site that names an old address. None exists, and `npm run test:http` crawls the site by its own links
and fails if one appears. Keep the rules in `lib/redirects.ts` for at least a year, until
21 November 2027 (Google: "as long as possible, generally at least 1 year").
`notes/search-console-404.md` ("The next report: Page with redirect") has the evidence and what to
expect: the count rises before it falls.

## Launch gate

The site is **open** to search engines. It was closed by default until 21 November 2026, because the
content swap had not been signed off. The owner then asked for the crawling problem to be fixed (an
online audit tool could not read the site), and the default was turned round; `concepts_brief.md`
("Indexing Gate") records the decision. One setting, `SITE_INDEXABLE`, decides. `robots.txt`, the
sitemap and every page's robots tag all read the same value (`lib/seo/indexing.ts`), so they cannot
disagree:

| `SITE_INDEXABLE` | Result |
| :--- | :--- |
| not set (or empty) | **open**, except on a Vercel preview deployment, which stays closed |
| `true` | open everywhere, previews included |
| anything else (`false`, `0`, a typo) | closed everywhere |

**Open** means every page says `index, follow`; `robots.txt` allows everything and names the
sitemap; and `sitemap.xml` lists every published page: 64 URLs with the content that
ships in code, and each published sub-service, blog post, insight, case study and white paper adds
one (a white paper's list page is listed once the first paper is published). The sitemap is rebuilt
every five minutes and whenever an editor saves, so a post scheduled for later or an insight
published in the admin is listed without a deployment. A date is given only where the site knows
one (the day a post, insight or white paper was published); the other pages carry none, because a
made-up "modified today" teaches crawlers to ignore the real dates.

Pages that say `noindex` themselves stay out of search results whatever the setting: the staff
area, the 404 page, the thank-you page, the two retired login routes (410) and the white-paper list
while nothing is published.

**The staff area and the API are kept out of search with `noindex`, not with `robots.txt`.** A crawler
can only obey `noindex` on a page it is allowed to fetch, and a `Disallow` line hides the tag: Google
may still list the blocked address, with no description, when a link or a string in a script names it
(the site's scripts contain `/admin` and `/api/contact`). Search Console calls that "Indexed, though
blocked by robots.txt" and reported it for one page on 27 November 2026. So an open `robots.txt`
blocks nothing, the staff pages carry the robots tag, and `next.config.ts` adds
`X-Robots-Tag: noindex, nofollow` to everything under `/admin` and `/api`, redirects included (a visitor
without a session is redirected to the login page, and that redirect is the first thing a crawler
sees). No public page carries the header. `tests/indexing.test.mjs` and `npm run test:http` keep it
that way. If a path ever has to be blocked again, remember that blocking it also hides its `noindex`.
`notes/seo-audit.md` ("Search Console: Indexed, though blocked by robots.txt") has the history and
what to do in Search Console.

**Closed** means every page says `noindex, nofollow`, `robots.txt` is `Disallow: /` and the sitemap
is a valid but empty `<urlset>`. With the gate closed, Lighthouse SEO scored 69 purely because the
page was blocked from indexing; open, the same pages scored 100 (local builds, November 2026; not
re-measured on the live site). Closing keeps crawlers out of a site that has not been indexed yet; it
does not remove a page Google already holds, because Google can no longer fetch the page to read its
`noindex`, so Search Console reports "Indexed, though blocked by robots.txt" until the site is opened.

## Search listings

What a search result and a shared link show comes from three places, and the numbers behind them
live in one file, `lib/seo/limits.ts`:

- **Title.** Every page title is followed by ` — Infeara` (the home page sets its own full title).
  A result shows about 60 characters, so an editor has room for **50**. The admin's *SEO title*
  fields say so under the box. The same string is the page's `og:title` and `twitter:title`, so the
  tab, the search result and a shared link all read alike.
- **Description.** Up to 160 characters. The admin hints suggest 120–155.
- **Canonical address and social tags.** `pageMetadata()` in `lib/metadata.ts` builds them for each
  page. A page's own `openGraph` *replaces* the layout's instead of adding to it, so `pageMetadata`
  repeats the site name (`og:site_name`) and locale (`og:locale`). Build a page's metadata through
  it, not by hand, or those two tags vanish from the page.

`npm run test:http` checks all of this on every public page, and `tests/seo-limits.test.mjs` checks
that the title template, the admin hints and the budgets still agree. The Organization data in
`components/seo/JsonLd.tsx` gives Chennai, Tamil Nadu, India and nothing else: the site publishes no
company mailbox, phone number or social profile, so the data does not either.

**Auditing.** Online SEO tools obey `robots.txt`. Give them `https://www.infeara.com`, the canonical
address. The bare `infeara.com` also works now: it redirects to `www` with a 308 (before 21 November
2026 its DNS pointed at Hostinger and it refused most paths; `notes/seo-audit.md`). If a tool still
says it cannot read the site, open
`https://www.infeara.com/robots.txt`. `Disallow: /` means the site is closed, which happens only when
`SITE_INDEXABLE` is set to something other than `true` in Vercel. To audit a copy yourself, build and
start it (`npm run build`, then `npm start`) and crawl that. `notes/seo-audit.md` records the last
run, what it fixed and what it left alone on purpose.

**Closing and opening.** To close the site (for a rebuild, say): in Vercel, **Settings → Environment
Variables**, set `SITE_INDEXABLE` to `false` for **Production** and redeploy the latest production
deployment. A changed variable reaches new deployments only. To open it again, delete the variable
and redeploy. If the live `robots.txt` says `Disallow: /` and nobody meant to close the site, the
variable is set: delete it (or set it to `true`) and redeploy. Do not copy `SITE_INDEXABLE=false`
from an old `.env` file into Vercel's variables; `.env.example` keeps it commented out for that reason.

**After the site is open.** Check `https://www.infeara.com/robots.txt` (it should say `Allow: /` and
name the sitemap) and that the home page's source says `index, follow`. Then ask the search engines
to read the sitemap: add `https://www.infeara.com/sitemap.xml` in Google Search Console and in Bing
Webmaster Tools. Both need the owner's own account, so that step cannot be done from the code.

**Telling the search engines about changes (IndexNow).** On the live site, every admin save or delete of a page sends one
IndexNow message naming the pages it touched (`lib/seo/indexnow.ts`, called from the admin actions), so Bing hears of an edit
within minutes. The key file `public/d85c0aea66494d8e9684c361aa21d01f.txt` only proves the site is ours: it is not a page and
Bing will not list it, so do not "request indexing" for it. `notes/indexnow.md` says how to see the messages arrive, what each
answer means, and what to do if Bing Webmaster Tools reports a real page as "Blocked".
The project's default address `infeara-live.vercel.app` forwards to `www.infeara.com` (a 308 in `next.config.ts`), so the site
has one address; preview deployments keep their own.

## SEO audit fixes (21 November 2026)

An online audit scored the site 67/100 provisionally. It had read only six pages and could not see
`robots.txt`, the sitemap, the structured data or the headers, so several of its "could not verify"
items were already fine (`notes/seo-audit.md` has the full comparison). What was real is fixed:

| Audit finding | What changed |
| :--- | :--- |
| Titles without a place | The 28 service and focused-service titles end "… in Chennai, India" (wording in `lib/content/copy-refresh.ts`; script 07 was run on 21 November 2026 and changed 27 of the 28 titles on the live site. The Remote IT row kept its title because the database holds older wording than the seed there, so the owner set that title in the admin the same day; all 28 are live. See `notes/seo-audit.md`, "Script 07 on the live site"). The home page's title is "Managed IT & Cybersecurity Services in Chennai — Infeara". |
| Home page lead without a place | The line under the heading reads "Managed IT services from Chennai for organisations across India: …". |
| `<title>` and `og:title` ended differently | One title per page, for the tab, the search result, `og:title` and `twitter:title` (`pageMetadata()`). |
| `og:type` was `website` on articles | Guides and posts say `article`, with `article:published_time` (midnight India time), `article:author` (the About page) and `article:section`. |
| No date or byline on guides, no byline on posts | Both show the day, "By Infeara Technologies" (linked to the About page; no invented people) and the reading time (`components/site/ArticleByline.tsx`). |
| Insight dates a day early | They were read off the UTC text of a midnight-India timestamp. Every public date now goes through `lib/content/dates.ts`, and the sitemap, the page and the Article data agree. |
| No skip link on the home page | `components/site/SkipLink.tsx`, used by `PageFrame`, the home page and the 404 page. |
| One picture for every shared link | Services, focused services, guides, posts, case studies and industries each get a card with their own title (below). Other pages keep the shared one. |
| No `llms.txt` | `/llms.txt` lists the company's facts and every published page with a line about each (below). |
| The same FAQ on the home and Managed IT pages | The home page picks questions no service page asks (a test keeps it that way). |
| Thin pages | Managed IT, Penetration Testing, Vulnerability Assessment and Cloud Disaster Recovery & Business Continuity went from about 200–430 words of copy to about 970–1,070, each with 8 deliverables, 6 outcomes and 9 questions (about 1,200–1,400 words on the page). |

**Where the new wording lives, and why it is not in the lists it replaces.** `supabase/seed.sql` and
`20261110200100_resource_modules_seed.sql` were generated from `services.ts` and the three
`*-subservices.ts` lists, have already run in production, and a test keeps each pair equal. So those
lists stay exactly as seeded and the later wording is in `lib/content/copy-refresh.ts`:

- the live site reads the database, which `supabase/apply/07-seo-audit-copy.sql` updates (generated
  by `scripts/generate-copy-refresh-migration.mjs`). Each `UPDATE` is guarded by the seeded value, so
  a title or text an editor has changed in the CMS is left alone, and a second run changes nothing.
  To see what a run did, and what it left, check:

  ```sql
  select slug, seo_title from public.services order by sort_order;
  select parent_slug, slug, seo_title from public.sub_services order by parent_slug, sort_order;
  select slug, jsonb_array_length(faqs) as questions from public.services where slug = 'managed-it';
  ```

- the code fallback (used only while the database cannot answer) passes the seeded lists through
  `refreshServices()`, `refreshSubservices()` and `refreshBlogPosts()`, so it shows the same wording.

To change this wording again: edit `copy-refresh.ts`, run `node scripts/generate-copy-refresh-migration.mjs`
and `node scripts/make-apply-blobs.mjs`, and run the new script, or simply edit the page in the CMS.
A page the CMS has already changed is skipped by the script, by design. `tests/seo-audit-fixes.test.mjs`
holds the rules: every title says where the company is and fits 50 characters; the fuller text keeps
to the honest voice (no clients, figures or "best" claims, standards named only as context, and only
at the places they are published: PCI DSS v4.0.1 requirements 11.3 and 11.4, ISO/IEC 27001:2022 Annex A
8.8, 8.29 and 5.30, CERT-In empanelment of auditors); no question is asked on two pages; and every
guarded value is the one in the committed seed files.

**The picture for a shared link.** `lib/seo/og-paths.ts` says which pages have a card and where it
is: `/services/managed-it` has `/og/services/managed-it.png`, and so on for focused services,
`/insights/…`, `/blogs/…`, `/case-studies/…` and `/industries/…`. `pageMetadata()` works the address
out from the page path, so a new page of those kinds gets its card with no extra step. The route,
`app/og/[...path]/route.tsx`, draws the page's own title, read from the same content the page shows:
an address that is not a published page is a 404, and text in the query string is never printed. The
renderer reads `.woff` fonts, not `.woff2`, so three Manrope weights live in `assets/og`
(`node scripts/sync-fonts.mjs` copies them from `@fontsource/manrope`, with the licence). The CDN
may keep each picture for an hour; a title changed in the CMS reaches its picture within that hour.
To check one: open `https://www.infeara.com/og/services/managed-it.png`.

**`/llms.txt`.** A plain-text description for AI assistants (the format is at llmstxt.org): the
company's name, where it is, its hours, how to reach it (the contact form), then the services,
focused services, guides and posts with a line about each. It repeats only what the site says (no
mailbox, phone number or client names), is rebuilt every five minutes like the sitemap, and returns
404 when the site is closed with `SITE_INDEXABLE`.

**Still needed from the owner** (none of this can come from code, and none of it is invented): a
street address, phone number and email to publish; the names, roles and profiles of the people who
write and lead (the byline is the company until then); the registered legal name and whether
"Infeara Secure Technologies Pvt Ltd" (Srivilliputhur) is related; LinkedIn, GitHub and Google
Business Profile addresses for `sameAs`; the Search Console and Bing accounts to submit the sitemap;
and the DNS change for the bare `infeara.com` (`notes/seo-audit.md`).

## Browser and integration tests

The Playwright MCP server is configured in `.mcp.json` for MCP-compatible clients. Install the local browser binary once with `npx playwright install chromium` before running browser tests.

- `npm run test:e2e` — full Playwright browser suite: public route rendering, navigation, contact validation, cookie choices, admin authentication and role permissions.
- `npm run test:e2e:list` — list discovered browser tests without launching a browser.
- `npm run test:http` — HTTP/API smoke tests against a running app (defaults to `http://127.0.0.1:3000`), including every public page's title, description, canonical address and social tags, and that robots.txt, the sitemap and the pages agree on whether search engines are let in (an open site's sitemap must list only pages that return 200, are not noindex and name that address as canonical), that one title serves the tab, `og:title` and `twitter:title`, that each service, guide and post has its own picture (a real 1200 × 630 PNG), that articles say so, that every page has a skip link, that no question appears on both the home page and a service page, that the four fuller pages have their words, and that `/llms.txt` links only to pages that exist, that each address Search Console reported as Not found answers with a page or one 301 to a page, and that a request for the bare domain is sent to `www` with its path and query, and that the staff area and the API answer with a `noindex` header while no public page does, and that no page links to an address that redirects or does not exist (a crawl by the site's own links), and that the About page, the Contact page and the footer say Infeara has no office while no public page claims one.
- `npm run test:unit` — unit tests for the rule that decides who the CMS lets in (`lib/auth/access.ts`), the Overview analytics and lead notes chat, and the core services (the CMS notice, and the check that `supabase/apply/04-core-services.sql` still matches its migrations), the blog posts and the Technical resources menu (`tests/blogs.test.mjs`), the list search, filters and page numbers of every admin table (`tests/admin-lists.test.mjs`), how each list page is wired, including a check that no admin table can go unpaged (`tests/admin-list-pages.test.mjs`), and the sub-service, blog, case-study and white-paper modules: the SQL, the content copied in, the PDF helpers, the admin wiring and the header menu (`tests/resource-modules.test.mjs`), and the Chennai managed IT list: ten entries in A-to-Z order with official links, the published criteria, no ranking claims, Infeara's disclosed entry and its separate enquiry section, one list per keyword, the Article and breadcrumb data, how links in a post are parsed and refused, and the SQL that adds the post (`tests/blog-directory.test.mjs`), and the search-listing rules: the title and description budgets, the site name and locale every page repeats, and the gate's closed state (`tests/seo-limits.test.mjs`), and the rule that lets search engines in: open unless closed, `true` opens and anything else typed in closes, a Vercel preview stays closed, one value for robots.txt, the sitemap and every page, the sitemap's five-minute clock and the pages that stay out of results (`tests/indexing.test.mjs`), and the fixes from the 21 November 2026 audit: a place in every service title, the SQL that updates them (never touching a page an editor changed), the fuller pages' voice, one title per page, article tags and bylines, India-day dates, the skip link, the shared-link pictures and `llms.txt` (`tests/seo-audit-fixes.test.mjs`), and the old-address map: exact paths, 301, one hop, and an answer for each of the 49 addresses Search Console reported as Not found on 21 November 2026 (`tests/legacy-redirects.test.mjs`), and the hosting region: `vercel.json` names Mumbai and only Mumbai, and no route picks its own region (`tests/hosting-region.test.mjs`), and Careers: the SQL (who can read and write, the closing day, the SEO guard, the grants), the admin rules and their order, the public pages and the role data (`tests/careers.test.mjs`). No server or Supabase needed.

The browser suite starts an isolated, non-Supabase Next dev server on port 3100 by default. Set `PLAYWRIGHT_PORT` to change it or `PLAYWRIGHT_BASE_URL` to target a test deployment. Optional staff-role checks require an isolated test deployment identified by `PLAYWRIGHT_BASE_URL`, `PLAYWRIGHT_ADMIN_TEST_HOST` (exact hostname match), and `PLAYWRIGHT_ADMIN_ISOLATED_TEST=true`, plus the relevant credentials: `PLAYWRIGHT_SUPER_ADMIN_EMAIL` / `PLAYWRIGHT_SUPER_ADMIN_PASSWORD`, `PLAYWRIGHT_EDITOR_EMAIL` / `PLAYWRIGHT_EDITOR_PASSWORD`, and `PLAYWRIGHT_SEO_MANAGER_EMAIL` / `PLAYWRIGHT_SEO_MANAGER_PASSWORD`. Known Infeara production hostnames are blocked. The create/edit/delete CMS workflow has an additional `PLAYWRIGHT_ADMIN_ALLOW_MUTATIONS=true` opt-in; point the test deployment at an isolated Supabase project only.

## Quality checks

- `npm run build` — TypeScript clean; public routes plus the `/admin` routes, `/api/contact`
  and the 410 handlers.
- Lighthouse 12, desktop preset: performance 97–100, accessibility 100, best practices 100.
  Mobile (throttled): accessibility 100, performance 71–93.
- axe-core WCAG 2.1 A/AA: zero violations on the 404, 410 and thank-you pages, which
  Lighthouse cannot audit directly.
- 390 px viewport: no horizontal overflow on any route, one `h1` per page, canonical present.

Evidence and the dated results are in `notes/`.
