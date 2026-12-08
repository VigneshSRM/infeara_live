# The managed IT page as the commercial landing page: 8 December 2026

An SEO review listed five recommended actions. This note records what each one became, where every
statement on the page comes from, what was left for the owner, and how to undo or repeat it.

## The five actions

| # | Recommended action | What was done |
| :--- | :--- | :--- |
| 1 | Strengthen `/services/managed-it` as the primary commercial landing page | The page keeps its database text (eight deliverables, six outcomes, nine questions) and gains four built sections after the shared delivery model: **Scope**, **Delivery from Chennai**, **Industries we support**, **How support works**. The search description now says where the company is and who it serves. A question is asked the way people search for it. The page now reads "managed IT", not "managed it", in its closing call to action and under its picture. |
| 2 | Add clear service scope, delivery model, industries served and support processes | One section each, with its own `h2` (see below). |
| 3 | Add Chennai-specific operational information that is accurate and useful | Base, office, hours and onsite arrangements as a fact list, taken from `/about`, `/contact` and the footer; and one planning note, "Plan recovery for the monsoon", with two named sources. |
| 4 | Link the Chennai blog to the commercial page using natural contextual anchor text | The guide's last section now links from inside a sentence: "…set out on its [managed IT services] page." (before: a bullet reading "Read about Infeara's managed IT services"). The case-study links to the page also read "Managed IT Services" now, not "managed it". |
| 5 | Keep the blog informational rather than duplicating the service-page content | The guide's last section no longer lists what the service contains or how it is delivered: it is three short paragraphs (a pointer, the enquiry link and the disclosure) where it was five. No run of nine words is shared between the guide and the page (`tests/managed-it-landing.test.mjs`); the one shorter run they share, seven words, is in Infeara's own list entry. |

## The page, section by section

| Section | Says | Comes from |
| :--- | :--- | :--- |
| Scope: systems we manage | Servers, virtualisation and storage; directory and identity; endpoints; network devices; backup jobs with restore tests | The service's own answer to "Which systems can you manage?" and its backup item |
| Scope: outside the standard scope | Systems not named in the schedule; software development and new project work; hardware and licence purchases; work outside the supported hours; third-party application support; statutory audit, legal or regulatory advice | The service's answer to "What is not covered by a managed IT agreement?" and the exclusions list on `/sla` |
| Delivery from Chennai | Remote by default; onsite for hardware replacement, cabling and anything needing physical access; planned with the client and recorded against the asset | The service's hybrid-delivery question, `hybridAnswers` in `lib/content/copy-refresh.ts`, `/about` |
| At a glance | Based in Chennai, Tamil Nadu; serves organisations in Chennai and across India; **no office**, meetings online or at your site; working hours `company.hours`; supported hours set per client | `/contact` (the office line, word for word), the footer, `lib/content/site.ts`, `/sla` |
| Plan recovery for the monsoon | The north-east monsoon (October to December) is the main rainy season around Chennai; the city flooded badly in December 2015; in December 2023 Cyclone Michaung closed the airport, shut factories in and around the city and caused power outages; a recovery plan has to work on a day when the office cannot be reached; restore times are measured, not assumed | World Weather Attribution, *Chennai floods, December 2015* (the floods, and "the area's main rainy season occurs from October through December during the northeast monsoon"); BBC News, *Cyclone Michaung: heavy rains in southern India*, 5 December 2023 (airport closed, factories closed per Reuters, power outages and water-logging). Both were read on 8 December 2026. The last sentence is the service's own backup item. |
| Industries we support | The sectors whose own page lists managed IT (six today), each linking to its page; "We do not claim every sector." | The database: `industries.services`, so editing a sector updates the page |
| How support works | Priority 1 to 4 with definitions, the escalation path, the monthly report, and why response numbers are not published | `lib/content/support-model.ts`, shared with `/sla` |

The sections contain **no number except the two flood years**, no response time, no client, no certification
and no claim of an office. `npm run test:http` also fails if any page says "our office" and the like.

## What is not on the page, and why

Only the owner knows these, so none is invented. Each can be added under the heading it belongs to, in
`lib/content/managed-it.ts`, once it is true:

- which parts of Chennai the team can reach at short notice, and how soon (an onsite response commitment);
- languages support is given in;
- the sizes of organisation the service suits beyond "a small, overloaded or between-hires internal team";
- support hours as a client would be offered them (the page gives the working hours, `company.hours`, and says
  the supported hours are in each client's schedule).

Sector pages (eight) still share much of their wording, and the three case studies are short. That is not
changed here either: it needs real details from the owner.

## What changed in the database

`supabase/migrations/20261208150000_managed_it_landing_page.sql`, made by
`node scripts/generate-managed-it-landing-migration.mjs` from `managedItLanding` in
`lib/content/copy-refresh.ts`. Three guarded updates, each holding only while the row still reads as it did
on 8 December 2026 (read from the live database before the file was written):

1. `services.seo_description` for `managed-it`:
   "Managed IT services from Infeara Technologies: monitoring, patching, backup verification, incident response and monthly reporting under agreed service levels."
   became "Managed IT services in Chennai and across India: monitoring, patching, backup checks, incident response and monthly reports under written service levels." (153 characters).
2. One element of `services.faqs`: "Where is managed IT delivered from?" became "Do you provide managed IT services in Chennai?", with a fuller answer that also says the company is
   virtual with no public office address. The other eight questions are untouched and keep their places.
3. The last section of the Chennai guide, `blog_posts.body`: five lines became three (see action 5).

Run against a real Postgres (PGlite) on rows shaped like the live ones: the three updates, a second run
(no change), the rollback (rows restored exactly), an editor having changed each place first (each guard keeps
the editor's work, independently), a draft (not touched), another service or post with the same question or heading
(not touched), and the audit trigger (silent during the run, enabled again after).
`supabase/rollback/11-managed-it-landing-page-rollback.sql` puts all three back.

## After it is live

- The database change shows within five minutes (pages are rebuilt on that timer); the new sections show once
  the pull request is merged and deployed.
- A migration does not send an IndexNow message. To tell Bing, open the Managed IT service and the Chennai guide
  in the admin and press Save (`notes/indexnow.md`); for Google, inspect `https://www.infeara.com/services/managed-it`
  in Search Console and use Request indexing.
- If the page is edited in the admin later, keep the four built sections in step with it: the scope lists restate the
  service's own questions, and a test (`tests/managed-it-landing.test.mjs`) fails when they stop doing so.
