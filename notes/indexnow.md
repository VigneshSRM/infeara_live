# IndexNow and Bing: what the site sends, and what Bing's messages mean

Written 4 December 2026, after the owner pasted the Bing Webmaster Guidelines and reported that trying to index the
IndexNow key file in Bing Webmaster Tools showed **"Blocked URL cannot appear on Bing"**.

## What was found

1. **The site never told anyone about a page.** The only IndexNow part in the repository was the key file,
   `public/d85c0aea66494d8e9684c361aa21d01f.txt` (added 4 December in PR #36). The key file proves the site is ours;
   IndexNow only does anything once the site sends a message naming the pages that were added, changed or removed.
   Nothing did. (Bing's own set-up page, `bing.com/indexnow/getstarted`, lists four steps: generate a key, host the key file,
   **submit URLs**, verify in Bing Webmaster Tools. Only the first two had been done.)
2. **The message in Bing Webmaster Tools is not an IndexNow error.** It is the "Bing Index" result of *URL Inspection* for
   the address that was inspected, and that address was the key file. The text Bing gives with it (quoted from user reports of
   the same screen) is "The inspected URL is known to Bing but has some issues which are preventing us from serving it to our
   users. We recommend you to follow Bing Webmaster Guidelines." It says nothing more specific. A key file is a 32-character text file with no title and no page
   around it; it is there to be *read* by IndexNow, not to be listed in search, and IndexNow works whether or not Bing
   lists it. Do not inspect or "request indexing" for it.
3. **The same status also appears for ordinary pages**, on sites with no technical fault, and the pattern in the reports is
   the same: the *Bing Index* tab says "Blocked" while the *Live URL* tab says "URL can be indexed by Bing". Microsoft Q&A
   threads: "All URLs "Blocked – Cannot Appear on Bing" after accidental 1-day Bingbot block – but Live Inspection shows
   HTTP 200 and indexable" (May 2026; the answer there: there is no setting on the site that overrides it, and Bing Support
   is the route) and "Hacked site rebuilt Aug 2026 – still "Blocked – URL cannot appear on Bing", support tickets
   unanswered" (November 2026). Support's replies are reported as slow and sometimes generic. One user in a Moz forum thread
   reports that Bing Support told them Bing's own bots had been blocked from their site by an error on Bing's side, and
   lifted it. These are users' reports, not Bing statements. So the test that matters is below, under "If a real page says
   Blocked".

## What the site does now

After an admin **save or delete** of a service, industry, sub-service, guide, blog post, case study, white paper, legal
page, FAQ group or job role, the site sends one IndexNow message (a POST to `https://api.indexnow.org/indexnow`, shared with
the other search engines that take part) naming the pages that save just purged: the page itself, its list page and the
home page where it appears. It is sent **after** the editor's save has been answered (`after()` from `next/server`), so
the editor never waits, and a failure is a line in the log and never an error on the save.

| Rule | Why |
| :--- | :--- |
| Only the live site speaks: `SITE_IS_LIVE` in `lib/site.ts` is "open to search engines **and** the production deployment" | A closed site has asked not to be indexed; a preview or a developer's machine would announce real addresses for pages that are not live |
| A **new** row saved as a draft, archived or dated for a later day is not announced | It has no public page; a crawler would find a 404 |
| Every **edit** and every **delete** is announced, a draft turned back from published included | Removal is something Bing asks to be told about |
| `/sitemap.xml`, other files, `/admin` and `/api` are never sent | They are not pages |
| One request carries at most 10,000 addresses; in practice 2 to 4 | Bing asks for real changes only; too many messages is a 429 |

The code: `lib/seo/indexnow.ts` (the key, the request, the answers; no imports, so the tests load it as it is),
`lib/seo/indexnow-notify.ts` (the part that needs Next.js) and the `refresh()` helper in `lib/admin/content-actions.ts`,
`resource-actions.ts` and `career-actions.ts`, which every write already went through. `tests/indexnow.test.mjs` holds it
(24 tests; the key file and the key in the code must match, which is the 403 answer if they ever do not).

**Not covered:** a new post dated for a later day is not announced when it is saved, and nothing wakes the site on the day it
goes live, so that day is covered by the sitemap (rebuilt every five minutes), not by IndexNow.

## How to see that it works

1. In the admin, open any published item (the white paper, say) and press **Save** without changing anything. That is a real
   edit, so it sends one message for that page, its list page and the home page.
2. **Vercel → the project → Logs**, search for `[indexnow]`. One line per message:
   `[indexnow] 202, 3 page(s): Received. …` The first messages may be answered **202** while the engine checks the key file;
   later ones **200**. Both mean received. A refusal also carries the first 200 characters of the engine's own reply, after
   the word `Reply:`, when it sent one.
3. **Bing Webmaster Tools → IndexNow** shows the addresses it received. Allow some hours.

| Answer | Meaning | What to do |
| :--- | :--- | :--- |
| 200, 202 | Received | Nothing |
| 400 | The request was malformed | A bug: tell the developer |
| 403 | The key file could not be read, or the key in it differs from the key sent | Open `https://www.infeara.com/d85c0aea66494d8e9684c361aa21d01f.txt`: it must show exactly that key and nothing else. If it does, and the `Reply:` says `SiteVerificationNotCompleted`, see "If a real page says Blocked in Bing" below: a Microsoft Q&A thread (September 2026) reports exactly this refusal, with correct key files, on sites that Bing showed as blocked |
| 422 | An address is not on `www.infeara.com`, or the key's format is wrong | A bug: tell the developer |
| 429 | Too many messages | Stop saving the same page repeatedly; wait |
| no answer | The search engine could not be reached | It is retried by the next save |

IndexNow says a message **does not guarantee** a page will be crawled or indexed (Bing's FAQ), and that only pages that
changed since you started using it should be sent: there is deliberately no "send the whole site" button.

To send one address by hand: `curl -X POST https://api.indexnow.org/indexnow -H "Content-Type: application/json; charset=utf-8" -d '{"host":"www.infeara.com","key":"d85c0aea66494d8e9684c361aa21d01f","keyLocation":"https://www.infeara.com/d85c0aea66494d8e9684c361aa21d01f.txt","urlList":["https://www.infeara.com/white-papers/it-outsourcing-strategic-guide-2027"]}'`
(HTTP 200 or 202 is success).

## If a real page says "Blocked" in Bing

Inspect `https://www.infeara.com/` (the home page) in **URL Inspection**, not the key file. Look at both tabs.

- **Live URL says "URL can be indexed by Bing" and the Bing Index tab says "Blocked":** nothing in the site is stopping Bing
  and nothing in the site can clear it. This is Bing's own decision about the address. Check that the **Block URLs** tool in
  Webmaster Tools is empty and that no message or security notice is waiting, then in Webmaster Tools choose **Raise support
  request** (Bing's support form is at `https://www.bing.com/webmaster/support`), name the site, and keep one case open. Say that
  you want it looked at by a person. Facts it is true to give, from this repository and the 4 December audit:
  - `robots.txt` allows everything and names the sitemap; pages carry no `noindex`; the sitemap lists canonical `www` addresses only;
  - the HTML is the same for Bingbot's user agent as for a browser (no cloaking); removed pages answer 404 and retired routes 410;
  - the address `infeara.com` moved from a different host to Vercel on 21 November 2026 (DNS change, `notes/search-console-404.md`),
    and 66 earlier addresses redirect once with a 301 (`lib/redirects.ts`);
  - IndexNow is live with the key above.
- **Live URL itself says the page is blocked** (robots.txt, noindex, 4xx): that one is ours; send the exact text.
- **IndexNow itself is refused** with a 403 whose `Reply:` says `SiteVerificationNotCompleted`, while the key file at the address
  above shows exactly the key: that is the refusal one Microsoft Q&A thread (September 2026) reports for sites Bing had flagged
  while their key files were correct. Include the log line in the support request. Do not change the key to "fix" it: the key
  file, the key in `lib/seo/indexnow.ts` and the test that ties them are already consistent.

A 308 redirect (the `infeara.com` to `www.infeara.com` hop, which Vercel's domain setting makes) is not a problem: Bing's
Fabrice Canel confirmed in September 2024 that Bing treats 308 the same as 301.

## The guideline audit, 4 December 2026

Run on a production build with the sitemap's 66 addresses, plus live reads of `robots.txt`, the sitemap, the key file and two industry pages.

| Guideline | Result |
| :--- | :--- |
| Sitemap lists canonical, live addresses only | Pass: every address answers 200, is on `www`, has one canonical equal to itself (the home page's is written without the final `/`, which is the same address) |
| Titles and descriptions unique and adequate | Pass: no duplicates; titles at most 70 and descriptions between 50 and 170 characters on every page |
| One H1, logical headings, alt text, `lang` | Pass on all 66 |
| Crawlable `<a href>` links; no broken or redirected internal links; every sitemap page linked from another | Pass: 0 broken, 0 redirecting, 0 orphans |
| Structured data matches visible text | Pass: JSON-LD parses on every page; every FAQ question and answer and every article headline is visible on the page; no rating, review, telephone, street address or opening hours is claimed |
| 404 for removed pages, 410 for retired routes, 301 for moved ones | Pass |
| No cloaking | Pass: identical HTML for Bingbot's user agent and a browser's |
| Not blocking Bingbot; noindex only on private areas | Pass: the only `X-Robots-Tag` is on `/admin` and `/api` |
| One address per page (duplicates consolidated with a 301) | Was not a pass: `infeara-live.vercel.app`, the project's default Vercel address, served the whole site as a second public copy (same pages and `robots.txt`; its canonical tags already named www). **Fixed:** it now answers every path with a 308 to `https://www.infeara.com/…`, path and query kept (`next.config.ts`, exact host only, so preview deployments keep their own addresses). Vercel's other automatic aliases for the project sit behind Vercel's login (checked 4 December), so a crawler cannot read them |
| Links out | One page links out: the Chennai managed-IT list post links nine other companies' sites, followed, as editorial links |
| **Duplicate and thin content** | **Not a pass: see below** |

**Open: the eight industry pages are built from one template.** About half of each page is the same text word for word
("What we look at first", "Capabilities that carry the work", "One sector constraint, one design decision", "Where this usually
starts", "Start with the estate, not the sector"). Measured as the share of six-word runs one page has in common with another,
the industry pages overlap each other by 54 to 72 percent. What differs per industry is the headline, three pressure points,
three capabilities, one caption and the service cards. The three case studies run 196 to 217 words each and the shortest guides
334 and 350. Bing's guidelines list duplicate pages and one-topic-per-address among the things that stop pages being served, and the
guidelines ask for original content. A cure needs real, accurate sector content written for each industry. That is
live wording, so it is not changed without the owner's go-ahead.
