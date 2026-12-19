# Moving the Vercel project to another Vercel account: plan and runbook

Written 19 December 2026. **Status: a plan. Nothing has been moved, deployed, changed or deleted.**

What this note says about today's project was read on 19 December from the Vercel connector (read-only: the project, its
domains, the names and types of its variables, the team) and from the public internet (DNS, response headers, `robots.txt`,
the sitemap). The **destination account could not be seen**: the Vercel login connected to Arena belongs to one team only, the
Hobby team "Groot". Everything about the destination is therefore a decision to make, not a finding. Vercel's rules are taken
from its pages "Transferring a project" (updated 14 December 2026), "Claim Deployments", "Deploying Git Repositories with
Vercel" and "Add a Custom Domain".

## The short version

- Use Vercel's **project transfer**, not a rebuild. It carries the deployments, the four environment variables, the three
  domains, the Git link, Web Analytics and the project settings, and Vercel describes it as "zero downtime". A rebuild loses
  the deployment history and the Web Analytics history, and the Sensitive variable has to be typed in again.
- **How** the transfer is started depends on who owns the destination: see "Which route".
- **DNS at Hostinger is not touched.** It also holds the company's email and the Search Console verification, so the
  nameservers must never be moved to Vercel as part of this. Section "Risks" (number 6) says why no DNS change is expected.
- The code needs **no change** if the project keeps the name `infeara-live`. If the name has to change, one redirect rule and
  its test change with it.
- Allow about 30 minutes for the move itself (nobody merges, deploys or edits settings during it) and two days of watching.

## What is on the project today (19 December 2026)

| Item | Today |
| --- | --- |
| Account | Hobby team "Groot" (slug `groot-ef07`), owner: the `vigneshsrm` login, which belongs to no other team |
| Project | `infeara-live`: Next.js, Node 26.x, no custom build, install or output command, no root directory |
| Git | GitHub `VigneshSRM/infeara_live`, **public**, production branch `main`, fork protection on, no deploy hooks |
| Domains on the project | `www.infeara.com`, `infeara.com` (308 to `www`), `infeara-live.vercel.app`. The first two are verified and correctly configured; their DNS is **external** (Hostinger, `ns1.dns-parking.com` and `ns2.dns-parking.com`). The account holds **no** domain of its own, so there is no domain registration to move |
| Environment variables | 4, all **Production only**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_GA4_ID` (encrypted) and `GA4_PROPERTY_ID` (**Sensitive**: nobody can read its value back). None comes from an integration, none is a shared team variable, none is set in `vercel.json`. Not set yet: `SUPABASE_SERVICE_ROLE_KEY`, `GA4_SERVICE_ACCOUNT_JSON`. There are no Preview or Development variables |
| Switched on | Web Analytics (has data), Speed Insights (no data), Preview Comments, Deployment Protection "all except custom domains", OIDC tokens (team issuer), "expose system environment variables" |
| Not used (as far as the read shows) | cron jobs (none defined), team webhooks (none), deploy hooks (none); no variable comes from a Vercel store or a Marketplace integration |
| Function region | `vercel.json` pins `bom1` (Mumbai); the project's own default is `iad1`. The file wins and travels with the code (`tests/hosting-region.test.mjs`) |
| Automatic addresses | `infeara-live-groot-ef07.vercel.app`, `infeara-live-git-main-groot-ef07.vercel.app` and one per branch. They carry the team slug, so they change with the move. Nothing in the repository uses them |
| Retention | team default: deployments expire after 7 days, the latest 10 are kept |
| Latest production deployment | the merge of PR #46 (`faedd4c`), 14 December |

DNS records of `infeara.com` at Hostinger, as published on 19 December (the TTLs are not visible from outside):

| Name | Records |
| --- | --- |
| `infeara.com` | `A 216.198.79.1` · `MX 5 mx1.hostinger.com`, `MX 10 mx2.hostinger.com` · `TXT v=spf1 include:_spf.mail.hostinger.com ~all` · `TXT google-site-verification=…` (Search Console) |
| `www.infeara.com` | `CNAME 1992c456e197966a.vercel-dns-017.com.` (answers `64.29.17.1` and `216.198.79.1`) |

## What Vercel moves, and what it does not

Moves: the deployments; the environment variables (copied); the project's configuration; domains and aliases; the project name;
builds; the Git repository link; security settings; cron jobs; Preview Comments; Web Analytics; Speed Insights; the function
region. The original project is hidden from the source dashboard when the transfer starts.

Does not move: Marketplace integrations (none here); usage (resets); the Active Branches list (empty at first); runtime and build
logs; monitoring data; log drains; Blob, Secure Compute and Static IPs, Sandboxes. Variables set inside `vercel.json` (`env`,
`build.env`) are not copied either; this project has none (`vercel.json` only sets `regions`).

Vercel's page does **not** say: whether a Sensitive variable is copied (it says variables are copied and names no rule for
Sensitive ones); whose GitHub login serves the Git link afterwards; whether the claim flow shows the same confirmation screen
as the dashboard flow. Each of these has a check below.

## Which route

| Destination | Route | Why |
| --- | --- | --- |
| A **Pro team** that the `vigneshsrm` login can join as a member (the owner invites it, or you create the team) | **1. Dashboard transfer** | Vercel: "You must be an owner of the team you're transferring from, and a member of the team you're transferring to." The login is the Owner of Groot. The confirmation screen lists the domains, aliases and variables that will move |
| **Another person's account**, or a **Hobby account** (one user; it cannot add members) | **2. Transfer request and claim link** | Vercel points to this flow for "a team owned by another account". The source owner creates a code (valid 24 hours); the destination owner opens a link and chooses where the project lands |
| Neither works | **3. Rebuild** | Last resort: see the end of this section |

**Route 1, steps.** (a) The destination team's owner invites the source login as a member. (b) The destination team has a payment
method (Vercel asks for one before a transfer). (c) Source project, Settings → General → Transfer Project → Transfer → pick the
destination team → keep the name `infeara-live` → read the list of domains, aliases and variables → Transfer. (d) Wait for the
"transfer complete" email (10 seconds to 10 minutes; meanwhile no new deployments, no settings edits).

**Route 2, steps.** The Vercel connector in Arena has no tool for this request, so it is made by the owner, with a token of the
source account (Account Settings → Tokens, for the team "Groot", expiring in a day):

```
export VERCEL_TOKEN=...          # never paste the token into a chat or a file in the repository
curl -s -X POST "https://api.vercel.com/projects/infeara-live/transfer-request?slug=groot-ef07" \
  -H "Authorization: Bearer $VERCEL_TOKEN" -H "Content-Type: application/json" -d '{}'
# answer: {"code":"…"}, valid for 24 hours
```

The destination owner opens `https://vercel.com/claim-deployment?code=<code>`, logs in, chooses the team that receives it (a Hobby
account counts as a team in Vercel's model) and confirms. **The code works like a password**: Vercel says anyone who has the link can claim the project. Send it once, privately,
to the person who will own the project, and delete the token afterwards. If the page offers only "create a team" for the
destination, stop and check the billing consequences first.

If the destination is a Hobby account: one user only; Vercel's author check for **private** repositories would let only that
owner's commits deploy (it does not apply while this repository is public); 100 deployments a day; runtime logs kept for an hour.

**Route 3, rebuild (last resort).** New project in the destination from the same repository (Next.js, Node 26.x, expose system
variables on); type the four variables in again (the public values from Supabase and GA4; `GA4_PROPERTY_ID` from GA4); add the
domains (Vercel asks for a `_vercel` TXT record while a domain is still in use by another account; the docs do not say which
project serves while both claim it, so treat the moment of attaching as the cutover and remove the domain from the old project
straight after); switch Web Analytics on; delete the old project. Costs: deployment history, Web Analytics history, and the new
project may not get `infeara-live.vercel.app` until the old project is gone.

## What in the repository depends on the account

Almost nothing. Searched on 19 December:

- No team slug, team ID or project ID appears in the code, the tests, the workflow or the notes (apart from this note). The one
  GitHub Actions workflow (`service-pages-validation.yml`) uses no Vercel token.
- The one coupling is the project's **name**: `next.config.ts` redirects the exact host `infeara-live.vercel.app` to `www`, and
  `tests/legacy-redirects.test.mjs` pins that host. Keep the name and nothing changes. If the destination forces another name,
  change the host in both files in one pull request.
- `vercel.json` (`regions: ["bom1"]`) travels with the code.
- `lib/site.ts` reads `VERCEL_ENV`: production is indexable and sends IndexNow messages, a preview is `noindex`. That needs
  "expose system environment variables" switched on in the destination (it is on today); the check "a preview is noindex" below
  proves it.
- The apex-to-`www` redirect exists twice, as a Vercel domain setting and as a host rule in `next.config.ts`, so it survives a
  domain that arrives without its redirect setting.
- Supabase needs nothing: the site reaches the database with the URL and the public key in two variables, and the auth site URL
  and redirect addresses (set on 28 November, not re-read today) name `www.infeara.com`, which does not change.

## Decisions needed before a date is set

1. **Destination**: a Pro team or a personal Hobby account? Is it another login of yours, or someone else's?
2. **Name**: keep `infeara-live` (recommended). If the destination already has a project with that name, rename or remove that one
   first; Vercel otherwise forces a new name.
3. **GitHub**: does the repository stay at `VigneshSRM/infeara_live`, and which GitHub login will the destination Vercel account
   sign in with? A Git login can be linked to one Vercel account at a time: linking it to a second account removes it from the
   first. (Moving the repository itself is a bigger change and not part of this plan.)
4. **When**: a weekday morning (IST) when you can watch Hostinger and both dashboards. Traffic is small, so the hour matters
   little. Keep it apart from other content or database changes, for example the 14 December migration if it is still waiting.
5. **Hostinger**: you have the hPanel login for the checks that need it.

## Runbook

**Phase 0: decide and prepare (nothing changes on the live site).** *Owner*
1. Answer the decisions above. The destination account exists and you can log in to it. For Route 1: invite the source login;
   for a Pro team: payment method added.
2. Route 2 only: create the source token (it is only used in Phase 2).

**Phase 1: the day before (still no change to the live site).** *Owner and agent*
1. Screenshots of the source project: Settings → Domains, Environment Variables (names only), General (Node version, framework),
   Git, Deployment Protection, and the Analytics tab.
2. Write down the GA4 property number (GA4 → Admin → Property settings → Property ID). `GA4_PROPERTY_ID` is Sensitive and cannot
   be read back from Vercel.
3. Hostinger, hPanel → Domains → `infeara.com` → DNS / Nameservers → DNS records: export or screenshot the zone. **Change
   nothing.** (Lowering the TTL of the `www` and apex records to 300 seconds is optional; it only makes a fallback faster.)
4. Baseline: run the checks below and keep the output (the agent can run them from outside; the bash snippet is for you).
5. Agree the freeze: from the start of Phase 2 until "complete", nobody merges, deploys or edits project settings, and no Arena
   session opens or merges a pull request.
6. Optional rehearsal, recommended for Route 2: in the destination, create a throw-away project from the repository
   (`infeara-rehearsal`), set `SITE_INDEXABLE=false` **before** its first build (it closes the site: `noindex`, empty sitemap,
   `Disallow: /`), and confirm that the build passes and a push deploys. Delete it afterwards. It proves the destination can read
   the repository and build with Node 26.x; it does not prove the variables, because it runs on the built-in content.

**Phase 2: the transfer (about 15 minutes).** *Owner*
1. Production is green and no build is running (the agent checks the deployment list).
2. Route 1 or Route 2 as above. Keep the name `infeara-live`.
3. Wait for the completion email. Touch nothing until it comes.

**Phase 3: the first 15 minutes after.** *Owner and agent*
1. Destination project → Domains: three domains, valid configuration. Environment Variables: four, Production; `GA4_PROPERTY_ID`
   shown as Sensitive. General: Node 26.x, Next.js. Git: connected to `VigneshSRM/infeara_live`, production branch `main`.
   Deployment Protection unchanged. Analytics: on.
2. Checks 1 to 7 below.
3. Any failure: "If something goes wrong". Do not start Phase 4 before checks 1 to 7 pass.

**Phase 4: prove that the destination can build and deploy.** *Owner and agent*
1. If Git shows as disconnected: Settings → Git → Disconnect → Connect `VigneshSRM/infeara_live` (Risk 1).
2. Deployments → latest production → Redeploy **without** the build cache. This is the first build that uses the destination's own
   copy of the variables.
3. Checks 4 and 8 (the canaries) after that build.
4. The next pull request, for example the update that records the outcome in this note, must show a preview deployment and both
   Vercel checks (check 9). Merging it must produce a production deployment in the destination.

**Phase 5: within 48 hours.** *Owner and agent*
1. Add `SUPABASE_SERVICE_ROLE_KEY` (Sensitive, Production) in the **destination** and redeploy. It has been waiting since 28
   November (README, "Hosting region"; it is needed to invite users from the CMS); adding it once, after the move, avoids doing it twice.
2. Reconnect Vercel in Arena with the destination account (Risk 7). Supabase stays connected.
3. Source account: the project is gone from the dashboard; delete the token used in Route 2.
4. Search Console, for a week: Crawl stats and the Page indexing report show no new 5xx or redirect errors.
5. Fill in "Outcome" below and add the entry to `notes/build-log.md`.

## Checks, before and after

Run before (baseline) and after. Today's results, from outside, on 19 December 2026:

| # | Check | Expected, as of today |
| --- | --- | --- |
| 1 | `https://infeara.com/` | 308 to `https://www.infeara.com/`, then 200 |
| 2 | `http://www.infeara.com/` | 308 to `https://www.infeara.com/`, then 200 |
| 3 | `https://infeara-live.vercel.app/` | 308 to `https://www.infeara.com/`, then 200 (only while the project keeps its name) |
| 4 | `https://www.infeara.com/` headers | 200; `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`; `X-Content-Type-Options: nosniff`; `X-Frame-Options: SAMEORIGIN`; `Referrer-Policy: strict-origin-when-cross-origin`; the second part of `X-Vercel-Id` is `bom1` (functions in Mumbai) |
| 5 | `/robots.txt` | `User-Agent: *`, `Allow: /`, `Sitemap: https://www.infeara.com/sitemap.xml` |
| 6 | `/sitemap.xml` | 68 addresses, 10 with `lastmod` (5 guides, 4 blog posts, 1 white paper); unchanged since 14 December |
| 7 | `/d85c0aea66494d8e9684c361aa21d01f.txt` | the body is the file's own name (the IndexNow key) |
| 8 | Pages that exist only in the database (canaries) | `/white-papers/it-outsourcing-strategic-guide-2027` 200 (19 December), `/insights/ai-driven-agentic-attacks-business-payment-security` 200 (14 December). After a **fresh build**, a 404 here means the Supabase variables did not arrive |
| 9 | A pull request's preview | has the Vercel checks; `view-source` shows `<meta name="robots" content="noindex…">` (proves `VERCEL_ENV`); production stays `index, follow` |
| 10 | Staff sign-in and one test enquiry (optional) | `/admin/login` signs in; one enquiry from `/contact` (analytics consent given) lands in Leads and is deleted again |
| 11 | Email (only if any DNS record was edited) | a test message to and from `info@infeara.com` |

For a terminal (bash; the agent can run the same checks from outside):

```
for u in https://infeara.com/ http://www.infeara.com/ https://infeara-live.vercel.app/; do
  echo "$u -> first hop: $(curl -sI "$u" | head -1 | tr -d '\r') | final: $(curl -sIL -o /dev/null -w '%{http_code} %{url_effective}' "$u")"
done
curl -s https://www.infeara.com/robots.txt
echo "sitemap addresses: $(curl -s https://www.infeara.com/sitemap.xml | grep -o '<loc>' | wc -l)"      # 68
curl -s https://www.infeara.com/d85c0aea66494d8e9684c361aa21d01f.txt; echo
for p in /white-papers/it-outsourcing-strategic-guide-2027 /insights/ai-driven-agentic-attacks-business-payment-security; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "https://www.infeara.com$p"
done
curl -sI https://www.infeara.com/ | grep -i -E '^(x-vercel-id|strict-transport|x-frame|x-content|referrer)'
```

## If something goes wrong

| Symptom | First move |
| --- | --- |
| `www` or the apex stops answering, or a certificate error | Hostinger: set `www` to `CNAME cname.vercel-dns.com.` and, if the apex fails, `A 76.76.21.21`. Vercel's own API lists both as second-choice values for this domain. Wait one TTL. The dashboard may then suggest "DNS change"; that is informational |
| A domain is missing from the destination project | Destination project → Settings → Domains → add it. If Vercel asks for a `_vercel` TXT record, add it at Hostinger (and keep every other record) |
| A variable is missing | Add the four in Production (`GA4_PROPERTY_ID` from GA4), then Redeploy without the build cache |
| A push does not deploy | Settings → Git: Disconnect, Connect. Check the GitHub login connection (Account Settings → Authentication). Stop-gap: Deployments → Create Deployment from `main` |
| The destination build fails | Promote the previous production deployment (it moved with the project), then read the build log |
| Everything is wrong | Transfer back: Route 1 from the destination (you are its owner or member); Route 2 needs the destination owner to make a code. About 10 minutes, and DNS is not involved. Not instant, and not possible by one person if the destination belongs to someone else |

## Risks and open points

1. **Git link after the move (medium, repairable).** The Git link is on Vercel's list of what moves, but its page does not say whose
   GitHub login serves it afterwards. A Git login can sit on one Vercel account at a time: if the destination account will sign in
   with GitHub `VigneshSRM`, that connection leaves the source account. The repository is public, and Vercel's commit-author check
   covers private repositories only, so it does not depend on the destination's plan. Check: Settings → Git, then a push or a pull
   request. Repair: Disconnect and Connect.
2. **The Sensitive variable (low, repairable).** `GA4_PROPERTY_ID` may not arrive; the public site does not need it, the staff
   area's GA4 reports do. Keep the number (Phase 1, step 2).
3. **A silent fallback if the variables are missing (medium impact, easy to see).** Without the two Supabase variables the site
   still builds and serves the built-in content: the database-only pages (the CERT-In guide and the white paper among them) would
   404 on the next build and staff sign-in would be disabled. A transferred deployment keeps what it was built with, so the move
   itself does not show this; only a fresh build does (Phase 4, step 2, check 8).
4. **A cross-account move cannot be undone by one person (medium).** After a claim, the project belongs to the destination owner.
   Choose the destination owner with that in mind and keep the claim code private.
5. **Project name (low).** A different name means a different `*.vercel.app` address that the host rule does not redirect, so a
   second copy of the site would be reachable there until the rule is updated (`next.config.ts` and
   `tests/legacy-redirects.test.mjs`, one pull request).
6. **DNS (low, checked).** The `www` record points at a target that is specific to this project (Vercel: "Each project has a
   unique CNAME record"). A made-up name in the same Vercel zone (`3f9a1c07be52d4e8.vercel-dns-017.com`) also resolves (to
   `64.29.17.65` and `216.198.79.65`, 19 December), so the zone answers for any such name and the existing record cannot go dead
   because a project moved; requests are routed by host name. What this does **not** show is how the edge treats a host name the
   destination has not yet claimed, hence checks 1 to 4. The apex `A` value (`216.198.79.1`) is on Vercel's own recommended list for the domain, next to `64.29.17.1` and `76.76.21.21`; the docs call only the CNAME project-specific.
   The nameservers stay at Hostinger: it also serves the company's email (`MX`), the SPF record and the Search Console
   verification; moving them would need all of those copied.
7. **Arena loses sight of the project (certain).** The Vercel connection in Arena is the source login; after the move it sees an
   empty team. Reconnect with the destination account to let the agent read deployments, domains and variable names again.
   Pull requests and previews keep working through the GitHub app.
8. **OIDC (none today).** The project issues OIDC tokens whose claims name the team slug (`owner:groot-ef07:…`). Nothing in the
   site or its services trusts them (Supabase and GA4 use keys). If that ever changes, use the new slug.
9. **Not checked, and why.** Branch protection, Actions secrets and repository webhooks on GitHub (the integration is not allowed
   to read them: HTTP 403): please look in GitHub → Settings for a rule that requires a check from "Vercel" or a webhook that
   points at Vercel. The TTL values at Hostinger (not visible from outside). Anything about the destination account.

## Not part of this plan

Moving the GitHub repository; moving Supabase (it stays in Mumbai, independent of Vercel); moving DNS or the registrar; changing the
domain; any content change.

## Outcome

Not done yet. To be filled in after the move: date, route used, what the confirmation screen listed, results of checks 1 to 9,
anything repaired.
