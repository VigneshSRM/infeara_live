# The daily SEO/AEO report of 13 December 2026: what was checked, what changed, what is left

Written 14 December 2026. The report covers 15 November to 12 December, says "no production changes", and lists
what its author could not see (the URL lists behind the Search Console counts, live robots and canonical checks,
Core Web Vitals, structured-data validation). This note checks every item against the code, a production build, the
live public pages and the live database (read-only), gives each one status, and records what was changed and how it
was tested. Nothing was written to the live database, deployed or published. Row 10 was updated later on 14 December,
when the owner sent the Search Console list behind it.

Each row of the table has exactly one of five statuses:

- **Confirmed and fixed**: a real fault, fixed in this branch. It is live only after the branch is merged and deployed
  and, for the guide wording, after the SQL below is applied.
- **Confirmed but not fixed**: a real fault or gap, left alone on purpose; the row says why.
- **Already resolved**: the report is behind the site; an earlier change fixed it.
- **Not reproducible**: checked as far as can be from outside the owner's accounts; no fault found.
- **Requires external access or manual action**: needs Search Console, GA4, Google Business Profile or a decision only the owner can take.

No ranking, click-through or indexing change is promised by any row. Search Console shows what happens, in two to four weeks.

The 41 items: 11 confirmed and fixed, 8 confirmed but not fixed, 7 already resolved, 6 not reproducible, 9 that need the owner or an outside account.

## How it was checked

- A production build (`next build`, `next start`) of the branch and, for "before", of `main` (`35e3ad1`). With no database
  configured the build shows the code fallback (the seed): 64 sitemap addresses, against 68 live. The four that exist
  only in the database are the two newest guides, `/white-papers` and the white paper.
- The live `robots.txt`, `sitemap.xml`, the response headers of four addresses and the IFSCA guide, read from outside.
- The live database, read-only: the guards the new migration relies on, a scan of nine content tables for unsupported claims,
  and the `updated_at` column. Nothing was written.
- Throwaway tools kept outside the repository: a 70-page crawler (status, headers, metadata, JSON-LD, links, word counts),
  a redirect matrix (1,689 requests), Lighthouse (mobile and desktop) in Chromium, Chromium with a stand-in `gtag` for GA4, and PGlite
  (Postgres compiled to WASM) for the SQL.
- Lab numbers are lab numbers: they say how the page behaves on a simulated slow phone, not what visitors experience.

## Status of every item

| # | Reported issue | URL / component | Evidence | Root cause | Fix | Priority | Status |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| 1 | Two "Redirect error" addresses (report: Critical) | The addresses are not in the report | Redirect matrix on a production build, 1,689 requests (every legacy rule, every sitemap address, 55 odd addresses; hosts www, apex and vercel.app; with and without slash and query): no loop, no error, longest path 3 hops (host, slash, rule), every legacy and sitemap address ends on a 200 page | Not found. Only the two addresses in Search Console can say | None | High until the two addresses are known | Requires external access or manual action |
| 2 | 49 "Page with redirect", validation Failed | `lib/redirects.ts`, `next.config.ts` | The 49 addresses of the 8 December export: 23 go 301 then 200, 19 go 308, 301, 200, 5 go 308, 200, and 2 are `http://` forms that end on 200. Every destination is a page in the sitemap | "Page with redirect" is a status, not an error: Google lists the old address and indexes the target. There is nothing to validate | None. The redirects stay until 21 November 2027 (`tests/legacy-redirects.test.mjs`) | Low | Already resolved |
| 3 | 26 "Not found (404)": retired or missing? | `lib/redirects.ts`, `tests/fixtures/search-console-404-2026-11-21.mjs` | The 66 old addresses known from the 21 November list each answer 200 or one 301 to a relevant page. An address that never existed answers a real 404: nothing is sent to the home page. None of the 66 occurs in 12 tables of the live database. The 26 cannot be matched one by one without the export; Search Console's own re-check is "Started" | Old-site and renamed addresses, mapped in earlier work | None new | Medium | Already resolved |
| 4 | `/index.php` and `/terms.php`, old addresses in the 404 list | The Vercel platform | The live `/index.php` answers 403 with `X-Vercel-Mitigated: deny` (14 December). Redirect rules for `.php` were added once and had to be removed | A platform rule answers `.php` before the application runs, so no redirect can | None. Never re-add `.php` rules. To change it: Vercel, Firewall | Low | Confirmed but not fixed |
| 5 | Broken internal links, loops and chains | Every page | 70 pages crawled, 67 distinct internal link targets: all answer 200 with no redirect; no page without an internal link. `tests/http-smoke.test.mjs` fails on a link to a redirecting or missing address | None found | None | Medium | Not reproducible |
| 6 | Sitemap: 136 submitted, 128 warnings (before: 68 and 64) | `app/sitemap.ts` | The live file on 14 December has 68 distinct addresses, valid XML, one `<loc>` each. Both counts are exactly double the earlier ones, which looks like counting, not content. The warning text is what is missing | Unknown without the details | None | High | Requires external access or manual action |
| 7 | Sitemap content: XML, canonical, status, indexability, robots line | `app/sitemap.ts`, `app/robots.ts` | All 64 local addresses answer 200, name themselves as canonical (https, www), carry no `noindex` and no `X-Robots-Tag`, and do not redirect. The three pages that do say `noindex` (`/thank-you`, `/admin/login`, `/white-papers` while it is empty) are not listed. The live `robots.txt` names the sitemap and has no `Disallow` | None found | None | Medium | Not reproducible |
| 8 | Accurate `lastmod` | `app/sitemap.ts`, `lib/seo/schema.ts` | 10 of the 68 addresses have `lastmod` (the publish day); the other 58 have none on purpose (no invented dates). The database `updated_at` cannot stand in: three guides published between August and October show 6 November (the date of the first CMS migration; nothing has changed them since), and two guides and the white paper share one timestamp on 3 December, because one statement touched all three. After the follow-up migration five guides have new text and keep their publish day | The content model has no "last reviewed" date | None. A date taken from `updated_at` would be wrong more often than right. The fix is a "last reviewed" field in the admin | Medium | Confirmed but not fixed |
| 9 | 14 "Crawled, currently not indexed" | The addresses are not given | No list. Every page in the sitemap is indexable, names itself as canonical and is linked (service pages from 65 of 70 crawled pages). The crawl finds 14 pages under 350 words (row 11), which may overlap; that is a guess | The list is needed | None | High | Requires external access or manual action |
| 10 | 9 "Discovered, currently not indexed" on 8 December (validation Passed); the export of 14 December lists 5, as of 11 December | `/services`, `/services/cloud-datacenter/cloud-ai-data-services`, `/services/cloud-datacenter/cloud-cost-optimization`, `/insights/ai-driven-agentic-attacks-business-payment-security`, `/white-papers/it-outsourcing-strategic-guide-2027` | All five answer 200 with no redirect and no `X-Robots-Tag` (header dumps from outside, 14 December), are in the live sitemap and are linked: the three service addresses from the navigation of every page (production build), the guide from the guides list and the paper from the white papers list (both read live). The three service pages say `index, follow`, name themselves as canonical and have one `h1` on a production build; the guide and the paper use templates that never set `noindex`. The count went 47 (17 November), 44 (24 November), 9 (28 November) and 5 (5 to 11 December). "Last crawled 1970-01-01" is the zero date, not a crawl: Google shows no crawl date for this status and says values it cannot show are exported as zeros | Google has the address and has not fetched it yet. Google's help page lists this status among those the live test cannot show, so a green "Test live URL" and this status can both be true. The guide (29 November) and the paper (4 December) were 12 and 7 days old on 11 December. For the three service pages no reason was found on the site: they are built like the pages Google has crawled | None in the code. Optional, in Search Console: Test live URL, then Request indexing for these five (a daily limit applies, nothing is promised); export again around 28 December | Low | Confirmed but not fixed |
| 11 | Thin and near-duplicate pages | `/industries` and its 7 sector pages, `/case-studies/*`, `/insights`, `/blogs` | Words: `/insights` 151, `/blogs` 247, case studies 174 to 195, the industries hub 301 and seven of the eight sector pages 302 to 331. The eight sector pages share a mean 59% (worst 75%) of their five-word runs | Template-style text; the case studies are illustrative patterns by design, not client stories | None. More words would be filler, and `noindex` or deleting is not justified. It needs real, approved examples from the owner | Medium | Confirmed but not fixed |
| 12 | 3 "Blocked by robots.txt" | `app/robots.ts`, `next.config.ts` | The live `robots.txt` on 14 December is `Allow: /` and the sitemap line, with no `Disallow`; `/admin` and `/api` say `noindex` in a header instead | Until the change recorded for 27 November it disallowed `/admin/` and `/api/`, and until 21 November the whole site (`notes/seo-audit.md`, `notes/build-log.md`) | That change; the live file read on 14 December shows it is deployed. Search Console's validation is "Started" | Medium | Already resolved |
| 13 | 5 "Alternate page with proper canonical tag" | Canonical tags, `next.config.ts` | Every page has one self-referencing `https://www.infeara.com` canonical; the apex, `http` and `vercel.app` forms redirect to www | An expected status: the page points to its canonical | None | Low | Already resolved |
| 14 | Titles, descriptions, H1, canonical host, Open Graph | Every template | 64 titles and 64 descriptions, all unique (22 to 59 and 93 to 159 characters), one `h1` each, `lang="en-IN"`, `og:*` and `twitter:*` complete, every canonical on `https://www` | Fixed by the 21 November audit | `tests/seo-limits.test.mjs` and `tests/http-smoke.test.mjs` keep it so | Medium | Already resolved |
| 15 | IFSCA/CERT-In guide: 196 impressions, 1 click | Database row `ifsca-cert-in-advisory-compliance-requirements-2026` | The title ("IFSCA CERT-In Compliance: Dec 2026 Requirements") and description do not say what the page answers, and the page omits paragraph 5 of the circular, which limits clauses 4(b) to 4(e) to advisories issued on or after 25 November 2026 | Snippet and content wording | New title (49 characters, 59 with the site name) and description (151), a paragraph on paragraph 5, links, a "Sources" section: `lib/content/seo-followups.ts` and the migration | Medium | Confirmed and fixed |
| 16 | CERT-In payment-security guide: sources named, not linked | Database row `ai-driven-agentic-attacks-business-payment-security` | The CERT-In note and the contact route were plain text | Same | Links and a "Sources" section, same files | Low | Confirmed and fixed |
| 17 | `/services/managed-it`: title, description, H1, structure, intent, Chennai relevance, calls to action, link from the Chennai guide | `app/services/managed-it/page.tsx`, `components/site/ManagedItSections.tsx` | Live since 8 December (PR #44). The report's 5 impressions at position 38.6 cover 15 November to 12 December, mostly before it | A generic service template | Done in PR #44 (`notes/managed-it-landing.md`) | High | Already resolved |
| 18 | Nothing answers "IT support" searches (IT support services Chennai, managed IT support for businesses) | `/services/managed-it` | None of the page's nine questions compares IT support with managed IT | Missing question | One more visible question, answered from the SLA's own words (database row, by the migration; code fallback in `lib/content/seo-followups.ts`) | Medium | Confirmed and fixed |
| 19 | Guides reach the commercial pages only from a block at the end | The three older guides | Crawl before and after: in-content links to `/services/cloud-datacenter` 17 to 18 and to the disaster-recovery page 5 to 6; the managed IT page was already linked from the block and now also from inside the text, with the service's own name as the link text | No links inside the text | Text links added in `lib/content/seo-followups.ts` | Medium | Confirmed and fixed |
| 20 | Backup validation, RTO and RPO | `/insights/a-backup-is-not-a-recovery-plan` | The guide never named RTO or RPO | Missing definitions | A paragraph with the NIST SP 800-34 Rev. 1 definitions and a link to the disaster-recovery page; no figures | Medium | Confirmed and fixed |
| 21 | New articles: Windows Server to Proxmox, patch management, VMware vs Proxmox, IIS troubleshooting, Windows Server hardening, a stand-alone RTO vs RPO | They do not exist | A guide of this kind needs commands that someone has run, a named technical reviewer (none is on record, so articles stay under the Organization) and the owner's approval to publish. Nothing was drafted or published | None | None | Medium | Requires external access or manual action |
| 22 | Vulnerability-management article | `/blogs/vulnerability-scan-or-penetration-test` | It exists (486 words) and links to the two sub-service pages; it cites no primary source | No references | None: same review as rows 15 to 20 would be needed, and the blog posts are outside the migration | Low | Confirmed but not fixed |
| 23 | Structured data: validity, duplicates, LocalBusiness | Every template | 70 pages: Organization and WebSite on all; Service and BreadcrumbList on the 28 service pages; Article on the 3 guides and 3 case studies and BlogPosting on the 4 posts, each with BreadcrumbList; BreadcrumbList on the 8 sector pages; no repeated type; absolute `https://www` addresses. No LocalBusiness on purpose: Google asks for the business's physical address, and Infeara is a virtual company that says so | None found | None | Medium | Not reproducible |
| 24 | FAQPage markup on 30 pages | `/`, `/faq`, the 28 service pages | Google stopped showing FAQ rich results on 7 May 2026 and had limited them to government and health sites since September 2023, so the markup could earn nothing here | Left over from before | Script removed from 8 templates and `faqSchema` deleted; the visible questions stay | Low | Confirmed and fixed |
| 25 | Structured data on the live pages in Google's Rich Results Test | Live addresses | Cannot be run from the build environment | None | The owner runs it on the home page, a service page and a guide after deployment | Low | Requires external access or manual action |
| 26 | `generate_lead` fires twice when the form is submitted twice in one task | `components/site/ContactForm.tsx` | Chromium with a stand-in `gtag`: two `requestSubmit()` calls in one task gave 2 API calls and 2 events; now 1 and 1 | The button is disabled by a state update that has not rendered yet | A `useRef` guard, reset when the request fails | High | Confirmed and fixed |
| 27 | `generate_lead` fires for a request the server discards | `ContactForm.tsx`, `app/api/contact/route.ts` | A filled hidden field `website` gets `200 {ok:true}` and nothing is stored, and the form counted it: 1 event, 0 leads; now 0 | Any 2xx was counted | The event is skipped when the field is filled | Medium | Confirmed and fixed |
| 28 | Fires once, only after success, never on failure | `ContactForm.tsx`, `components/analytics/Analytics.tsx` | 422, 429, 502, 503 and a network failure: 0 events; no analytics consent: 0 events and no GA script; success: exactly one `generate_lead` with `{method: "contact_form", page_path}`, after the answer | None found | `tests/e2e/lead-tracking.spec.ts` keeps it so (one test per case above) | High | Not reproducible |
| 29 | Does the backend receive enquiries? | `app/api/contact/route.ts`, table `leads` | The live table holds 2 real rows (12 November from `/contact`, 23 November from Careers). The audit log shows two test leads added and deleted on 28 and 29 November, which may be the report's two raw events (not verified) | None found | None | High | Not reproducible |
| 30 | Public forms write what was typed into the address when they are sent before the page's script has run | `components/site/ContactForm.tsx`, `components/site/ApplicationForm.tsx` | New test in `tests/e2e/lead-tracking.spec.ts` ("a form sent before the page's script has run"): JavaScript off, which is the same as clicking before the script has loaded; fill the name, email and message, click "Send enquiry". On the production build before the change the address after the click held the fields (the test failed on the query string); after it, the address is `/contact` and nothing more. `components/analytics/Analytics.tsx` passes `window.location.href` as `page_location`, so a page view sent from such an address, after consent, would carry them to Google Analytics (read from the code; not run) | A `<form>` with no `method` is sent by GET, and the browser puts every named field in the address | `method="post"` on both forms. React's `onSubmit` still takes over (and calls `preventDefault`) once the script has run, so nothing changes for a visitor whose page has loaded | Medium | Confirmed and fixed |
| 31 | The same default in two admin forms | `components/admin/PasswordForm.tsx`, `components/admin/ResetPasswordForm.tsx` (the request step) | Read from the code; these two were not run, because one sits behind sign-in and the other is disabled in the build environment (no Supabase variables). `PasswordForm`: two named password boxes, enabled in the page's HTML, no `method`. `ResetPasswordForm`, request step: a named email box that is enabled in the page's HTML wherever `isSupabaseConfigured` is true (it reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, both set in Production). Checked and left alone: `AcceptInviteForm` (its boxes and button are `disabled` in the page's HTML on the build, and a browser sends nothing from a disabled box); the sign-in form (a server action, `method="POST"` in the page's HTML on the build); the reset form's new-password step (it exists only after the script has read the link); `LeadChat` (its textarea has no `name`); every other admin form (server actions, POST by construction) | Same default as row 30 | `method="post"` on the two forms. The unit test pins both, and pins the reasons the others are left alone | Low (admin only; needs a click before the script has loaded) | Confirmed and fixed |
| 32 | `generate_lead` is not a key event; organic attribution | GA4 property settings | The report shows 2 raw events and 0 key events. Marking a key event is a property setting and counts from then on, not backwards | A setting, not code | Admin, Events, the star beside `generate_lead` (Editor role); one test enquiry; Realtime or DebugView | High | Requires external access or manual action |
| 33 | Core Web Vitals in the lab: LCP 2.5 s, CLS 0.1 | Home, managed IT, Cloud & Datacenter, key guides | Lighthouse, mobile, slow 4G and 4x CPU simulated, median of 3: LCP 1.52 s home, 0.91 to 0.92 s managed IT, cloud and guides; CLS 0; blocking time 0 ms; score 100. Desktop: 0.26 to 0.48 s | None found | None | High | Not reproducible |
| 34 | INP and field data | All | INP cannot be measured in a lab, and there is no Chrome UX Report or PageSpeed Insights access from the build environment | None | Search Console, Core Web Vitals; PageSpeed Insights on the five pages | High | Requires external access or manual action |
| 35 | The home page's LCP image has no priority hint | `app/page.tsx` | Lighthouse "LCP request discovery" failed (`fetchpriority=high` missing) and passes now. Median LCP 1,527 ms before, 1,525 ms after (5 runs each after a warm-up): no measurable change in the lab | Next 16's `preload` adds a preload link and no priority hint | `fetchPriority="high"` on the image | Low | Confirmed and fixed |
| 36 | The same hint is missing on pages with a hero photo | `components/site/PageHero.tsx`, `PhotoTile.tsx` | `/contact`: LCP 1.75 s (5 runs, 1.74 to 1.75 s), same Lighthouse flag | Same | Not changed: outside the pages the brief names. One prop in `PhotoTile` would do it | Low | Confirmed but not fixed |
| 37 | JavaScript, CSS, images, fonts, TTFB | Every page | One 13 KB stylesheet blocks rendering (about 160 to 190 ms in the lab's estimate); one framework chunk has 29 KB unused and 14 KB of legacy JavaScript; 142 images carry no width and height but sit in fixed-ratio boxes (CLS 0); one photo below the fold is 25 KB larger than its slot; fonts are preloaded; server response 20 to 80 ms | Framework defaults | None: scores are 99 to 100 | Low | Confirmed but not fixed |
| 38 | Opening hours: profile says 24 hours, site says Monday to Saturday 09:00 to 18:00 IST | Google Business Profile, `lib/content/site.ts` | The site agrees with itself (home: "24/7 monitoring options"; contact and SLA: working hours). The profile cannot be read from here | Only the owner knows whether a 24-hour service is offered | None. Decide the public hours and keep contracted out-of-hours monitoring separate | High | Requires external access or manual action |
| 39 | Unsupported claims on the older service pages | Network Infrastructure Setup, Offshore Development Center, Cloud Solutions & Migration | The three old addresses 301 to `/services/network-engineering`, `/services/turnkey-projects` and `/services/cloud-datacenter`. Nine tables of the live database scanned: no percentage, testimonial, uptime figure, saving or client count; "award", "guarantee", "ISO 27001" and "certified" occur only in disclaimers | None now | None | High | Already resolved |
| 40 | Baseline of external AI citations | Outside the site | The 57 Search Console AI impressions and the 6 GA4 assistant sessions are different measures and must not be added; citations have to be sampled by hand | None | The owner or an analyst | Low | Requires external access or manual action |
| 41 | Lint | `package.json` | `npm run lint` fails: `next lint` no longer exists in Next 16 (it looks for a folder called `lint`), and there is no ESLint dependency or config | Not part of the report | None | Low | Confirmed but not fixed |

## What changed

| File | Change |
| :-- | :-- |
| `components/site/ContactForm.tsx` | A `useRef` guard ignores a second submit in the same task and is released on failure; the hidden field is read once and a filled one sends no `generate_lead`. The event is still sent after the answer is 2xx and before the thank-you panel. The form is sent by POST if it is submitted before the script has run |
| `components/site/ApplicationForm.tsx` | The same `method="post"` |
| `components/admin/PasswordForm.tsx`, `components/admin/ResetPasswordForm.tsx` | `method="post"` on the password form and on the reset request form (row 31). Admin code, outside the report's own items; two lines, and they can be dropped without touching anything else |
| `components/site/FaqList.tsx` | `faqSchema` removed; the comment says why |
| `app/page.tsx`, `app/faq/page.tsx`, `app/services/cybersecurity/page.tsx`, `app/services/it-infrastructure/page.tsx`, `components/site/ServiceDetailPage.tsx`, `CloudSubservicePage.tsx`, `CybersecuritySubservicePage.tsx`, `ProductSubservicePage.tsx` | FAQPage script removed; the visible `FaqList` stays. `app/page.tsx` also gives the hero image `fetchPriority="high"` |
| `app/insights/[slug]/page.tsx` | A guide's paragraphs are drawn by `BlogBody` (links, bullets, `###`, bold), the same reader the blog uses; a plain paragraph renders as before (tested for every seeded guide) |
| `lib/admin/content-actions.ts`, `app/admin/(dashboard)/insights/[id]/page.tsx` | Saving a guide refuses a link address that cannot be one, as saving a blog post does; the editor says links can be written |
| `lib/content/seo-followups.ts` | The added wording, the code fallback for the three seeded guides and the managed IT question |
| `lib/content/index.ts` | Reads the fallback; the seed itself is not edited |
| `scripts/generate-seo-followups-migration.mjs` | Writes the two SQL files from `seo-followups.ts` |
| `supabase/migrations/20261214120000_seo_aeo_followups.sql`, `supabase/rollback/12-seo-aeo-followups-rollback.sql` | Twelve guarded updates and their undo (below). **Not applied** |
| `tests/seo-aeo-report.test.mjs` (15), `tests/e2e/lead-tracking.spec.ts` (8), `tests/http-smoke.test.mjs` (two new, one reworked), `tests/seo-audit-fixes.test.mjs` (one pin), `package.json` | Tests |

The migration changes, only where the row still reads as it did on 14 December: the IFSCA guide's search title and
description, two sections and a new last section "Sources"; the CERT-In payment guide's help section and a "Sources"
section; one section in each of the three older guides (the backup guide has two); and one more question on
`/services/managed-it`. A place an editor changed in the admin is left as written, and the run says which. It switches
the audit trigger off for its own run and on again only if it was on. No table, policy, grant or function is touched.

## Before and after

| Area | Before (`main`) | After (branch) |
| :-- | :-- | :-- |
| HTTP and redirects | 1,689 requests: 0 loops, 0 errors, longest path 3 hops, every legacy and sitemap address ends on 200 | The same 1,689 requests, identical results |
| Crawl, 70 pages | 0 template problems; 64 of 64 unique titles and descriptions; one `h1`; self canonicals | Identical on all 37 pages the change does not touch; the 33 that differ are listed below |
| Structured data | FAQPage on 30 pages (`/`, `/faq`, 28 service pages) | None. Organization, WebSite, Service, Article, BlogPosting and BreadcrumbList unchanged; no LocalBusiness |
| Internal links | 67 distinct targets, all 200 | The same; the three guides gain 1, 1 and 3 links |
| Words on changed pages | managed IT 2,056; backup guide 315; cloud guide 299; managed IT guide 363 | 2,123; 413; 311; 382 |
| Lighthouse mobile, lab | Median of 3: home 1,530 ms, contact 1,757 ms, managed IT, cloud and guides about 0.92 s | Median of 5 after a warm-up: home 1,525 ms, contact 1,748 ms; median of 3: managed IT 0.91 s, cloud and guide 0.92 s. (Straight after a rebuild, with the image cache empty, the first runs read up to 2.4 s: warm the server first.) CLS 0 and blocking time 0 throughout |
| Lighthouse desktop, lab | Not measured | Home 378 ms, managed IT 256, cloud 255, backup guide 475 |
| Home LCP priority hint | Missing (check failed). Median LCP 1,527 ms | Present (check passes). Median 1,525 ms |
| `generate_lead` | One click: 1 event. Two submits in one task: 2 events and 2 API calls. Filled hidden field: 1 event, 0 leads | 1 event. 1 event and 1 API call. 0 events |
| Form sent before the script has run (JavaScript off) | `GET /contact?name=…&email=…&message=…` | `POST /contact`, no query string |

The 33 crawl differences: the FAQPage script gone from 30 pages (`/`, `/faq`, 28 service pages), one more
question on `/services/managed-it`, and the three older guides' links and words. The two newest guides exist only in the database, so the
crawl cannot show their change; the PGlite run and a read-only comparison with the live rows cover it.

Tests, all run on the branch as it stands: `npm run test:unit` 488, `npm run test:http` 30 (production build), `npx tsc --noEmit`
exit 0, and the whole Playwright suite in Chromium twice: against a production build 118 passed and 6 skipped, and in the repository's
own flow (a dev server with the database switched off) 120 passed and 4 skipped. The skips are admin tests that need a database or
their own server. The suite had 112 passed and 4 skipped before; the 8 new tests are in `tests/e2e/lead-tracking.spec.ts`.
The SQL in a real Postgres (PGlite): 31 checks, including a second run changing nothing, an edited place kept, a draft guide left
alone and the rollback restoring the original rows. `npm run lint` does not run (row 41).

## Not done, and why

- The articles in row 21, any author or reviewer name, a "last reviewed" date (row 8), real client or industry material (row 11): they
  need facts only the owner has. Nothing was invented.
- No `LocalBusiness` data, no new city or neighbourhood pages, no sitewide `noindex`, no redirect of unknown addresses to the home page.
- The IFSCA paragraph on paragraph 5 was written from the circular's text as published by TaxGuru; the PDF on `ifsca.gov.in` could not
  be opened from the build environment. **Compare the sentence with the PDF before applying the SQL.** The guide's "Sources"
  section points readers to the circular.

## Risks

- The new links in a guide are written as `[text](/path)`. Deploy the code first: with the old code the brackets would show as text
  until it is deployed. The SQL says so at the top.
- The migration sends no IndexNow message and does not touch `lastmod`; the guides keep their publish day.
- A visitor whose browser fills the hidden `website` field is not counted as a lead. The API already discarded that request, so
  nothing is lost that was stored before.
- A visitor who submits before the script has loaded no longer leaves their details in the address. On the local production build a POST to
  `/contact` answers 200 with the contact page again; what Vercel's edge answers to a POST for a prerendered page was not checked from here
  (it may be an error page). Either way nothing goes into the address, and what they typed is lost as it was before. Check it once after
  deployment (the checklist says how).
- `fetchPriority="high"` has no lab effect; if it ever hurts on a busy page, it is one line to remove.
- Rollback: revert the pull request, and run `supabase/rollback/12-seo-aeo-followups-rollback.sql`. The rollback keeps an editor's own
  later version of a place and removes only what the migration added. In Vercel, the previous production deployment can be promoted.

## Deployment checklist

1. Check the pull request (`validate` runs `npm ci`, `typecheck` and `test:unit`), then merge. Vercel deploys `main`.
2. Compare the IFSCA sentence about paragraph 5 with the circular's PDF (see above).
3. Apply `supabase/migrations/20261214120000_seo_aeo_followups.sql` in the Supabase SQL editor (or ask for it to be run through the
   connector). It is safe to run again. The pages follow within five minutes (`revalidate = 300`).
4. Open `/insights/ifsca-cert-in-advisory-compliance-requirements-2026` and view the source: the title should read "IFSCA CERT-In
   Circular: 25 December 2026 Deadline — Infeara". Open `/services/managed-it` and look for the new question.
5. Save the IFSCA guide once in the admin (this sends IndexNow), or use "Request indexing" for it in Search Console. A migration sends nothing.
6. GA4: Admin, Events, star beside `generate_lead`. Accept analytics on `/contact`, send one enquiry, and check Realtime or DebugView for one
   `generate_lead`. Delete that test lead in the admin afterwards.
7. Search Console: export the lists behind "Redirect error", "Crawled, currently not indexed" and the sitemap warnings and send them (the
   "Discovered, currently not indexed" list came on 14 December: row 10); press "Validate fix" where it is offered. Run the Rich Results Test on three pages.
8. Decide the public opening hours and change the profile or the site so they agree.
9. In two to four weeks compare Search Console for the IFSCA guide (clicks and click-through), `/services/managed-it` (impressions, position) and
   "managed it services in chennai". Small numbers move for many reasons.
10. Once deployed, send the contact page a bare POST, which is what a browser sends when a visitor clicks before the script has loaded:
    `curl -i -X POST https://www.infeara.com/contact --data name=test` (nothing is stored: this is the page, not `/api/contact`). A 200
    with the contact page is what the local build does. A 405 would mean a visitor in that rare case sees an error page instead; the details
    are out of the address either way, and the page can be made to answer a POST with a small change.

## Running the checks again

```
npm ci
npm run test:unit
npx tsc --noEmit
npx next build && npx next start -p 3000        # in another shell:
npm run test:http
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/lead-tracking.spec.ts   # production build
node scripts/generate-seo-followups-migration.mjs   # rewrites both SQL files; the unit test fails if they differ
```

Note: with the Next 16.4.5 dev server in the build environment, a page opened as `http://127.0.0.1:3100` did not hydrate (the dev server blocks
the hot-reload socket from that origin: `allowedDevOrigins`), so client-side tests failed there; `http://localhost:3100` and a production
build are fine. `playwright.config.ts` was not changed.
