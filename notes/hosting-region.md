# Hosting region — 27 November 2026

The owner asked which region the server is hosted in, and asked for it to be in India.

## Where things run

| What | Where | How it is known |
| :--- | :--- | :--- |
| Vercel Functions: the page renderer, the five-minute rebuilds of public pages, the staff area, `POST /api/contact` and the check in front of `/admin` | **Was `iad1`, Washington, D.C., USA. Now `bom1`, Mumbai, India.** | Vercel's record of the 27 November production deployment (`dpl_2woCDvXLuFvuvYeADe6ALaVGH74t`) said `regions: ["iad1"]`, plan Hobby, Fluid compute. No `vercel.json` existed, so Vercel's default applied ([Vercel: configuring regions](https://vercel.com/docs/functions/configuring-functions/region)). |
| Files and pages that Vercel caches | Vercel's CDN, at the edge nearest each visitor, wherever the functions run | the same Vercel page |
| Database (Supabase) | **Sydney, Australia (`ap-southeast-2`), as far as public DNS can tell. Not in India.** | `db.<project ref>.supabase.co` has one address, `2406:da1c:10e4:6400::4acf`, in Amazon's range (AS16509), and ipinfo.io places it in Sydney, New South Wales. To repeat it: look up the `AAAA` record of that name, then look the address up. **Not confirmed in the Supabase dashboard**: the connected Supabase tooling lists no projects (the project is in an organisation it cannot see), so *Project Settings → General → Region* is the place to confirm it. |
| Build machines | Vercel's, not chosen by the project | not changed |

## What changed

`vercel.json` now says `{ "regions": ["bom1"] }`.

The project's Function Region could not be changed from the tooling used here (its project-update call
does not expose it), and a file in git is the better place anyway: it is reviewed, it cannot be changed by
a click, and a preview deployment follows it too. `tests/hosting-region.test.mjs` pins it, and fails if a
second region is added (the Hobby plan allows one region; a second one makes the deployment fail before the
build starts) or if a route picks its own region or the edge runtime.

## What it does, and what it does not

- **Pages and files that Vercel caches were already served from the edge nearest the visitor.** No change.
- **Work that is not cached now starts in Mumbai, not Washington:** the staff area, the contact form's
  `POST`, and the five-minute rebuilds of public pages. For a visitor or a staff member in India, the first
  leg of every such request is now short.
- **Every database query still goes to Sydney.** A function in Mumbai is nearer to Sydney than one in
  Washington, so this is better than before, but it is not close. Vercel's own advice is that choosing
  regions far from the services a function calls increases latency, and that a function should run close to
  its data. The complete answer is the database in India too (below).
- **Until the database moves**, `syd1` (Sydney) would shorten the database trips most, at the cost of a long
  trip from India to the function. `bom1` was chosen because India was asked for. Changing it later is one
  line in `vercel.json` and one in the test.

## Check it after a deployment

1. The deployment record's `regions` should read `["bom1"]` (the Vercel API, or the deployment's page in the
   dashboard). It read `["iad1"]` before.
2. An uncached response's `X-Vercel-Id` header is `<edge>::<function region>::<id>`
   ([format](https://http.dev/x-vercel-id)). For `https://www.infeara.com/admin/login`, asked from a server
   in the US, it was `iad1::iad1::…` before and should read `iad1::bom1::…` now. A cached page shows only the
   edge (`iad1::<id>`), because no function ran for it. A public service that prints every header, such as
   `api.hackertarget.com/httpheaders/?q=<address>`, shows it.
3. If the dashboard (*Settings → Functions*) shows a different region, trust the deployment record: it says
   what that deployment actually uses.

## Moving the database to India (not done: it needs the owner)

Supabase cannot change a project's region once it exists: "Once you select a region for your project, you
cannot change it. If you need to move to a different region, migrate to a new project within Supabase"
([Supabase: Available regions](https://supabase.com/docs/guides/platform/regions)). South Asia (Mumbai),
`ap-south-1`, is on the list. Restoring or duplicating a project keeps the source's region, so that does not
help.

An outline. Every step needs the owner's Supabase and Vercel access:

1. In the same Supabase organisation as the current project, create a project in `ap-south-1`.
2. Build the schema: the migrations in `supabase/migrations/`, in order. Then copy the data from the old
   project, which keeps everything edited in the admin since the seed: leads, blog posts, case studies,
   insights, sub-services, white papers, FAQs and the audit log.
3. Copy the files in the `media` and `documents` Storage buckets, and move the staff accounts (the `auth`
   schema) or invite them again. Sessions end either way.
4. In Vercel, replace `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY`, then redeploy: `NEXT_PUBLIC_*` values are baked into a build.
5. In the new project's Authentication settings, set the Site URL and the redirect URLs the staff area uses
   (`/admin/reset-password` and `/admin/accept-invite`).
6. Check a test enquiry arrives in Leads, that staff can sign in, that a published post still loads and that
   the media library lists its files. Keep the old project, paused, for a few weeks.

Do the switch in a quiet hour: an enquiry sent between the copy and the switch would otherwise be lost.

## What the site says about data and hosting

The privacy policy says service providers may process data outside India ("These may include website
hosting, email delivery, analytics and IT support providers. Where a provider processes data outside India,
we take reasonable steps…"). That is true today: the database is in Sydney, the functions ran in
Washington until this change and now run in Mumbai, and analytics is Google's. No page claims that data is
kept in India, and none should until the database has moved.
