# Hosting region — 27 and 28 November 2026

The owner asked which region the server is hosted in, and asked for it to be in India: first the functions
(27 November), then the database (28 November, `notes/supabase-mumbai-migration.md`).

## Where things run

| What | Where | How it is known |
| :--- | :--- | :--- |
| Vercel Functions: the page renderer, the five-minute rebuilds of public pages, the staff area, `POST /api/contact` and the check in front of `/admin` | **Was `iad1`, Washington, D.C., USA. Now `bom1`, Mumbai, India** (since 27 November). | The deployment record's `regions` field, and the second part of the `X-Vercel-Id` header (below). |
| Files and pages that Vercel caches | Vercel's CDN, at the edge nearest each visitor, wherever the functions run | Vercel's documentation on regions and the CDN. |
| Database (Supabase) | **Was Sydney, Australia (`ap-southeast-2`). Now Mumbai, India (`ap-south-1`)** (since 28 November). | Supabase's record of the project (`region`), and public DNS: `db.<project ref>.supabase.co` has one address, in Amazon's range (AS16509), which ipinfo.io places in Mumbai for the new project (ref `kbelphvjlsvbsktgriwc`) and in Sydney for the old one (ref `plxnxfqudvvqmieptyei`, deleted on 28 November 2026). |
| Build machines | Vercel's, not chosen by the project (the build log says Washington, D.C.) | Not changed. A build is not a request: no visitor's data passes through it. |

## What changed

`vercel.json` now says `{ "regions": ["bom1"] }`.

The project's Function Region could not be changed from the tooling used here (its project-update call
does not expose it), and a file in git is the better place anyway: it is reviewed, it cannot be changed by
a click, and a preview deployment follows it too. `tests/hosting-region.test.mjs` pins it, and fails if a
second region is added (the Hobby plan allows one region; a second one makes the deployment fail before the
build starts) or if a route picks its own region or the edge runtime.

The database is a new Supabase project in `ap-south-1`, and the three Supabase variables in Vercel point at
it. What was copied, what was not, what the owner still has to do and how to go back are in
`notes/supabase-mumbai-migration.md`.

## What it does, and what it does not

- **Pages and files that Vercel caches were already served from the edge nearest the visitor.** No change.
- **Work that is not cached starts in Mumbai, and so does its database query.** The staff area, the contact
  form's `POST` and the five-minute rebuilds run in Mumbai and talk to a database in Mumbai. For a visitor or a
  staff member in India, every leg of such a request is short. Before 27 November it ran in Washington and
  crossed to Sydney; for a day it ran in Mumbai and still crossed to Sydney.
- **That is not the same as all data staying in India.** Vercel's CDN caches pages and files at edges around
  the world, analytics (when a visitor allows it) is Google's, and Vercel and Supabase run their own systems
  (backups, logs, support access) whose location is theirs to state. No page may claim that *all* data stays
  in India. A statement about where the database runs would now be true, and is the most that may be said.
- **Hobby plan, one region.** If the plan ever allows more, a second region closer to other visitors is a
  one-line change in `vercel.json` and in the test.

## Check it after a deployment

1. The deployment record's `regions` should read `["bom1"]` (the Vercel API, or the deployment's page in the
   dashboard). It read `["iad1"]` before 27 November.
2. An uncached response's `X-Vercel-Id` header is `<edge>::<function region>::<id>`
   ([format](https://http.dev/x-vercel-id)). For `https://www.infeara.com/admin/login`, asked from a server
   in the US, it was `iad1::iad1::…` before and reads `iad1::bom1::…` now. A cached page shows only the
   edge (`iad1::<id>`), because no function ran for it. A public service that prints every header, such as
   `api.hackertarget.com/httpheaders/?q=<address>`, shows it.
3. If the dashboard (*Settings → Functions*) shows a different region, trust the deployment record: it says
   what that deployment actually uses.
4. The database: ask Supabase for the project (`region` should read `ap-south-1`), or look up the address of
   `db.<project ref>.supabase.co` and ask ipinfo.io where it is. To prove that the live site is using it, send
   a test enquiry and look for the lead in the project's `leads` table (then delete it).

## What the site says about data and hosting

The privacy policy says service providers may process data outside India ("These may include website
hosting, email delivery, analytics and IT support providers. Where a provider processes data outside India,
we take reasonable steps…"). That stays true: the CDN, analytics and the providers' own systems are not in
India. The functions and the database now are. Nothing on the site was changed to say so, and nothing needs
to be: the owner asked where the servers are, not for a new claim.
