# Build log

## 2026-11-05 — Slice 1: foundation and hero

**Repository state:** `D:\Automation\Infeara Website`, Next.js 16.4.5 / React 19.3.1, TypeScript, Tailwind v4. `npm run build` passes.

### Delivered

- **Brand assets.** `Logo.png` recoloured from `#014E82` to the brand `#226192`, coral remapped to `#EF8557`, alpha preserved. Outputs `public/brand/infeara-logo.png` (1200px) and `public/brand/infeara-logo-light.png` (ivory wordmark for dark sections). Scripts kept in `scripts/` so the assets can be regenerated.
- **Icon set.** The final "A" glyph with its coral triangle, isolated by anchoring on the coral pixel cluster because the letterforms touch and column-gap segmentation merges them. Outputs `app/icon.png` (512), `app/apple-icon.png` (180), `public/brand/infeara-icon-192.png`.
- **Design tokens.** `app/globals.css` `@theme`: ivory, blue, coral, navy, charcoal, muted; three font families; one easing curve. Contrast rules from the brief are encoded in the component choices, not left to taste.
- **Typography.** Inter (body), Manrope (headings), Space Grotesk (display), all self-hosted through `next/font` at build time.
- **Canonical and indexing.** `SITE_URL` fixed to `https://www.infeara.com`; `next.config.ts` redirects the apex host at the network layer; `robots.ts` and `sitemap.ts` respect `SITE_INDEXABLE`, which is `false` at launch.
- **Homepage hero.** Code-built cinematic scene: perspective grid, scan sweep, SVG operations diagram with travelling signals and rack LEDs, no animation library. Reveal choreography uses a translate-only `.lift` for the headline so the LCP element is painted immediately, and every animation is disabled under `prefers-reduced-motion`.
- **Second section.** Positioning statement in the ivory editorial layout.

### Fixed during the slice

- `var(--ease-out-expo)` was referenced before being defined, which invalidated the whole `animation` shorthand and left every `.reveal` element at `opacity: 0`. Defined in `@theme`.
- Headline was oversized at 5.15rem and broke to four lines on desktop; reduced to a 4.15rem ceiling with a 54rem measure.
- Mobile hero overflowed the viewport; mobile padding, paragraph size, CTA gap and capability strip spacing reduced.

### Verified

- Production build compiles and generates all routes statically.
- Desktop 1440×900 and mobile 390×844 screenshots checked (`notes/hero-desktop-4.png`, `notes/hero-mobile-2.png`).

### Next slice

1. Read the Next 16 guides in `node_modules/next/dist/docs/` for `proxy` (the middleware replacement), caching, revalidation and draft mode before writing CMS code.
2. Supabase migrations: tables, row-level security, audit triggers, storage buckets. Requires a provisioned project.
3. Content queries and page templates for the nine services, eight industries and the corporate pages.
4. `/admin`: authentication, entity editors, media library, preview, lead inbox.
5. Redirect map for the 60 legacy service URLs.

### Needed from the client

- Supabase project URL, anon key, service-role key and the chosen region.
- Confirmation that `SITE_INDEXABLE` stays false until the content swap. *(Superseded 21 November 2026: the site is open; see the last entry.)*
- The name of the person who signs off published claims.

## 2026-11-05 — Slice 2: complete public site

**Repository state:** 46 routes build clean. TypeScript passes. Public frontend is finished;
Supabase and `/admin` are untouched.

### Delivered

- **Homepage, 16 sections.** Hero, positioning, practice grid, engagement model, proof-of-work,
  operating principles, industries, insights, FAQ, CTA. No statistics, client names or
  certifications that cannot be evidenced.
- **Nine explicit service routes** under `/services/`: five core practices (IT Infrastructure,
  cybersecurity, cloud and datacenter, turnkey projects, automation) plus four IT Infrastructure
  sub-services (managed IT, facility management, remote IT support, network engineering). Each
  route has its own metadata, scope, inclusions, engagement model and FAQs.
- **Eight sector pages** at `/industries/[slug]`, each framed around operating context rather
  than invented outcomes.
- **Corporate and editorial pages:** about, approach, why Infeara, case studies (capability
  format, no fabricated metrics), technology partners, SLA and support model, insights index
  plus three articles, FAQ, careers, contact, thank you, 404.
- **Legal:** privacy policy, terms, cookie policy. Written for the DPDP Act 2023 and the
  consent-gated analytics actually implemented.
- **Content layer:** `lib/content/*` holds typed seed content behind async accessors, so the
  Supabase swap changes `lib/content/index.ts` only. Slugs are frozen.
- **Lead capture:** `app/api/contact` validates name, email, company, message length and a
  honeypot; it returns 503 with an explicit mailto fallback until `CONTACT_WEBHOOK_URL` is set.
- **Consent and analytics:** nothing loads before a choice. GA4 is injected only after
  "Allow analytics"; "Essential only" is a first-class option. Preferences can be changed from
  the cookie policy.
- **Brand assets:** recoloured logo (light and dark variants), icon set, Open Graph image
  generated by `scripts/generate-og.mjs`.
- **Legacy URLs:** `lib/redirects.ts` maps all 77 previous sitemap URLs — 63 × 301, two × 410,
  12 unchanged. Verified end to end; every destination returns 200.

### Fixed during the slice

- **Contrast.** Lighthouse found 3.3:1 captions, 3.4:1 text on the blue band and 3.77:1 legal
  TOC links. All charcoal body text is now at least `/75`; the blue band uses full ivory for
  secondary text. Full matrix in `notes/lighthouse-summary.md`.
- **Duplicate Organization JSON-LD** on the homepage; it now lives once in the root layout, with
  `WebSite` beside it.
- **Missing second image** on `/insights`; added an editorial `Schematic`, keeping the
  two-images-per-page rule.
- **Homepage `h1`** gained an `aria-label` so the split-line display type reads as one sentence.
- **Consent banner** lost `backdrop-blur`; it is 97% opaque, so the blur was invisible work.

### Verified

- `npm run build`: 46 routes, TypeScript clean.
- 39 URLs at 390 px: no horizontal overflow, exactly one `h1`, canonical present, noindex on
  every page.
- Lighthouse 12 desktop: performance 97–100, accessibility 100, best practices 100 on home,
  contact and privacy policy. SEO is 69 solely because of the indexing gate; a temporary
  `SITE_INDEXABLE=true` build scored 100 and listed 36 canonical URLs, then the gated build was
  restored and re-checked.
- axe-core WCAG 2.1 A/AA: zero violations on the 404, 410 and thank-you routes.
- Redirect matrix: 63 × 301, two × 410, all destinations 200, no chains.

### Open

- Supabase project URL, anon key, service-role key and region — CMS work cannot start without
  them.
- `CONTACT_WEBHOOK_URL` (and optional secret): until set, lead delivery depends on the visitor's
  mail client.
- Licensed photography to replace the `Figure` / `Schematic` stand-ins. Alt text is already
  written per page.
- Apex DNS still points at Hostinger; the apex 301 only works after cutover.
- `SITE_INDEXABLE=false` stays until the client confirms the content swap in writing. *(Superseded 21 November 2026: the owner asked for the crawling problem to be fixed and the site is open; see the last entry.)*

### Next slice

1. Read the Next 16 `proxy`, caching, revalidation and draft-mode guides.
2. Supabase migrations: content tables, RLS, audit triggers, storage buckets, three roles
   (Super Admin, Editor, SEO Manager; a fourth maps to SEO Manager).
3. Swap `lib/content/index.ts` for database queries; add preview and revalidation.
4. `/admin`: auth, entity editors, media library, lead inbox, scheduled publishing, audit log.
5. Roughly 40-check smoke test in place of formal UAT.

## 2026-11-06 — Slice 3: CMS and Supabase

**Repository state:** `D:\Automation\Infeara Website`. `npm run typecheck` and `npm run build`
pass. Supabase project reachable (email auth on, signups open, autoconfirm off).

### Delivered

- **Schema.** `supabase/migrations/20261106090000_cms_schema.sql`: profiles with a `staff_role`
  enum (`super_admin`, `editor`, `seo_manager`, `pending`), content tables (`services`,
  `industries`, `insights`, `legal_documents`, `faq_groups`), `leads`, `media`, `audit_log`.
  Nested lists stay in JSONB/arrays, so one row is one entity and the templates did not change.
- **Roles and RLS.** Staff read; editors and super admins write; SEO managers are limited to
  SEO columns by `enforce_seo_manager_columns`. Public reads see published rows whose publish
  time has arrived. Leads accept anonymous inserts and nothing else. The `media` bucket is
  public-read, staff-write.
- **Signup safety.** A trigger creates every new auth user as `pending`. Public signup can stay
  enabled without granting access, because `is_staff()` ignores pending.
- **Audit.** Insert/update/delete on content and leads is written by a security-definer trigger
  with actor, row id and a from/to diff. The CMS renders it at `/admin/audit` with table
  filters and paging.
- **Seed parity.** `scripts/generate-seed.mjs` writes `supabase/seed.sql` from the TypeScript
  content (9 services, 8 sectors, 3 insights, 3 legal, 5 FAQ groups). Each block is skipped when
  the table already has rows.
- **Content layer.** `lib/content/queries.ts` reads published rows with a cookieless anon client
  so marketing pages remain static. Failure falls back to the checked-in seed; a successful
  empty result does not. All 36 public routes compile from the database path.
- **Admin.** `/admin/login`, a dashboard with a missing-schema setup notice, and full list and
  edit screens for services, sectors, insights, legal documents and FAQ groups. Leads inbox with
  status and notes; media library with upload, alt-text editing and delete; users with role
  changes; audit viewer.
- **Forms.** `EntityForm` wraps `useActionState`; `Repeater` edits JSON-backed lists; IST is the
  admin timezone for scheduled publishing. Slugs are immutable on edit.
- **Contact form.** `/api/contact` now inserts into `leads` (publishable key, honeypot, 5 per 10
  minutes per instance) and records the referring path. The webhook variables are gone.

### Verified

- `npm run build`: public routes still static with 5-minute revalidation; admin routes dynamic;
  proxy registered.
- `/admin` and `/admin/services` redirect to `/admin/login` when signed out, preserving `next`.
  `/admin/login` and `/admin/accept-invite` return 200.
- `/api/contact` returns `502 delivery_failed` until the migration is applied, with
  `Could not find the table 'public.leads'` in the server log — the expected pre-migration state.
- Public pages render the seed fallback while the schema is absent (console logs
  `[content] Supabase read failed, using seed:`).

### Open

- **Migration and seed applied** to the hosted project on 6 Nov 2026 (9 services, 8 industries,
  3 insights, 3 legal, 5 FAQ groups, 41 policies, public `media` bucket). `admin@infeara.com`
  is the first `super_admin`.
- **No service-role key**, so invitations from `/admin/users` are disabled. Accounts are created
  in the Supabase dashboard and given a role in the CMS.
- **No SMTP provider**, so invitation and reset email cannot be relied on. The password screen
  for invited users exists at `/admin/accept-invite` but is untested without a real invite.
- Public signup is still enabled; every new profile is `pending`. Disable it once staff accounts
  exist if preferred.
- Licensed photography and apex DNS remain open from slice 2.

### Next slice

1. Exercise CRUD in the browser against the real project: create, publish, schedule, unpublish,
   delete, media upload, lead triage, role change.
3. Add SMTP and the service-role key, then test the invitation path end to end.

## 2026-11-06 — Slice 4: brand mark, navigation and careers

**Repository state:** typecheck and build pass; all public routes return 200 from `npm start`.

### Delivered

- **Logo.** `components/brand/Logo.tsx` renders the supplied mark, takes a full `className` size
  override plus `sizes`/`preload`, and requests `quality={90}` (allowlisted in `next.config.ts`,
  since Next 16 defaults to `[75]`). The admin login split panel, the login form and the admin
  sidebar no longer typeset the company name; all three show the image. The public header and
  footer keep the same component.
- **Header menus.** Services (9 links, two columns) and Industries (8 links) open on hover and on
  keyboard focus-within, with an "All …" footer link. The mobile drawer lists both groups and
  scrolls when the list outgrows the viewport.
- **Homepage hero.** Replaced the dark `OperationsDiagram` hero with an editorial ivory layout:
  navy headline with a coral rule, an "Inside the estate" navy link card, and a four-item
  capabilities strip. `<Header />` is solid on the homepage. `hero-columns` and `hero-editorial`
  were added to `globals.css`; `OperationsDiagram` is no longer imported.
- **Careers.** `/careers` keeps the culture, teams and hiring content and now leads with
  "Explore opportunities". `/careers/opportunities` carries only the overview, the role listing
  and the application form; it is in the sitemap and footer. `lib/content/careers.ts` holds
  `openRoles` (intentionally empty) and `disciplines`; `ApplicationForm` posts to `/api/contact`
  as a lead with `interest: "Careers — <role>"`. No vacancy is invented: an empty list renders a
  "No published vacancies" state and `JobPosting` structured data is omitted.

### Verified

- Typecheck and `npm run build` clean; `/careers/opportunities` prerenders.
- Desktop and 390 px screenshots of the hero, `/careers` and `/careers/opportunities`.
- Application form validation blocks an empty submit with four inline errors; the role select
  defaults to "Speculative application" while `openRoles` is empty.

### Open

- `profiles.updated_by` is still missing on the hosted project; role and name changes in
  **Users** fail until the one-line `alter table` runs.
- Real vacancies are needed before the listing shows anything; add them to `openRoles`.


## 2026-11-21 — Search engines let in

An online audit tool reported that it could not read the site. `robots.txt` said `Disallow: /`,
every page said `noindex, nofollow` and the sitemap was empty: the launch gate, closed by default
(`concepts_brief.md`, "Indexing Gate"). The owner asked for the crawling problem to be fixed, so the
default is now open.

### Delivered

- `lib/seo/indexing.ts`: the site is open unless `SITE_INDEXABLE` is set to something other than
  `true`; a Vercel preview deployment stays closed. `lib/site.ts` is the only place that reads the
  variables, so `robots.txt`, the sitemap and every page's robots tag cannot disagree.
- `app/sitemap.ts` is rebuilt every five minutes. It was a snapshot from build time, so an insight
  published in the admin, or a post scheduled for later, was missing until the next deployment.
  It also no longer says "modified today" for every page: a date is given only for a published day.
- `.env.example` keeps `SITE_INDEXABLE` commented out, so copying it into Vercel cannot close the
  site. README "Launch gate" and "Search listings" rewritten; the starter-blog comment in
  `lib/content/blogs.ts` no longer says to remove them before the gate opens.

### Verified

- Three local production builds, each crawled by link and by sitemap. No setting: open, 64 sitemap
  URLs, 65 pages crawled, 64 indexable, `/white-papers` noindex while empty. `SITE_INDEXABLE=false`:
  `Disallow: /`, 65 of 65 pages noindex, empty sitemap. `VERCEL_ENV=preview`: closed likewise.
- The staff area, the 404 page, the thank-you page and the two 410 routes are noindex in every state.
- `npm run test:unit` 258/258 (11 new, in `tests/indexing.test.mjs`); `npm run test:http` 14/14 on
  the open build and 13 passed, 1 skipped by design on the closed one.
- Fourteen deliberate breakages of the rule were each caught by a unit test. Two faults planted in
  a build (a sitemap that lists the thank-you page, a `robots.txt` with no sitemap line) were each
  caught by the HTTP check.

### Open

- Apex DNS: `infeara.com` is still on Hostinger and refuses most paths (`notes/seo-audit.md`).
- The sitemap still has to be submitted in Google Search Console and Bing Webmaster Tools (the
  owner's accounts). Lighthouse has not been re-measured on the live site.


## 2026-11-21 — SEO audit fixes (the second audit)

The owner attached an online audit (67/100, provisional: it had read six pages and could not see
`robots.txt`, the sitemap, the structured data or the headers) and asked for the issues to be fixed.
Each finding was checked against the live site first; the ones that were real are fixed, the ones
that were the tool's blind spots are listed as already fine in `notes/seo-audit.md`.

### Delivered

- **Titles with a place.** The 28 service and focused-service titles end "… in Chennai, India" (50
  characters at most, so 60 with the site name). The wording is in `lib/content/copy-refresh.ts`,
  not in the lists that were seeded: those, `supabase/seed.sql` and
  `20261110200100_resource_modules_seed.sql` have already run, and a test keeps each pair equal. A
  new migration, `20261121120000_seo_audit_copy.sql`, with its paste-ready copy
  `supabase/apply/07-seo-audit-copy.sql`, updates the rows; each `UPDATE` is guarded by the seeded
  value, so a page an editor changed is left alone. The code fallback applies the same wording.
- **Four thin pages made full.** Managed IT, Penetration Testing, Vulnerability Assessment and Cloud
  Disaster Recovery & Business Continuity: ~970–1,070 words of copy each (was ~190–410), 8
  deliverables, 6 outcomes, 9 questions. No clients, figures or certifications; PCI DSS 11.3/11.4,
  ISO/IEC 27001:2022 Annex A 8.8, 8.29, 5.30 and CERT-In empanelment appear as context only.
- **Consistency.** One title for the tab, `og:title` and `twitter:title` (`pageMetadata()`); guides
  and posts are `og:type=article` with a published time, an author and a section.
- **Dates and bylines.** Guides had no date and posts no byline. Both now show the day and "By
  Infeara Technologies". Insight dates were a day early (the UTC text of a midnight-India
  timestamp was sliced); `lib/content/dates.ts` is the one place that turns a stored moment into
  a day, and the sitemap, the page and the Article data agree.
- **Skip link** on the home page and the 404 page (`components/site/SkipLink.tsx`).
- **A picture per page** for services, focused services, guides, posts, case studies and industries:
  `/og/<page path>.png`, drawn by `app/og/[...path]/route.tsx` from the page's own content, in
  Manrope. A file-based `opengraph-image` was tried first on paper and dropped: Next ignores it when
  the same segment's metadata sets `openGraph.images`, as `pageMetadata()` does, and the pages
  are DB-driven, so one route that looks the page up is simpler and cannot be made to print arbitrary text.
  The renderer reads `.woff`, not `.woff2`, so `assets/og` holds three Manrope weights (OFL licence
  alongside) synced from `@fontsource/manrope` by `scripts/sync-fonts.mjs`.
- **`/llms.txt`**, rebuilt every five minutes, 404 while the site is closed.
- **The home page** says where the company is, and no longer repeats questions a service page asks.
- **One blog title** a character over the limit is shortened (in the same migration).

### Verified

- `npm run test:unit`, `npm run typecheck`, `npm run test:http` (23 tests on a local production
  build, 12 of them new), and the Playwright suite.
- A crawl of that build: 66 pages, no title over 60, no description over 160, no duplicate title or
  description, one `h1`, a canonical and a skip link everywhere, 46 pages with their own card.
- The migration, run in a throwaway Postgres (PGlite) with the project's own schema and seed: all
  titles and the four pages change; a second run changes nothing; an edited title or text is left
  alone and named in a notice; the audit trigger is switched back on only if it was on; a missing
  table stops the run and names the script to run first. The first draft failed there
  (`text[] || 'literal'` parses the literal as an array); the generator now uses `array_append`.

### Open

- Script 07 has to be run in the Supabase SQL editor (Role: postgres) for the live database to take
  the new titles and text; until then the live pages read the old wording. The connector shows no
  project, so it could not be run from here.
- Owner-only facts (address, phone, email, people, profiles, legal name) are listed in
  `notes/seo-audit.md`. The bare domain's DNS is still the owner's change. PageSpeed was not run.


## 2026-11-21 — Search Console "Not found (404)": 49 addresses

The owner pasted Search Console's *Not found (404)* report (validation started the same day): 49
addresses, 44 on the bare domain `infeara.com`, 5 on `www`.

### Finding

- **Forty-four are unreachable from code.** The bare domain is still served by Hostinger (checked with
  DNS queries to 8.8.8.8 and with Vercel's domain configuration: `misconfigured: true`). Those requests
  never reach Vercel, so neither the bare-domain rule nor the redirect map can act. Google most likely
  has the addresses on the bare domain because the site before this one named `https://infeara.com`
  as canonical on all 77 sitemap entries. The fix is the owner's DNS change (`notes/search-console-404.md`, steps for Hostinger).
- **Of the five on `www`**, four already answered correctly on the live site (three redirects and the education
  page, each fetched from `www.infeara.com`). One, `/terms.php`, cannot be fixed: Vercel's edge answers 403
  for *every* `.php` address before the site is reached (checked on `www.infeara.com`, on
  `infeara-live.vercel.app` and with a made-up name; a local build answers them with the site's own
  404, so it is not the code; whether it is Vercel's default or a Firewall rule on the project is not
  visible from here). So the planned `/index.php` and `/terms.php`
  rules were dropped, and a test refuses to accept one.
- **Three addresses were never in the old sitemap**: `/index.html`, `/index.php`, `/terms.php`.

### Delivered

- `lib/redirects.ts`: `/index.html` → `/`; `/resources/blog` → `/blogs` (it went to Insights before the
  site had a blog list).
- `tests/legacy-redirects.test.mjs` (10 tests): the map is exact paths, 301, one hop, never to the home
  page unless the address is the home page; every one of the 49 addresses has an answer (9 pages, 35
  redirects, 2 `.php`); the bare-domain rule is wired first and keeps the path; the note covers all 46
  paths. Four deliberate breakages were each caught.
- `tests/http-smoke.test.mjs`: each reported path answers with a page or one 301 to a page (200, one
  `h1`, no `noindex`); the bare domain's rule sends `/`, `/about`, an old address and a query to `www`.
  `tests/fixtures/search-console-404-2026-11-21.mjs` holds the 49 addresses as pasted.
- `notes/search-console-404.md`: evidence, the Hostinger steps, what to do in Search Console, all 46
  paths and what each does, how to add the next address.

### Open

- The apex DNS change, which only the owner can make, decides whether Search Console's validation passes.
- Search Console lists `/index.php` and `/terms.php` as 404 now; they may move to "Blocked due to
  access forbidden (403)" or drop out. Nothing to do.

### 2026-11-21, afternoon — the bare domain now points at Vercel

The owner changed the records at Hostinger as written in `notes/search-console-404.md`. Checked about
half an hour after the PR #17 deploy (13:53 to 13:56 UTC):

- DNS from 8.8.8.8: `infeara.com A 216.198.79.1` (TTL 14400), no `AAAA`; `MX`, the SPF `TXT`, `NS`
  and the `www` `CNAME` unchanged. Vercel: `misconfigured: false`, verified, redirect to `www` (308).
- Headers, with a public service that prints every hop: six old addresses, one page that exists,
  plain `http://` and `robots.txt` each take one 308 to `www`, then one 301 or a 200. Never more than
  two hops. Four more addresses were fetched and landed on the right page (`/about`, `/resources/blog`,
  `/legal/terms-of-service`, `/index.html`).
- The `.php` addresses give 403 with `X-Vercel-Mitigated: deny` on both hosts: a Firewall refusal at
  Vercel, not the code. Which rule is not visible from here.
- README, `notes/seo-audit.md` and `notes/search-console-404.md` now say the bare domain is fixed.
  The README had said the bare host 301s; it is a 308.
- Open: press *Validate fix* in Search Console and wait; remove a stale `https://infeara.com/sitemap.xml`
  entry if listed; a second `A` record (`64.29.17.1`) is optional.

### 2026-11-21, later — script 07 applied; one title skipped

The owner ran `supabase/apply/07-seo-audit-copy.sql` and connected Supabase to the assistant. The
connector shows only the organisation "Alpha" with no projects, and `get_project` for the site's
project answers 403, so the database was neither read nor written from here. Checked on the live site
instead (14:08 to 14:30 UTC): every title, 18 of them through a page-metadata service and the rest by
fetching the page.

- 27 of 28 service and focused-service titles and the blog title are new; the four expanded pages
  (Managed IT, Penetration Testing, Vulnerability Assessment, Cloud DR) are live.
- `/services/outsourcing-remote-support` still reads "IT Outsourcing & Remote Support — Infeara". The
  row holds older wording than the seed (`20261106120000_service_hierarchy.sql` was never run in
  production), so script 07's guard skipped it, as designed. An old title on live also shows the site
  reads the database: the code fallback carries the new wording.
- README and `notes/seo-audit.md` no longer say script 07 is pending.
- Open: change that one title in the admin (steps in `notes/seo-audit.md`); decide whether the page
  should be renamed "Remote IT Services", as the repository and the menu already call it; connect the
  Supabase account or organisation that owns the project if SQL should be run from here.

### 2026-11-21, later still — the last title is live

The owner set the SEO title of `/services/outsourcing-remote-support` in the admin to
`IT Outsourcing & Remote Support in Chennai, India`. Checked at about 14:45 UTC with a plain page
fetch, a metadata read with its cache bypassed, and a header read (same page object): the title is
"IT Outsourcing & Remote Support in Chennai, India — Infeara" (59 characters). One earlier read through
a metadata service still gave the old title from its own cache. All 28 service and focused-service
titles and the blog title are now live.

- Supabase connector: credentials valid, still only the organisation "Alpha" with no projects. No SQL
  can be run from here; the scripts stay copy-and-paste.
- DNS and Vercel unchanged since the earlier check (`A 216.198.79.1`, no `AAAA`, `misconfigured: false`);
  the optional second `A` record (`64.29.17.1`) has not been added. `robots.txt` is open; the sitemap
  lists the Remote IT page.
- Still on the older wording on that page: heading, introduction, the card on the IT Infrastructure
  page and the meta description (the unrun migration `20261106120000_service_hierarchy.sql`). Optional.
- Open: Search Console (*Validate fix*, sitemap list); the owner-only facts listed in
  `notes/seo-audit.md`.

### 2026-11-27 — Search Console: "Indexed, though blocked by robots.txt"

The owner pasted the warning (1 page, *Improve page appearance*, validation not started); the page is
not named and not visible from outside. `robots.txt` disallowed `/admin/` and `/api/`, which hides the
`noindex` those pages carry; the site's scripts name `/admin` and `/api/contact`, and `/admin` (no
slash) redirects into the blocked `/admin/login`.

- An open `robots.txt` now blocks nothing (`app/robots.ts`); `next.config.ts` sends
  `X-Robots-Tag: noindex, nofollow` for `/admin/:path*` and `/api/:path*`, redirects included. A closed
  site is unchanged.
- Production build: header on `/admin`, `/admin/login`, `/admin/leads`, `/admin/reset-password`,
  `/api/contact`, `/login`, `/forgot-password`; none of the 64 sitemap pages has it. 297 unit tests, 26
  HTTP tests. Three deliberate breakages were each caught (`Disallow` back, API rule gone, header on
  every page).
- README and `notes/seo-audit.md` updated (history, what to do in Search Console). README also says why
  closing the site does not remove a page Google already holds.
- Open: press *Validate fix* in Search Console after the deploy. Playwright was not re-run (no page
  changed; the browser suite forces a closed site).

### 2026-11-27 — Search Console: "Page with redirect"

The owner pasted a new reason in the page indexing report, *Page with redirect*, 12 pages, and asked for
it to be fixed. It is the expected result of the 21 November redirects, not a fault: the ten rows shown
are addresses from the 404 report (`/services/audit-compliance/*`, `/services/infrastructure/*`,
`/services/ai-automation/n8n`, `/resources/case-studies`), which now redirect instead of answering 404.

- Checked each of the ten live (bare domain: 308 to `www`, 301 to the page, 200; `www`: 301, 200).
  Destinations: `/services/cybersecurity` (four), `/services/ai-automations`, `/case-studies`,
  `/services/it-infrastructure`, `/services/cloud-datacenter`.
- Looked for the causes that do need action: a crawl of a production build by its own links read 8,994
  links on 65 pages and found no internal address that is not a straight 200. The sitemap is already held
  to the same.
- New test in `tests/http-smoke.test.mjs`: "no page links to an address that redirects or does not
  exist". Proven by a deliberate link to an old address in the footer (caught, with the page that links
  to it), then removed. 27 HTTP tests.
- `lib/redirects.ts` says to keep the rules until at least 21 November 2027 (Google's one year). The note
  and README explain the status, say not to press *Validate fix*, and what to expect (the count rises before
  it falls). A docs test pins those statements.
- Open: the two rows not pasted (*Rows per page: 25*). A page that should be indexed but shows here would
  need its address.

### 2026-11-27 — Search Console: "Not found (404)" validation page

The owner pasted the validation details (*Started* 11/21/26, *All known pages*, 40 addresses). Read
against the 49 of the 21 November report: nine have left the list (the eight *Page with redirect* rows
and `/industries/professional-services`, a page that exists). The 40 left were all last crawled on or
before 20 November, before the DNS change, so the list says only that Google has not asked again.
Nothing is wrong and nothing needs pressing.

- What the 40 do now: 8 pages at the same address, 30 one 301, 2 `.php`. Live: `/industries/logistics`,
  `/legal/disclaimer`, `/services/infrastructure/managed-it`, `/resources/downloads` (301, then 200) and
  `/industries/professional-services` (200).
- The two `.php` addresses still answer Vercel's 403 (`X-Vercel-Mitigated: deny`) on both hosts. Reports from
  other Vercel projects name Vercel's managed PHP detection (`managed_php_detection`, shown in Firewall →
  Traffic); recorded in the note as a lead, since the Firewall tab cannot be read from here. Not
  changeable from the code.
- Note and README updated. No code change.

### 2026-11-27 — Hosting region (India) and "no office" said plainly

The owner asked which region the server is hosted in, asked for India, and asked for the About page to tell
customers the truth: the company is virtual, has no office, its work is built around travel, and discussions
with clients happen at the client's site or online.

- **Region.** Vercel's record of the production deployment said `regions: ["iad1"]` (Washington, D.C., the
  default; no `vercel.json`; Hobby plan). `vercel.json` now says `{"regions": ["bom1"]}` (Mumbai). The
  connected Vercel tooling cannot change a project's Function Region, so it is in code.
  `tests/hosting-region.test.mjs` pins it: exactly one region (the Hobby plan allows one), no per-function
  setting, no route that picks its own region or the edge runtime.
- **The database is in Sydney.** Not asked, but it decides how much the region helps: the Supabase database
  host resolves to an Amazon address that ipinfo.io places in Sydney, so every query still crosses to
  Sydney. Not confirmed in the Supabase dashboard (the connector lists no projects). Supabase cannot change
  a project's region; the fix is a new project in `ap-south-1` and a migration, which needs the owner.
  `notes/hosting-region.md` has the evidence, the check after a deploy and the migration outline. No page
  claims that data is kept in India, and none should until the database moves.
- **About page.** New section "How we are set up" (no office to visit, we travel to you, discussions online or
  in person), an `Office: None` row, a first bullet under "What we do not claim", and a search description
  that says it. The sentence "Delivery is remote by default" is gone from the page: it did not fit "work
  built around travel".
- **Where a visitor looks for an address:** the Contact page (`Office: None. We are a virtual company, so we
  meet online or at your site.`) and the footer on every page (`Virtual company, no office.`). The two
  careers paragraphs no longer say "most delivery is remote from Chennai".
- **Guard.** `npm run test:http` fails if a public page says "our office", "Infeara's office", "our
  headquarters", "visit our premises" or "Infeara is headquartered". A first version also matched a bare
  "headquarters" and flagged two sentences that were about clients and other companies; it was narrowed.
- 300 unit tests, 28 HTTP tests, 83 public browser tests. Deliberate breakages each failed the tests: a
  second region, the Washington default, a missing `vercel.json`, and "Visit our office in Chennai" in the
  footer (59 pages named). The new section was looked at on a desktop and a phone: no sideways overflow.
- **Not changed, needs the owner:** the FAQ answers "Where is Infeara based?" and "Do you provide on-site
  support?" and some service-page copy (all in the database) still say delivery is "remote by default".
  Chennai stays as the home city. Not stated: whether the team is based in Chennai, and whether the work is
  mostly remote or mostly on site.

## 2026-11-28 — Database moved to Mumbai

The owner asked for the Supabase database to be in India, after the functions had moved to Mumbai the day
before. Supabase cannot change a project's region, so this is a new project, `infeara-mumbai`
(`kbelphvjlsvbsktgriwc`, `ap-south-1`), and the site now reads it. `notes/supabase-mumbai-migration.md` has
the whole record: what moved, how it was checked, what did not move, what the owner still has to do, and how to
go back.

- **Built from the repository at `db0afcc`.** The schema, the Data API grants, the seed and the content
  migrations, then `supabase/migrate/01-copy-live-content.sql`, which copies every public row of the old
  project over the seed through its public API. A row-by-row comparison of the nine public tables found no
  difference, so nothing visible changed at the switch. That includes older wording the old project never
  updated: the company email in the Privacy and Cookie pages, and "IT Outsourcing & Remote Support". Both are
  listed in the note with the safe way to change them.
- **The script refuses to run on a project that has staff accounts or leads.** From then on that project is the
  live one, and copying over it would replace newer edits with older ones. It carries placeholders instead of
  the real project and key.
- **Tested on the new project before the switch,** through its real API: the right rows for a visitor and
  nothing from the private tables, an anonymous lead insert (rolled back), and a throwaway account that signed
  in, read its role, read leads and the audit log, signed in with a one-time link and was then deleted. The
  first run of that test hit the tooling's 30-second limit and left the throwaway account behind; it was found,
  removed and the test split into smaller steps.
- **Switched** by changing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel and making
  a production deployment from `main` (`dpl_FMrbcSLrJQBU3b7N1E3iJCA9b5tn`, 21:00 UTC). A test enquiry sent to
  the live form returned `202`, arrived in the new project and read `X-Vercel-Id: bom1::bom1::…`; it was then
  deleted. `/admin/login` reads `iad1::bom1::…`; the sitemap still lists 64 addresses.
- **The service key.** The tooling shows a new secret key only masked, and the legacy `service_role` key was
  displayed in the working session, so that one was not put into production. The old key was renamed
  `OLD_SUPABASE_SERVICE_ROLE_KEY` (its value was not read) and the site has none until the owner adds the new
  project's `vercel_production` key. Only *Create account* and *Send invitation* are affected.
- **Staff.** `info@infeara.com` exists on the new project as `super_admin`, with no password; the first
  sign-in is a one-time link. Other staff, passwords, leads, drafts, the audit log and uploaded files stayed in
  the old project, which was not touched.
- **Guards.** `tests/database-move.test.mjs` checks the note, the script's placeholders and guard, and that no
  signed token, `sb_secret_` key or database connection string is in any tracked file. Five deliberate
  breakages each failed it. `tests/hosting-region.test.mjs` now expects Mumbai for the database, and still
  refuses a claim that all data stays in India: pages are cached around the world and analytics is Google's.
- 303 unit tests.

## 2026-11-28 — The old leads copied to Mumbai

After the database moved, the owner said the old leads must come across too. The four leads and the two notes on
them were still in the old Sydney project, because they are not public and the first copy only took what a visitor
can see. `supabase/migrate/02-copy-leads.sql` copied them at 21:31 UTC. `notes/supabase-mumbai-migration.md`
has the record.

- **What came across.** Four leads (two `contacted`, two `new`, received 6 to 23 November) and two notes, with
  their ids and dates, so each lead keeps its place and its notes. A note keeps its author's name and email as
  text. Who last edited a lead, and which account wrote a note, is kept for the one person who has an account on
  both projects (the owner, matched by email) and left empty for the rest. It is a copy: the originals are still
  in the old project. The new audit log got one `import` line and no per-lead lines.
- **How the old key was used.** The old project's secret key was read from the Vercel variable that holds it
  (`OLD_SUPABASE_SERVICE_ROLE_KEY`) with the owner's go-ahead, and used only inside a request from one database to
  the other. It therefore appears in the working session's logs, and it has to be revoked in the old project; the
  note says how. It is in no file in the repository, and `tests/database-move.test.mjs` fails if one appears.
- **A correction.** The hand-over message for the database move listed drafts and uploaded files as "not moved".
  Counting them, with the old key and counts only, showed there are none: every content table over there has
  exactly the rows that were copied, and the media table and both storage buckets are empty. What is left behind
  is the old audit log (47 lines, 11 about the leads), which only holds history.
- **The script reads first and writes after, only reads from the other project, only adds here, and checks
  itself.** A lead or a note whose id already exists here is skipped, never overwritten, so enquiries that came in
  after the switch are safe, and so is anything staff do with a copied lead before a second run. It compares what
  it stored with what it read, every column of every row, and undoes the whole run with an error if they differ.
  Its report is counts and dates, never a name or a message.
- **Rehearsed before it touched live data.** On a throwaway Postgres built from this repository's migrations
  (PGlite, with a stub in place of the `http` extension), using awkward data: quotes, new lines, a pipe, a
  backslash, a tab, emoji, Tamil text, empty strings, nulls, mixed-case email addresses. The copy matched
  column for column, a second run added nothing, and an edit made in between survived. Paging, a legacy key, a
  table with different columns and an empty source worked, and fourteen refusals and failures each left the
  database exactly as it was, triggers back on. The first rehearsal run found nothing wrong with the script: it
  stopped because the harness had replaced only one of the two placeholders, and the script's own guard refused
  to run, which is what it is for. The harness is not kept in the repository.
- **Checked on the live project afterwards.** The public key reads 0 rows from `leads`, `lead_notes`,
  `audit_log` and `profiles`. That question had been asked before, but of empty tables, where the answer proved
  nothing. The owner's account sees 4 leads, 2 notes and 30 audit lines. The original dates are intact. No note
  is without its lead, no trigger is left off, the `http` extension is gone and every table has row-level security.
- **Guards.** `tests/database-move.test.mjs` now also checks the leads script: placeholders and no key, GET
  only, no delete, no overwrite, the check and the triggers restored, no notices. Eight deliberate breakages
  (a key, a delete, "overwrite", a POST, the trigger restore removed, the revoke instruction removed, the old
  key pasted into the note, a third file) each failed it.
- 304 unit tests.
- **Still the owner's:** revoke the old secret key and delete `OLD_SUPABASE_SERVICE_ROLE_KEY`; add the new
  project's `vercel_production` key to Vercel as `SUPABASE_SERVICE_ROLE_KEY`, then disable the legacy keys; set up
  email.

## 2026-11-28 — The old Sydney project deleted

The owner deleted the old Supabase project (`plxnxfqudvvqmieptyei`, Sydney) from the Supabase dashboard, after the
content and the leads had been copied and checked. The connected tooling could not do it: its Supabase account
only sees the organisation that holds the new project, and its delete call was refused with a 403. Nothing was
deleted by it, and the live project was never the target.

- **Checked before it was deleted.** Nothing needed it. The live site's login, reset-password and accept-invite
  pages and their scripts mention the old project 0 times and the new one once; the public pages mention
  neither; the repository has no hard-coded reference, no Supabase functions and no CI; the team's other Vercel
  project (a personal portfolio) uses a different Supabase project. The old project held the same 14 tables as
  the new one, the 5 standard helper functions, 1 user and two empty storage buckets.
- **Checked after.** Its address no longer resolves (22:37 UTC). The live project is healthy and Vercel still
  points at it. A fresh test enquiry through the live form returned 202, landed in the Mumbai database and read
  `bom1::bom1`; it was removed again. The same check was repeated after the production redeploy at 23:03 UTC.
- **The Vercel variable** `OLD_SUPABASE_SERVICE_ROLE_KEY` was deleted. The three live variables were left alone.
  The old key died with the project.
- **No way back.** `notes/supabase-mumbai-migration.md` now says so, replaces its rollback steps with how to
  rebuild, and lists backups as the owner's to plan: the new project is on the free plan. The guard test
  `tests/database-move.test.mjs` now fails if the note tells anyone to revoke the old key or to roll back.
- **Seen on the way, not part of this change.** Three unit tests fail on `main`, and they fail the same way on a
  clean checkout of it. All three come from the SEO work in PRs #26 and #27, which says its tests had not been
  run: the analytics test objects to the new `generate_lead` event; the generated-migration test fails because
  `lib/content/copy-refresh.ts` changed and the migration was not regenerated; the Organization test still
  expects the postal address that was removed on purpose. They are left for that work.
- 304 of 307 unit tests pass (the 3 above fail).

## 2026-11-29 — Careers: open roles managed in the CMS

The owner asked for the admin portal to let staff load jobs with their descriptions, for the careers page to
list them, and for visitors to view a role and apply. Until now the roles were a list in the code
(`lib/content/careers.ts`, empty), so adding one needed a developer and a deploy, and a role had no page of its
own. This adds the missing module, built the way the other content modules are: database-first, enforced in the
database, audited.

- **One table, `public.job_openings`** (`supabase/migrations/20261129120000_careers.sql`, paste-ready copy
  `supabase/apply/08-careers.sql`). Visitors read only a role that is published, whose publish time has come and
  whose closing day (an India date) has not passed, so a closed role leaves the site on its own. Staff read all;
  editors and super admins insert and delete; any staff member may update, and an SEO manager only the SEO
  fields (the guard function is extended, not duplicated). Triggers write the audit log. A role cannot be
  published without a description. It starts empty on purpose: the site publishes no vacancy until someone adds
  one.
- **Applied to the live Mumbai database on 29 Nov** after three rollback-only rehearsals in the same database.
  Afterwards: 21 columns, 0 rows, row-level security on, 5 policies, 3 triggers, anon holds SELECT only, the SEO
  guard names `job_openings`, no audit rows, leads still 2, the only staff account still `super_admin`.
- **Admin** (`/admin/careers`, `/admin/careers/[id]`): list with search, status and type filters, a flag on a
  published role past its last day, and an **Applications** shortcut into Leads; an editor with the address locked
  after creation; delete for editors. The save order is fixed and tested: staff check, SEO-only branch (which can
  never create), editor check, address, closing day, content rules, write, refresh, redirect. A missing table
  shows a notice that names `supabase/apply/08-careers.sql` instead of a database error.
- **Public**: `/careers/opportunities` (list, **View role** and **Apply**, an `ItemList`), and
  `/careers/opportunities/<slug>` (description, facts, `JobPosting` data, the form with the role chosen). A role
  that is closed, scheduled, a draft or gone is a 404. The sitemap lists open roles without a last-modified date
  (a posting date is not the page's, and the sitemap test pins that).
- **Applying** reuses the contact route: an application is a lead whose topic reads "Careers — <title>". The
  title is capped at 100 characters so that still fits the 120 a lead keeps. No attachments are accepted, so
  there is no file to store or protect.
- **Decision for the owner to know about: the structured data.** An on-site role's `JobPosting` names Chennai,
  Tamil Nadu, India (city and region, no street) because Google requires a location for a role that is not
  remote. The company has no office, so no street is given. A role ticked "remote" says `TELECOMMUTE` for
  applicants in India instead. There is no salary anywhere and none is ever invented.
- **Search title.** A role with no search title of its own gets its title cut at a word to the room the site's
  60-character budget leaves (the editor's own text is used as typed). Found while rendering a 92-character
  title, which came out at 57 characters with the site name.
- **Finding, on the Mumbai project: new tables get broad default privileges.** See
  `notes/supabase-mumbai-migration.md`. Row-level security still holds, but the Careers migration revokes the
  defaults first and grants only what its policies use. The older tables have not been tightened.

**How it was checked.** `npx tsc --noEmit` and `npm run build` are clean. The new `tests/careers.test.mjs` has 49
tests; 18 deliberate breakages (a grant, a policy, the SEO guard, the guard order, the delete guard, `notFound`,
raw HTML, the preselected role, the sitemap, escaping and others) were each caught. The sandbox cannot reach
Supabase, so the pages and screens were also run against a stand-in for its REST API that models the visitor
policy, the staff policies, the SEO-manager guard and the table's checks. Against it: the empty state; two live
roles (draft, closed and scheduled ones absent); a role published after the build rendering on first visit; the
`JobPosting` data for an on-site and a remote role; a hostile title shown as text, not markup; an application
from a role page and a speculative one reaching the leads insert with the right topic and source page; an editor
creating, editing, refusing a bad save with the text kept, flagging a closed role and deleting after a
confirmation; an SEO manager changing only the search listing and unable to create; the missing-table notice;
search, filters and paging; no sideways scroll at 375 px. Public Playwright: 83 of 83 on a production build; HTTP
smoke: 28 of 28. The stand-in lives only in the sandbox, so those walkthroughs are not in the repository, and it
does not replace the real database's own checks: the table, its policies and its grants were checked in the real
database by the rehearsals and again after applying (the counts above).
- **Not done, and honestly so:** no CV upload, no per-role application count (Leads is searched by topic), and no
  email to staff when an application arrives (Leads is where they are read).
- **Still the owner's:** publish the first role from `/admin/careers`. Until then `/careers/opportunities` keeps
  its honest "no open roles" page.

## 2026-11-29 — Vercel Web Analytics, loaded only after "Allow analytics"

The owner asked for `npm i @vercel/analytics` and `import { Analytics } from "@vercel/analytics/next"`. Web
Analytics was already switched on in the Vercel project (28 November, about 23:01 UTC). This adds the package
(`@vercel/analytics` 2.0.1, a normal dependency, lockfile updated) and loads it the way the site already loads its
other analytics.

- **The decision, and the alternative.** The banner promises "Nothing is loaded before you choose" and the privacy
  policy says "Analytics is disabled until you choose to allow it". Vercel describes its product as working without
  third-party cookies, but the page still sends a record of the visit to a third party, so loading it for everyone
  would make those two sentences untrue. It therefore loads **only after "Allow analytics"**, the choice that
  already gates Google Analytics. The cost is that visitors who ignore or refuse the banner are not counted, as
  with Google Analytics today. **To load it for everyone instead** is a policy change, not a code tweak: drop the
  `granted` test in the component, change the banner sentence, the privacy policy's sentence and the cookie
  policy, and the tests that pin them. It is the owner's call; nothing was done towards it.
- **Where.** `components/analytics/VercelAnalytics.tsx`, rendered in `app/layout.tsx` after the banner and the
  Google component. It is a separate component because the Google one is already called `Analytics`, and it is the
  only file that imports the package (a test pins that). The package's own component is the App Router one
  (`@vercel/analytics/next`), which counts every client-side navigation as well as the first load.
- **A second lock, `lib/analytics/vercel-events.ts`.** The package calls a `beforeSend` hook before it sends
  anything. The hook refuses everything unless the stored choice is `granted` (a script cannot be unloaded, so a
  choice withdrawn while a page is open must still stop it), drops any address under `/admin`, and cuts the page
  address to the page itself plus the five `utm_` campaign tags: no hash and no other query. The query matters
  because the contact and application forms are sent by script; one submitted before the page has finished
  loading falls back to the browser's plain GET and puts the visitor's name, email and message in the address.
  Vercel's own page says to remove personal data from addresses this way.
- **Found in review, fixed before it shipped.** The layout renders the component on every route, so on `/admin` the
  script would have loaded for a staff member who had earlier allowed analytics on the public site, even though
  the hook then dropped the events. The CMS is meant to load no analytics (the Google component already skips it),
  so the component now renders nothing under `/admin`. Confirmed in a browser that removing that guard makes the
  script load on `/admin/login`.
- **Wording.** The banner now says "Google Analytics and Vercel Web Analytics", and the cookie-preferences box
  names both. README has a section on it. Vercel's page says "without using any third-party cookies"; the README
  quotes that and a test fails if it is changed to a stronger claim.
- **Not done: the cookie policy document.** It is held in the database and still names Google only. The
  wording is the owner's to approve, so it was not changed. Suggested paragraph for the "Analytics cookies"
  section, in the CMS under Legal documents: "If you choose Allow analytics, we also use Vercel Web Analytics,
  provided by Vercel Inc. Vercel states that it works without third-party cookies: a visitor is identified by a
  hash created from the request, and a visitor session is discarded after 24 hours. It records the page you view,
  where you came from, your approximate location (country, region and city) and your device type, operating
  system and browser. The page address is recorded without anything after a # and without search or form values,
  apart from campaign tags such as utm_source. Data may be processed outside India. Withdrawing your choice stops
  it loading on your next page view."

**How it was checked.** `npx tsc --noEmit` and `npm run build` are clean. `tests/vercel-analytics.test.mjs` has 12
tests; 26 deliberate breakages (the consent test, the admin guard, the hook, the query and hash cut, the order in
the layout, a second import of the package, the wording, the dependency and the README claims) were each caught.
In a real browser against a production build, with a stand-in for Vercel's script (the real one exists only on
Vercel) that applies `beforeSend` as documented: nothing loads before a choice or after "Essential only" (no script
tag, no queue, no request); after "Allow analytics" one script tag loads, the page where the choice was made and
each navigation are counted, and an address carrying a typed-in form, a hash and a campaign leaves as the page
plus the campaign only; the CMS gets no script; a withdrawn choice refuses every event, and the same calls are
recorded again once the choice is restored. The public browser suite (84 tests, in the repository's own
no-database setup), the admin suite (22 pass, 6 skip for lack of credentials) and the HTTP smoke tests (28 of 28 on
an indexable build) pass. The 3 unit tests that already fail on `main` still fail the same way.
- **Not verified, and cannot be here:** that Vercel's real script receives the events and the dashboard shows them.
  After the deploy: open the site in a private window, press **Allow analytics**, visit two pages, and look in the
  Vercel project's **Analytics** tab (it can take a few minutes). Vercel sets the script's address when it builds
  the site, so nothing in the repository depends on it.
- **Still the owner's:** the cookie-policy paragraph above; the choice between "after consent" and "for
  everyone".

## 2026-11-29 — The past issues: three failing tests, and a live legal page that still named a mailbox

"Fix the past issue" was taken to mean what earlier work had left behind: the three unit tests that already failed
on `main` (PR #28 said they were left alone on purpose), and, found while looking into them, the live Privacy and
Cookie policies, which the Mumbai note had recorded as waiting for the owner's agreement. All of it is on this
branch; one part (the legal wording) is a change to the live database and is already applied.

**The three failing tests, each for a different reason, all fixed. 374 of 374 unit tests now pass (365 of 368
before).**
- **The lead event (`tests/seo-audit-fixes.test.mjs`): the test was wrong, the code was right.** It looked for
  `email|phone|name|message` between the `generate_lead` call and `setStatus("success")` and matched the "name" in
  `window.location.pathname`. The event sends only `method: "contact_form"` and the page path, no query and nothing
  the visitor typed. The test now pins that exact shape and checks the call against the field names it reads from
  the form's own request body (so a field added later is covered), with the one `pathname` expression taken out
  first. It is stricter than before, not looser: six ways of leaking a field, the query string or the page title
  into the event were each made and each failed it.
- **The generated migration (`tests/seo-audit-fixes.test.mjs`): the SQL on disk was stale.** PR #27 changed the
  Managed IT answer to "Where is managed IT delivered from?" in `lib/content/copy-refresh.ts` (the hybrid-delivery
  wording) and did not run the generator, which the README says to do. Regenerated with
  `node scripts/generate-copy-refresh-migration.mjs` and `node scripts/make-apply-blobs.mjs`: one FAQ answer, 4
  characters shorter, in `20261121120000_seo_audit_copy.sql` and in the paste-ready `07` script. Every guard in it
  compares against the originally seeded value, which did not change, so on a database that already ran the older
  script, or whose page was edited in the CMS, it matches nothing and changes nothing. The live Managed IT page
  already had the new wording (read-only check on the live project), so there was nothing to apply there.
- **The Organization data (`tests/seo-limits.test.mjs`): the test was stale.** It still expected the postal address
  that PR #27 removed on purpose when the owner asked the site to say the company has no office; another test in
  `seo-audit-fixes` already asserts the opposite. It now checks what the owner decided: the data says the work is
  delivered from Chennai, India, names India as the area served, and contains no address of any kind, no mailbox
  and no phone. Six ways of breaking that were each caught. (The `JobPosting` data for an on-site role names the
  city and region, as noted in the Careers entry; that is a different structure and a different decision.)

**The live Privacy and Cookie policies named `contact@infeara.com`.** The live project was built from older content,
and nothing had ever updated those two documents, so three paragraphs told people to write to an address the site
does not publish (and which the repository's own browser test says must not appear on those pages). The code
already carried the corrected wording.
- **What was applied, on the live project, on 29 November 2026 at 15:39 UTC:** three paragraphs set to exactly the
  wording in `lib/content/legal.ts` (cookies section 6; privacy policy sections 1 and 8), by
  `supabase/migrations/20261129160000_legal_contact_form.sql`. It is not the older
  `20261106160000_route_contact_through_form.sql`, whose plain `replace()` would have left "can be sent to the
  website contact form". Each statement is guarded by the old paragraph word for word, so a paragraph an editor had
  changed would have been skipped.
- **Rehearsed first, on the live rows, in a transaction that was rolled back:** the three paragraphs all matched
  and changed; each then equalled the code's wording; every other column, the rest of the sections (checked by
  putting the three old paragraphs back and comparing hashes) and the `terms` document were untouched; the audit
  trigger wrote 3 rows; a second run matched none; and after the rollback the address was still there, so nothing
  had persisted. (The first harness had a typing mistake and failed on its first statement, before any write.)
- **Read back after applying:** the three paragraphs' hashes equal the hashes of the code's wording; no legal
  document mentions an `@infeara.com` address; all three documents are still published; the audit log has the 3
  rows, recorded as changes by the system. The "last updated" dates were left as they are: the code pairs the same
  dates with this wording.
- **Confirmed on the live site at about 15:45 UTC.** Both pages were fetched from www.infeara.com: the new wording
  is there in all three places and neither page names an address. It takes up to five minutes because the legal
  pages refresh on a five-minute timer; no deploy was needed. A scan of every public table (counts only) found no
  `@infeara.com` address in any published content. The staff-only tables hold it only as history and accounts: the
  audit log keeps the old paragraphs, and there is the staff login and two staff notes.
- **To undo it,** swap the two wordings in the migration's guards: each old sentence is in the file.
- **One difference remains in those documents, left alone on purpose:** the privacy policy's "Children" paragraph
  reads "contact us and we will delete it" where the code says "submit a request through the website contact form
  and we will delete it". It names no address, so nothing is wrong with it; it is the owner's to align. Found by
  comparing every paragraph, bullet, heading, title, intro and date of both documents with the code by length.

**Not done, and why.** These were on the same list and are the owner's call, not repairs:
- The services `it-infrastructure` and `outsourcing-remote-support` still carry their older name, tagline and
  summary on the live site ("IT Outsourcing & Remote Support", where the menu and the code say "Remote IT
  Services"). The search title of the second was set by hand. Changing a service's public name and an indexed page's
  title is a decision, and `20261106120000_service_hierarchy.sql` must not be run as it is.
- The industries' `sort_order` and a few summaries differ between the live site and the repository.
- Older tables on the live project hold broader default privileges than their policies need (see the Mumbai note).
- The cookie policy still names Google only; the paragraph for Vercel Web Analytics is in the entry above.

## 29 November 2026 (evening): main moved while PR #28 was open; an Outrank badge asked for, then withdrawn

**What happened on `main`.** Between 16:04 and 16:27 UTC four PRs were merged: #29 (Vercel's own bot, "Install and
configure Vercel Analytics"), and #30, #31, #32 (service-page SEO and content, with two new migrations and a CI
workflow, `.github/workflows/service-pages-validation.yml`, that runs `npm run typecheck` and `npm run test:unit`
on pull requests). `main` was then at `d7b838a` and passes all 312 of its unit tests. PR #28 was merged with it
(`2b78ae6`); four files conflicted and were settled by hand.

**Vercel Analytics: this branch's version is kept, the bot's is dropped.** Both added a component called
`VercelAnalytics` to the root layout. The bot's is the package's bare component: it loads for every visitor before
they choose, and on `/admin` too. This branch's (`components/analytics/VercelAnalytics.tsx`) loads only after "Allow
analytics" and never on `/admin`, which keeps the banner's "Nothing is loaded before you choose" and the privacy
policy's "Analytics is disabled until you choose to allow it" true. The layout now has one import of the package
(inside that component) and one `<VercelAnalytics />`. Counting every visitor instead is a one-line change in the
layout, and the banner, the preferences box and the privacy policy would have to change with it. The owner has not
decided; until they do, merging this PR replaces the bot's behaviour with the consent-gated one.

**The three failing tests, now.** `main` fixed them itself. The lead-event check got word boundaries (the old
pattern matched the "name" in `window.location.pathname`); the Organization check was rewritten and `main`'s
version is the one kept; and the already-applied `20261121120000_seo_audit_copy.sql` was declared immutable, so its
test now checks the file's operations instead of comparing it with the generator's output. This branch keeps its
own, stricter lead-event check (it pins the exact event and reads the form's real field names).

**One change of mine was taken back.** In the earlier fix this branch had regenerated that applied migration and its
paste-ready copy `supabase/apply/07-seo-audit-copy.sql` (one FAQ answer, 4 characters shorter). With `main` treating
the file as immutable and no test needing the change, both files are back to exactly what `main` has. Rule, again:
an applied migration is never edited; later wording goes in a new guarded migration.

**Two apply scripts are numbered 08.** `08-careers.sql` (this branch) and `08-service-page-content-refresh.sql`
(`main`) are independent and differently named. Renaming `08-careers.sql` would mean editing an applied migration's
header comment and this log, so it was left.

**Outrank badge: asked for, then withdrawn.** The owner pasted Outrank's badge snippet and asked for it on the home
page, hidden. Before anything was committed they said they do not want it, and it was removed: nothing about Outrank
is in the repository, on the pushed branch or on `main`. Worth knowing if it comes up again: Outrank's listing for
infeara.com showed "Pending Badge Verification", its "#1" was a rank inside the "AI Agents" category (the whole
leaderboard showed #27 of 26), and Google's spam policy lists a link people cannot see as "hidden text and link
abuse".

## 3 December 2026 (evening): the white paper pages, redrawn and checked at four widths

**The request** was "Fix the whitepaper page design and image layout issue", with no page, screen size or screenshot.
Nothing was guessed from the code alone: the live paper (`/white-papers/it-outsourcing-strategic-guide-2027`) was
read from www.infeara.com, its text was put into a stand-in database that answers like Supabase's REST API (kept
outside the repository), and the site was built, served and drawn in a browser at 1440, 1024, 768 and 390 px wide.
What that showed:

- **Hero buttons were invisible.** They used `btn-solid` and `btn-outline`, which are for light pages, on the dark
  band. The band's own pair is `btn-primary` and `btn-ghost` (what `PageHero` uses).
- **The title was a six-line column.** A 105-character title sat in `max-w-[19ch]`. The coral label above it was
  low in contrast.
- **The hero illustration's middle caption was drawn in the background colour** (ivory on ivory), so only its ends
  showed, where they crossed the blue panels ("ASSE", "OVE"). The icons were also off-centre in their panels.
- **`/white-papers` led with a 1600 x 900 banner**, about 710 px tall at desktop width, above the card, so the paper
  itself started below the fold. It was shown when no paper was published, too.
- **Figure 1 was a 1200 x 360 picture of text.** On a phone its labels were about 5 px tall. Its caption was
  printed twice.
- **The contents panel was 922 px tall** and sticky, so on a 900 px window its end could not be reached. It numbered
  every line 01 to 14, so "1." in the article was 02 in the list. Below `lg` it came after roughly 10,000 px
  (tablet) or 17,000 px (phone) of text.
- **Another paper would have inherited this one's art.** The cover, the "2027 edition" label, the picture in the
  structured data and the figure (`heading.includes("transition")`) were written into the page itself.
- **The PDF-only page had lost its branch** in the article rewrite: open the file, file name and size, and the
  "not available" message.

**What changed.** No database change and no migration. Content is still read from the database first.

- `lib/content/white-paper-presentation.ts` (new) is the one place that knows which paper has which picture and
  figure, by slug. A paper that is not listed there gets no picture and no figure, and the page does not leave a gap.
  The figure is placed after the section whose heading is exactly the one named there, not after any heading that
  contains a word. The file also holds the contents numbering, the section addresses (unchanged: people may already
  link to them), reading time (200 words a minute) and the question/answer split for the FAQ.
- `components/site/ProcessFigure.tsx` (new): Figure 1 as five boxes of real text, in a row from the medium width and
  stacked below it. `components/site/PaperContents.tsx` (new): one list written once, placed above the article as a
  fold-out below `lg` and beside it as a sticky panel from `lg`. The panel is never taller than the window; the list
  scrolls inside it.
- The contents list now shows the number the editor typed in the heading, and none for a heading without one.
- `app/white-papers/[slug]/page.tsx` and `WhitePaperCard.tsx` rewritten; `app/white-papers/page.tsx` loses the banner
  and features the newest paper beside its cover, with the others in a grid, as `/blogs` does. `ArticleByline` takes
  an optional date and reading time (a paper may have neither); the strings that `tests/seo-audit-fixes.test.mjs`
  pins are unchanged.
- `public/white-papers/it-outsourcing-operations.svg` redrawn; the unused `it-outsourcing-transition.svg` deleted.

**How it was checked.** The renders above, then layout checks at eight widths from 320 to 1920 px (nothing sticks
out sideways, one `h1`, the images keep their proportions, the hero buttons contrast at least 4.5:1, every contents
link has a target and lands clear of the header, the contents panel stays inside the window) and, with two invented
stand-in papers (an article with no art, and a PDF with no date), 70 more that show nothing from the IT outsourcing
paper appears on them. `tests/white-paper-layout.test.mjs` adds 20 unit tests; nine deliberate reversions of the
fixes each turned a test red. Public Playwright spec 84/84, HTTP smoke 28/28 against a build open to indexing,
unit tests 401/401, `tsc` clean.

**`validate` has been red since #33, and it is fixed here as a separate commit.** #33, #36 and #37 were each merged
with `validate` failing. The cause is one test: the professional-services industry page's `seo.description` in
`lib/content/industries.ts` was 163 characters against the 160 budget. It now reads "...firms in Chennai: access
control, document recovery and remote operations." (154), the same words with a colon for ", covering". This is the
copy in code; the database row was not looked at, and if it carries the same sentence it is still 163 characters and
can be shortened in the admin's SEO description field.

**Left alone.** At 320 px the page scrolls sideways by 8 px, on every page, because the header's "Talk to an expert"
button and the menu button do not fit (the header is crowded on a phone; the same button wraps there too). The paper's own SEO title
field already ends with "| Infeara Technologies", so the browser tab reads "... | Infeara Technologies — Infeara";
removing the suffix in Admin → White papers fixes it.

## 3 December 2026 (night): the database closed to what nothing uses, three search fields trimmed, the phone header

**The request** was "use git and supabase to fix the issues", with the Supabase and Vercel connectors switched on and no
list. It was read as the loose ends of the white-paper turn (the 320 px header, the search fields) plus whatever the
database itself shows when it is read. Everything below was read-only first. No GitHub issue or pull request was open.

**What reading the live Mumbai project showed.**

- `main`'s migrations are applied. Supabase's history lists `service_page_content_refresh_20261129210000`,
  `service_page_content_overrides_20261129223000` and `white_paper_article_body`, which closes the question left open on
  29 November.
- A budget check of the nine tables that hold search text (an editor's own title up to 50 characters, because " — Infeara"
  is added, a description up to 160, and no brand name at the end) found three rows out, none of them in git: the white
  paper's title ended with "| Infeara Technologies" (the tab read "… — Infeara" after it), one CERT-In insight's title was
  52 characters, and another's description was 161. The professional-services row was fine (145 characters), so the 163
  last turn was only the copy in code.
- Every public table gave `anon` and `authenticated` every privilege, `TRUNCATE`, `TRIGGER` and `REFERENCES` included
  (`job_openings`, closed in its own migration, was the exception). `anon` held INSERT, UPDATE and DELETE on all of them and
  every privilege on `leads`, `lead_notes`, `profiles` and `audit_log`. All ten functions in `public` could be called by
  anyone through `/rest/v1/rpc`, and the anon key ships in every page. Row-level security was on everywhere and no policy was
  wrong, so no rows were exposed; but `20261109120000_grant_data_api_access.sql` says it "leaves closed what no policy uses"
  and that "where a project still auto-exposes tables these statements are no-ops", and Mumbai auto-exposes, so none of that
  had happened.
- The one that mattered was `attach_content_triggers(target text)`: `SECURITY DEFINER`, it drops and re-creates triggers on
  whatever public table it is named, and `anon` could call it. `log_audit()` has no guard against its own table, so attached
  to `audit_log` it would write an audit row for every audit row until Postgres stopped it, and every audited write (a lead,
  an edit) would fail with it. It was never called to prove this on the live project. What was shown instead, in a
  transaction that was rolled back: as `anon`, `attach_content_triggers('no_such_table')` got as far as "relation does not
  exist" (so the body ran), and after the migration it answers "permission denied for function".
- The public `media` bucket could be listed by anyone (`media_objects_public_read`). A public bucket serves its files by
  address with no policy, so only staff need the list.

**What was changed on the live project** (evening of 3 December, UTC).

1. `supabase/migrations/20261204200000_close_unused_api_access.sql`, applied through Supabase's migration tool so it is in
   the history as `close_unused_api_access_20261204200000`. It revokes what no policy uses and grants back exactly what each
   one does (`anon`: SELECT on the eleven tables a page reads and INSERT on `leads`; staff: what the admin uses; nobody:
   TRUNCATE, REFERENCES, TRIGGER). It revokes EXECUTE on the five trigger functions and `attach_content_triggers` from every
   API role, and on the four role helpers from `anon` (staff keep them: their policies call them). It makes
   `media_objects_staff_read` before dropping `media_objects_public_read`, and wraps `auth.uid()` in `(select …)` in the one
   policy that called it per row. `supabase/rollback/10-close-unused-api-access-rollback.sql` puts the broad state back;
   `supabase/apply/09-…` is the paste-safe copy.
2. Three guarded updates, each `where` the row still held the value that was read, so an editor's later change cannot be
   overwritten, and each in the audit trail (one row each, one field each). The white paper's `seo_title` lost its brand
   suffix ("IT Outsourcing Guide 2027"); the IFSCA insight's `seo_title` went from "…: December 2026 Requirements" to
   "…: Dec 2026 Requirements" (47); the agentic-attacks insight's `seo_description` lost the word "practical" (151). These
   rows exist only in the database, so there is no migration for them.

**How it was checked.** The migration was rehearsed twice on the live project inside `begin … rollback`: once as it was and
once with the migration in, with the same 34 checks each time, as an anonymous visitor and as the signed-in super admin
(claims set in the transaction, `SET LOCAL ROLE`). The visitor can still read published content and submit a lead, and
the audit row for it is still written; staff can still edit, add notes and update profiles, with an audit row per edit; the
visitor now gets "permission denied" on `leads`, `audit_log`, `profiles`, `lead_notes`, on every write, on the helpers and on
`attach_content_triggers`, and sees no files in the media bucket; staff still do. Triggers fire for a role that has no
EXECUTE on their function (shown with a throwaway trigger, because the connection may not become `supabase_auth_admin`), which
is why revoking on them is safe. After applying, a short rehearsal ran again against the committed state. The counts (2 leads,
2 notes, 57 audit rows, 1 account) were identical before and after every rehearsal, and the budget check now finds nothing.
`tests/api-access.test.mjs` (19 tests) keeps the files, the code that depends on them and any new table or function from
drifting back; ten deliberate breaks each turned the right test red.

**The phone header.** The "Talk to an expert" button in the header was written `hidden … sm:inline-flex`, so it should
vanish below 640 px (the menu has the same button), but `.btn-solid` and `.btn-primary` set `display` inside the same
`@layer utilities` as Tailwind's `hidden`, later in the file, and won. On a phone it showed, wrapped onto two lines, and made
the page 8 px wider than a 320 px screen on every page. A wrapper `<div className="hidden sm:block">` does the hiding now.
Measured at 320, 390 and 639 px (hidden, the menu still has it) and 640 to 1280 px (shown, one line, 150 × 47 px).
`tests/header-layout.test.mjs` fails if any element combines a hide class with a button class, and the public Playwright
spec has a 320 px test. This changes what a phone sees in the header (logo and menu button, no button); to bring the
button back on phones it would need to be made to fit, not un-hidden.

**Left alone.**

- On the home page at 320 px the hero heading's longest word ("accountability.", at its smallest size) is 303 px wide in a
  272 px column, so the hero clips it by 7 px. From 350 px up it fits.
- The default privileges. Another person's future migration may rely on them; the rule is now written down and tested
  (every table created in a migration must be closed explicitly, as `20261129120000_careers.sql` does).
- `media_public_read`, which lets `anon` read the `media` table's rows (file names and alt text of public images). No page
  uses it; it is in the grants migration on purpose, so it was not removed.
- Two Supabase key problems from before: the legacy API keys are still enabled, and `SUPABASE_SERVICE_ROLE_KEY` is still not
  in Vercel (create-account and invite in `/admin/users` need it). Both are the owner's to do in the dashboards.
- The admin form only hints at the 50 and 160 limits and does not stop a longer save, which is how three rows got through.

## 3 December 2026 (late night): a new cover picture for the IT outsourcing white paper

**What was asked.** "IT Outsourcing in 2027: A Strategic Guide to Cost Control, Operational Efficiency and IT Service Management
create a new images and update with one new image." Read as: make one new cover picture for that paper and put it where the old
one was. The request gave no style, size or subject, so none was invented beyond what the paper itself is about.

**The picture.** Two candidates were generated from one description (an organisation's servers, a laptop and the cloud on one
side, a five-step hand-over path with a security shield above it, an IT service desk on the other; no words, no people, no
logos) and the owner chose the second. It is an AI-generated illustration. It is used as it came out: not cropped, not
recoloured, only resized from 2048 × 1152 to 1600 × 900 and saved as WebP at quality 90 (84,666 bytes; the PNG was 974 KB).
Side by side at 4× the lossless, quality 84 and quality 90 versions are close; 90 keeps the faint dotted grid and the thin
lines. The original PNG is not in the repository. To redo the file: resize to 1600 × 900 (Lanczos) and encode WebP quality 90.
A tighter 1600 × 700 crop was tried in the page and not used: it changes the framing that was chosen, and it is not 16:9, the
shape of the page's slot and the one search engines suggest for an article image.

**Where it shows.** `public/white-papers/it-outsourcing-strategic-guide-2027-cover.webp`, chosen by the paper's slug in
`lib/content/white-paper-presentation.ts`, as the old drawing was. The old `it-outsourcing-operations.svg` is deleted, so the
paper has one picture and one file (the old address now answers 404; nothing links to it but a search engine's copy of the
structured data, which is rebuilt on the next visit). It appears in the three places the old one did and nowhere else: the dark
band of the paper page, beside the newest paper on `/white-papers`, and as the `image` in the paper's structured data. The
pages were not edited; only the map entry changed (source, alt text, size). The paper's og:image is still the site-wide one.
Figure 1 (five stages, after section 8) is real text and is unchanged.

**Checked** on a production build against a stand-in database that returns the live title, summary, topic, date and section
headings (the paragraphs were filler, so the page's length and reading time differ from the live paper's):

- At 320, 390, 768, 1024 and 1440 px the picture is 272, 342, 576, 377 and 513 px wide on the paper page and 272, 342, 688, 396
  and 540 px on the list. Nothing is wider than the screen at any of them.
- At 390 px and at 1024 px it is small, because the artwork is a wide panorama in a 16:9 frame, but the servers, the shield, the
  five nodes and the service desk can still be told apart.
- With the picture held back for 1.5 s the page does not move when it arrives (layout shift 0 at 390 and 1440 px, on both pages).
- A second paper with no entry in the map still gets no picture and no `image` in its structured data.
- Zoomed in on the original, the details carry no text, numbers or logos; the one mark that looks like letters at a glance (the
  top-left corner of the large monitor) is two blobs about 6 px wide.

**Tests.** `tests/white-paper-layout.test.mjs` still has 20 tests (422 in all). The one that read the old SVG (text colours, the
`viewBox`) went with the SVG. A new one reads the size from the WebP's own header, so no image library is needed, and requires
every cover in the map to be a WebP whose real size equals the size the page declares and which stays under 150 KB. Five
deliberate breaks (wrong height, wrong width, a 362 KB WebP, the PNG renamed `.webp`, the 1600 × 700 crop under a 1600 × 900
declaration) each turned it red.

**Left alone.**

- The paper's og:image and Twitter image: a shared link still shows the site-wide picture. Using the cover there means letting
  page metadata take an image, which is a separate change.
- No second picture in the body. The paper's figure is text, and the request asked for one image.

## 4 December 2026: the white paper's cover becomes a photograph of three people on the hero band's own colour

**What was asked.** After PR #40 the owner looked at the live page and said the picture was "not a perfect design look-wise":
a new image "with 3 IT outsourcing people and background plain with hero section colour". A first attempt in the same flat
illustration style was offered as two options and the owner chose neither, writing "realistic human". The second round was
photographic; the owner chose option 1. The previous cover (the cream illustration from #40) is deleted.

**The people are AI-generated.** They are not Infeara staff, and nothing on the page says or suggests they are: the alt text only
describes them ("Three smiling IT professionals standing together: ..."). Do not caption them as the team. If real photographs
exist, they can replace this file (see the recipe below).

**The retouch** (the source PNG, 1024 × 1024 and 1.5 MB, is not in the repository):

- The photo had a studio vignette (about `#04577d` in the corners, `#2c76a5` around the people), so the backdrop cannot be
  cut out by colour distance. It is keyed by its blue chroma instead: `min(b - r, 1.7 * (g - r))` is 100 to 130 on the backdrop and at most 10
  on everything else in the picture (skin, white, grey, black, coral). That split 49% backdrop, 50.5% people and 0.4% edge pixels.
- The 3,940 edge pixels are not just thresholded: each is placed on the line between the local backdrop colour and the local
  person colour, and recomputed against the new backdrop, so hair has no blue halo. Checked against magenta and ivory as well as blue.
- A brand logo on the left woman's laptop was painted out from the silver lid's own colours (the fill uses only lid pixels, so the
  white cuff and the hand are not smeared into it).
- Everything behind the people is exactly `#226192` (the colour of `.hero-surface`), cropped to 4:3 (1024 × 768) with 60 px above the
  tallest head, saved as WebP at quality 88: 87,602 bytes. After encoding, 99.94% of the flat backdrop is still exactly that colour
  and the worst pixel is 2 levels off.
- To redo it for another photo: shoot or generate people on a plain blue, key and recompute as above, put `#226192` behind, cut at
  the waist, encode WebP, keep it under 150 KB.

**The layout** needed one change, because people cut off at the waist look sliced if the picture floats in the middle of a
band. On `app/white-papers/[slug]/page.tsx` the band drops its bottom padding when the paper has a picture, both columns sit on
the bottom edge from `lg` (`lg:items-end`), and the text column carries the 5rem the band gave up (`lg:pb-20`). On a phone the
picture simply ends the band. A paper without a picture is laid out exactly as before (checked: 80 px at the top and bottom at
1440 px, 56 px at 390). On `/white-papers` the featured picture lost its hairline border: it is a solid blue panel now.
`lib/content/white-paper-presentation.ts` has the new file, alt text and size (1024 × 768).

**Checked** on a production build against a stand-in database that returns the live title, summary, topic and headings (the
paragraphs are filler, so the page's length and reading time differ from the live paper's):

- The seam between picture and band: pixels just inside and just outside the picture's top, left and right edges are identical
  (a step of 0) at 1440, 1024, 768 and 390 px, and the band reads `34,97,146` at each. The picture ends 1 px above the bottom of the
  band at every width, which is the band's own hairline border.
- Picture widths 272, 342, 576, 377 and 513 px on the paper page and 272, 342, 688, 396 and 540 px on the list (320, 390, 768, 1024, 1440); nothing is wider
  than the screen. Held back for 1.5 s, the picture causes no layout shift (0 at 390 and 1440 px, on both pages).

**Tests.** 424 (two more). One reads the picture with `sharp` (it ships with Next.js; the test skips itself on a machine without it,
but fails on CI, where it must run) and requires its top and side edges to be the colour that `app/globals.css` gives `.hero-surface`, to within 3 levels. If someone changes
the hero colour, that test fails and the picture needs redoing. The other pins the bottom-edge layout. The test that fixed the
ratio at 16:9 now only requires a landscape picture no wider than 16:9. Six deliberate breaks each turned the right test red
(the unkeyed photo, a backdrop 6 levels too red, a changed band colour in the CSS, the old padding, `lg:items-center`, no `lg:pb-20`).

**Left alone.**

- The paper's og:image and Twitter image: a shared link still shows the site-wide picture. A 4:3 picture on a blue
  backdrop would make a good share card; letting page metadata take an image is a separate change.
- On `/white-papers` at 768 px the picture spans the whole column (688 px wide). That is the existing layout.
- The black neckband headset on the left woman reads as a headset at the sizes it is shown; it was not retouched.

## 4 December 2026: IndexNow sends its messages; Bing's "Blocked" explained

**Asked.** The owner pasted the Bing Webmaster Guidelines and wrote that IndexNow was already loaded in the site but trying to
index showed an error. The error, when asked for, was Bing Webmaster Tools' "Blocked URL cannot appear on Bing", on the address
`https://www.infeara.com/d85c0aea66494d8e9684c361aa21d01f.txt`: the IndexNow key file.

**Found.**

- The repository had no IndexNow code at all, only that key file (PR #36). The key file proves the site is ours; it does not
  announce anything. No page had ever been submitted.
- "Blocked — URL cannot appear on Bing" is the Bing Index result of URL Inspection, with Bing's generic text "known to Bing but
  has some issues which are preventing us from serving it". It was given for a text file that is not a page and was never meant
  to be listed; it has no bearing on whether IndexNow works. The same status is reported by many sites for ordinary pages (see
  `notes/indexnow.md`), where only Bing Support clears it.
- The rest of the guidelines held on a production build: canonical-only sitemap, unique titles and descriptions, one H1, alt
  text, valid JSON-LD that matches the page, 404 and 410 where they belong, no broken or redirected internal links and no
  orphans, identical HTML for Bingbot and for a browser. A 308 is read as a 301 by Bing (Fabrice Canel, September 2024), so the
  apex-to-www hop is fine.
- `infeara-live.vercel.app`, the project's default Vercel address and its only domain besides `infeara.com` and `www.infeara.com`,
  served the whole site as a second public copy (same pages, same `robots.txt`; its canonical tags already named www). The
  guidelines say to consolidate duplicates with a 301 and that a canonical tag does not replace it. Vercel's other automatic
  aliases for the project (`…-git-main-…`, the team alias) sit behind Vercel's login, so they are not crawlable.
- One guideline is not met and was **not** changed: the eight industry pages are one template (54 to 72 percent of their
  six-word runs are shared), and the three case studies run about 200 words. Fixing it is new live copy, which needs the owner.

**Changed.**

- `lib/seo/indexnow.ts` (no imports): the key, the request body, the meaning of each answer, `submitToIndexNow` (never throws, 8 s
  timeout, keeps up to 200 clean characters of a refusal's own reply for the log), `isPublicChange` and `planAnnouncement`. `lib/seo/indexnow-notify.ts`: `announceChange(paths, change)` schedules the
  message with `after()`, so the editor never waits. The `refresh()` helper of `content-`, `resource-` and `career-actions.ts`, which
  every save and delete already went through, calls it after `revalidatePath`.
- Only the live site speaks. `SITE_IS_LIVE` is new in `lib/site.ts` (open to search engines and the production deployment);
  `tests/indexing.test.mjs` keeps `SITE_INDEXABLE` and `VERCEL_ENV` readable from that one file, so the notifier asks it.
  A new draft, archived or future-dated row is not announced; edits and deletes are; `/sitemap.xml`, files, `/admin` and `/api` never.
- `next.config.ts`: a second host rule beside the apex one. `infeara-live.vercel.app` answers every path with a 308 to
  `https://www.infeara.com/<path>`, query kept. It names that one host (dots escaped), because a pattern for all `*.vercel.app`
  hosts would also send every pull request's preview to the live site. **A visible change for the owner:** that old address no
  longer opens the site, it forwards to www; preview deployments are unaffected. (Bing reads a 308 like a 301.)
- `notes/indexnow.md` (how to see it work, the answer codes, what to do if a real page says Blocked, the audit) and a paragraph
  in the README.

**Checked.** 449 tests (25 new). 35 deliberate breaks of the code each turned a test red (one slipped past the first version of the tests, a catch block that rethrew; that test was tightened) (the key, a draft announced, a preview
announcing, a closed site announcing, the sitemap or `/admin` sent, a network failure thrown into the save, 202 read as failure,
a wrong content type or key location, a write that bypasses `refresh()`, announcing before purging, a blanket noindex rule, a
stray copy of the endpoint, and more). A real `fetch` against a local stand-in showed the exact request on the wire (a JSON POST
with host, key, keyLocation and urlList), a 400 ms timeout on a server that never answers, and a refused connection reported
without a throw. On a production build with a temporary route (deleted afterwards): a published page answered in 27 ms and
the message arrived after it with the right three addresses; a new draft sent nothing; an edit sent one; started as a
preview, nothing was sent. The host rule, on a production build with a different `Host` header each time: `infeara-live.vercel.app`
gave a 308 to www for `/`, a page with a query string, `robots.txt`, `sitemap.xml`, the key file and `/admin/login`; `www.infeara.com`,
the apex (its own rule), a preview-style host, the team alias, a lookalike with other characters where the dots are, a longer
host that merely starts with the name, and localhost were all left alone; an old address on www still gives its one 301.

**Not checked, and why.** No request reached Bing: this sandbox cannot connect to it, and a manual submission through the page
reader returned an error that says nothing about Bing. The first real message is the first Save in the admin after the
deployment; `[indexnow]` in the Vercel logs shows the answer.

## 8 December 2026: the managed IT page becomes the commercial landing page; the Chennai guide points to it

**Asked.** Five recommended actions from an SEO review: strengthen `/services/managed-it` as the primary commercial landing
page; add clear service scope, delivery model, industries served and support processes; add Chennai-specific operational
information that is accurate and useful; link the Chennai blog to the page with natural contextual anchor text; keep the blog
informational rather than duplicating the page. (Detail, with the source of every statement: `notes/managed-it-landing.md`.)

**Found.** The page already held the substance (eight deliverables, nine questions, including what is not covered and where it is
delivered from), but as a long introduction and an accordion: no scope list, no sectors, no support process, nothing a visitor
could scan. The guide linked to the page only from a bare bullet at the very end, and its last section re-described the service.
On the page itself a shared template had lower-cased "Managed IT" to "managed it" in the closing call to action and under the
picture (and "AI" to "ai" on three sub-service templates); two case studies linked to the page with the text "managed it".

**Changed.**

- `components/site/ManagedItSections.tsx` and `lib/content/managed-it.ts` (the words; no imports): four sections after the shared
  delivery model: scope (systems managed, outside the standard scope), delivery from Chennai (remote first, onsite by arrangement,
  a fact list that is `/about` and `/contact` restated, and one note on planning recovery for the monsoon with two named sources),
  industries (the sectors whose own page lists managed IT, read from the database) and support (the four severities, escalation,
  the monthly report, a link to `/sla`). `ServiceDetailPage` gained an `after` slot that only this page uses.
- `lib/content/support-model.ts`: the severities, escalation path and report list moved out of `app/sla/page.tsx` so the SLA page and the
  managed IT page read one copy. The SLA page renders exactly as before.
- `lib/content/names.ts` (`lowerName`): "managed IT", "cloud AI & data services", "managed cloud support services (MSP)". Used by the
  service template and the three sub-service templates. `serviceLinkLabel` and `CaseStudyServiceLinks` now give the service's own name.
- The database, by `supabase/migrations/20261208150000_managed_it_landing_page.sql` (generated by
  `scripts/generate-managed-it-landing-migration.mjs` from `managedItLanding` in `lib/content/copy-refresh.ts`; rollback
  `supabase/rollback/11-…`): the page's search description, one question ("Where is managed IT delivered from?" became "Do you
  provide managed IT services in Chennai?") and the guide's last section (five lines became three, with the link to the page inside
  a sentence). Each update holds only while its row reads as it did on 8 December; the live rows were checked against those guards
  first. No earlier migration, seed or generated list was edited.
- `tests/managed-it-landing.test.mjs` (24), and edits to `tests/seo-audit-fixes.test.mjs` (the guide's last section and the
  page's description and question are the third pass's), `tests/api-access.test.mjs` (the "migration sorts last" tripwire now
  fails any newer migration that grants, revokes, adds a table or function or touches a policy, instead of failing on any newer
  file) and `tests/e2e/public.spec.ts` (the guide's link text; three new tests).

**Checked.** 473 unit tests. The 28 HTTP smoke tests on a production build, including "no page claims an Infeara office", "no page
links to an address that redirects or does not exist" and "the thin pages are full pages". The whole browser suite (112 passed, 4
skipped by design) in a real Chromium. The SQL in a real Postgres (PGlite): the three updates, a second run, the rollback, an editor
having changed each place first, a draft, the audit trigger. The page at 1280 and 390 px: no sideways scroll; the heading outline is
one `h1` and a clean run of `h2`s.

**Not done, and why.** Nothing about Chennai that only the owner knows (which parts of the city the team can reach at short notice,
an onsite response commitment, languages): the page says what is true today and `notes/managed-it-landing.md` lists what to add.
The eight sector pages still share most of their wording and the three case studies are short; that needs real details. A migration
sends no IndexNow message: save the page and the guide once in the admin.

## 14 December 2026: the daily SEO/AEO report checked against the code; a lead counted once; FAQPage markup removed; forms stop leaking to the address

**Asked.** Read the daily SEO/AEO report of 13 December (15 November to 12 December, "no production changes"), check every item against
the real code, a production build and the live pages, fix only what is real, give each item exactly one of five statuses, and change
no live data, publish nothing and deploy nothing. (The full table, with evidence, cause, fix and priority per item:
`notes/seo-aeo-report-2026-12-13.md`.)

**Found.** 41 items: 11 confirmed and fixed, 7 confirmed but not fixed, 7 already resolved, 6 not reproducible, 10 that need the owner
or an outside account. Most of the report's headline numbers were behind the site. The 49 "Page with redirect" addresses are the
expected state (a matrix of 1,689 requests: no loops, no errors, longest path 3 hops, every address ends on 200); the live
`robots.txt` (read on 14 December) disallows nothing, since the change of 27 November that swapped its `/admin/` and `/api/` lines
for a `noindex` header, which removes the cause of the 3 "blocked by robots.txt"; the managed IT page and the Chennai guide's link
to it have been live since PR #44; a crawl of 70 pages found no template problem (unique titles and descriptions, one `h1`, a
self-canonical on `www`, `noindex` only on three pages that are not in the sitemap). The faults that were real:

- `generate_lead` could be sent twice: two submits inside one task sent two enquiries and two events. And it was sent for a request
  the server discards as spam (the hidden field filled in), which stores nothing.
- `FAQPage` markup was on 30 pages (the home page, `/faq`, 28 service pages). Google stopped showing FAQ results in May 2026, and had
  limited them to government and health sites since September 2023, so the markup could earn nothing here.
- The IFSCA guide's search title and description did not say what the page answers, it left out paragraph 5 of the circular (which
  limits clauses 4(b) to 4(e) to advisories issued on or after 25 November 2026) and it had no "Sources" section; the CERT-In
  payment guide named its sources without linking them; the three older guides linked to the service pages only from a block at
  the end; the backup guide never named RTO or RPO; and nothing on the managed IT page compared IT support with managed IT.
- The guide page printed its paragraphs as plain text, so a link written inside a guide as `[text](/path)` would have shown as
  brackets (the blog page already read them). It is what the new in-text links needed.
- Found while testing the form: a visitor who submits before the page's script has run (or where it never loads) sends the form by GET,
  because the `<form>` has no `method`. The name, email and message then go into the address, and from there into the history, the
  server logs and, after consent, the `page_location` that `Analytics.tsx` gives Google Analytics. Two admin forms (change password,
  request a reset link) have the same default.

**Changed.**

- `components/site/ContactForm.tsx`: a `useRef` guard ignores a second submit in the same task (released on failure); the hidden field
  is read once and a filled one sends no `generate_lead`; the event is still sent after a 2xx answer, before the thank-you panel.
  `method="post"` here and in `components/site/ApplicationForm.tsx`, `components/admin/PasswordForm.tsx` and the request step of
  `components/admin/ResetPasswordForm.tsx`. The other admin forms were checked and need nothing (server actions are POST already; the
  invite form is disabled until the invite is read; the new-password step exists only after the script has run; the chat textarea has
  no name).
- `components/site/FaqList.tsx` (`faqSchema` deleted) and the eight templates that called it: `app/page.tsx`, `app/faq/page.tsx`,
  `app/services/cybersecurity/page.tsx`, `app/services/it-infrastructure/page.tsx`, `ServiceDetailPage`, `CloudSubservicePage`,
  `CybersecuritySubservicePage`, `ProductSubservicePage`. The visible questions stay.
- `app/page.tsx`: the hero picture has `fetchPriority="high"` (Lighthouse's "LCP request discovery" check goes from failing to passing;
  the median LCP did not move: 1,527 ms before, 1,525 ms after).
- `app/insights/[slug]/page.tsx` draws a guide's paragraphs with `BlogBody`. `lib/admin/content-actions.ts` now refuses, when a guide is
  saved, a link address that cannot be one (as it already did for a blog post), and the guide editor says that links can be written.
- The database, by `supabase/migrations/20261214120000_seo_aeo_followups.sql` and `supabase/rollback/12-seo-aeo-followups-rollback.sql`
  (generated by `scripts/generate-seo-followups-migration.mjs` from `lib/content/seo-followups.ts`, which is also the code fallback
  for the three seeded guides): twelve guarded updates, each applied only while its row reads as it did on 14 December. **Not applied.**
- `tests/seo-aeo-report.test.mjs` (15), `tests/e2e/lead-tracking.spec.ts` (8), two new and one reworked test in
  `tests/http-smoke.test.mjs`, one pin in `tests/seo-audit-fixes.test.mjs`; `package.json` lists the new file.

**Checked.** 488 unit tests; the 30 HTTP smoke tests on a production build; `tsc` clean; the whole browser suite in Chromium, 118
passed and 6 skipped against a production build and 120 passed and 4 skipped in the repository's own flow (the skips are admin tests
that need a database or their own server). `generate_lead` in Chromium with a stand-in `gtag`: one event for one click, for five
clicks and three Enter presses, and for two submits in one task; none for a 422, 429, 502, 503, a network failure, no analytics
consent or a filled hidden field. The new test fails on the old forms and passes on the new ones (and each of the four unit pins
fails if its attribute is removed). The SQL in a real Postgres (PGlite), 31 checks: guards, a second run changing nothing, an
edited place kept, a draft left alone, the rollback, the audit trigger. The live database was only read (about 23 read-only queries:
the guards, a claims scan of nine tables, the `updated_at` column). Lab Lighthouse on mobile: LCP 1.5 s on the home page, about 0.9 s
on the managed IT, cloud and guide pages; CLS 0; blocking time 0. `npm run lint` does not run (`next lint` is gone in Next 16 and there
is no ESLint configuration); not fixed.

**Not done, and why.** Nothing is merged, deployed or applied. The code goes first; the migration after it (the new links are
written as `[text](/path)` and show as text on the old code). The IFSCA sentence about paragraph 5 was written from the circular as
reproduced by TaxGuru, because the PDF on `ifsca.gov.in` could not be opened from here: compare it before applying. No new articles
(Windows Server to Proxmox, patch management and the rest): they need an author or reviewer who exists, commands someone has run
and approval, so none was invented. No `LocalBusiness` data (a virtual company has no public address, which Google requires), no
city pages, no redirect of unknown addresses. `/index.php` and `/terms.php` answer 403 from a Vercel platform rule (recorded on 21 November; `/index.php`
checked again on 14 December), so redirects for `.php` stay off. `lastmod` stays on guides and papers only: the database's `updated_at` holds migration dates, not edit dates.
Search Console's lists behind "Redirect error", "Crawled" and "Discovered", the sitemap warnings, the GA4 key-event star, the Rich
Results Test and the Business Profile hours (24 hours there, Monday to Saturday here) need the owner's accounts. What Vercel
answers to a POST for a prerendered page was not checked from here (the local build answers 200 with the page); the note's
checklist has a one-line check for after the deploy. No ranking, click-through or indexing change is promised.

## 14 December 2026 (later): the "Discovered, currently not indexed" list read; "URL will be indexed only if certain conditions are met" is not an error

**Asked.** The owner pasted Search Console's sentence "URL will be indexed only if certain conditions are met", said it shows as an
error in a test, and attached the export behind "Discovered, currently not indexed": 5 addresses as of 11 December, down from 47 on
17 November (`Chart.csv` 47, 44, 9, 5; every "Last crawled" is 1970-01-01).

**Found.** The sentence is a standing note under the result of "Test live URL", not an error and not the verdict. Google's help page
for the tool says that a valid live test does not mean the page will be indexed, and lists "Discovered, currently not indexed" and
"Crawled, currently not indexed" among the states the live test cannot show. A real problem shows as a red "URL is not available to
Google" with a reason under Page availability. The five addresses are `/services`, two Cloud & Datacenter sub-service pages, the
CERT-In guide of 29 November and the IT outsourcing white paper of 4 December. All five answer 200 with no redirect and no
`X-Robots-Tag` (header dumps from outside, 14 December), are in the live sitemap and are linked (the three service pages from the
navigation of every page, the guide and the paper from their lists). On a production build the three service pages say
`index, follow`, name themselves as canonical and have one `h1`; the guide's and the paper's templates never set `noindex`. "Last
crawled 1970-01-01" is the zero date: Google shows no crawl date for this status and says values it cannot show are exported as zeros.

**Changed.** Notes only. Row 10 of `notes/seo-aeo-report-2026-12-13.md` names the five addresses and the evidence and moves from
"Requires external access or manual action" to "Confirmed but not fixed" (the counts become 11, 8, 7, 6, 9); step 7 of its checklist
no longer asks for this export. No code, no data, no deploy.

**Not done, and why.** No change to the site: nothing was found that blocks or discourages the crawl of these five, and a change
made on a guess is a change without a reason. No claim that they will be indexed, or when. The list behind the 14 "Crawled, currently
not indexed" pages (row 9) and the sitemap warnings are still needed. A contextual link to the guide and the paper from the matching
service pages would add a path for Google to follow; it is a content change (a guarded migration) and waits for the owner.

## 19 December 2026: moving the Vercel project to another Vercel account: a plan and a runbook, nothing moved

**Asked.** "We plan now move our project from source vercel account to destination vercel account." No destination account, route
or date was given, so the work is a plan: `notes/vercel-account-move.md` (inventory, routes, runbook, checks, rollback, risks).

**Found (all read-only).**
- The Vercel login connected to Arena belongs to one team only, the Hobby team "Groot" (its owner). The destination account cannot
  be seen, so everything about it is a decision, not a finding.
- The project has 3 domains (`www`, the bare domain with a 308 to `www`, `infeara-live.vercel.app`; DNS is at Hostinger, which also
  serves the company's email and the Search Console verification), 4 variables, all Production only (one Sensitive, which nobody
  can read back), no cron jobs, no team webhooks, no deploy hooks, nothing that comes from an integration. Web Analytics is on.
- The repository names no team slug or project ID. The one coupling is the project's name: the `infeara-live.vercel.app` host rule
  in `next.config.ts` and its pin in `tests/legacy-redirects.test.mjs`.
- Vercel's project transfer carries the deployments, variables, domains, Git link, Web Analytics and settings, with "zero
  downtime". How it starts depends on the destination: a team the source login can join (dashboard), or another owner's account (a
  code valid for 24 hours and a claim link; the connector has no tool for it).
- A made-up name in Vercel's `vercel-dns-017.com` zone also resolves, so the `www` record, whose target is specific to this
  project, cannot go dead because the project moves. Not shown: how the edge treats a host name the destination has not claimed
  yet, so the runbook checks it right after the transfer.
- Vercel's Git page: one Git login sits on one Vercel account at a time (linking it to a second account removes it from the
  first); its commit-author check covers private repositories only, and this one is public.

**Changed.** Notes only: the runbook and this entry. No code, no data, no DNS record, no Vercel setting, no deployment.

**Not done, and why.** No transfer, no token, no claim code, no DNS or variable change: the destination, the project name, the
GitHub login that will serve the Git link and the date are still open (the note lists them). Branch protection, Actions secrets and
repository webhooks on GitHub could not be read (HTTP 403 for the integration) and are on the owner's checklist. Nothing is promised
about the Git link or the Sensitive variable after the move; the note says how to check and repair both.
