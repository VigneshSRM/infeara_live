// Unit tests for IndexNow: the message that tells Bing (and the engines that share it) a page was added,
// changed or removed.
//
//   npm run test:unit
//
// Hosting the key file proves the site is ours, but nothing is announced until something sends the message.
// Before this existed the key file was all there was, so no page was ever submitted. Each test is named for
// the fault it keeps from coming back.
//
// No build, no network. lib/seo/indexnow.ts has no imports, so it is compiled in memory with the project's own
// TypeScript and loaded from a data: URL (the same approach as tests/indexing.test.mjs). The part that needs
// Next.js is checked as source, the way the other wiring tests are. No test sends a real request: the sender
// is given a stand-in for fetch.

import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
/** Source without comments, so a sentence that explains the code is not mistaken for the code. */
const stripComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const code = (path) => stripComments(read(path));

const { outputText } = ts.transpileModule(read("lib/seo/indexnow.ts"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const {
  INDEXNOW_ENDPOINT,
  INDEXNOW_KEY,
  INDEXNOW_KEY_PATTERN,
  INDEXNOW_MAX_URLS,
  describeIndexNowStatus,
  indexNowBody,
  indexNowUrls,
  isPublicChange,
  replyExcerpt,
  planAnnouncement,
  submitToIndexNow,
} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

const SITE = "https://www.infeara.com";

function sourceFiles(dir) {
  const files = [];
  for (const name of readdirSync(join(root, dir))) {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) files.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name)) files.push(path);
  }
  return files;
}

/** A stand-in for fetch that records the request and answers with the status it is given. */
function fakeFetch(status) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    return { status };
  };
  return { fetch, calls };
}

/* ── The key ───────────────────────────────────────────────────────────────── */

test("the key file the site serves is exactly the key the code sends: a mismatch is the 403 answer", () => {
  assert.match(INDEXNOW_KEY, INDEXNOW_KEY_PATTERN, "the protocol allows 8 to 128 letters, digits and dashes");
  // Exactly the key: a trailing newline or a space is still read by most engines, but the protocol says the file
  // holds the key, so it is kept to that.
  assert.equal(read(`public/${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
});

test("no second key file sits in public/ with a different key in it", () => {
  const keyFiles = readdirSync(join(root, "public")).filter((name) => /^[A-Za-z0-9-]{8,128}\.txt$/.test(name));
  assert.deepEqual(keyFiles, [`${INDEXNOW_KEY}.txt`]);
});

test("nothing closes the key file to a search engine", () => {
  // robots.txt is generated and has no Disallow while the site is open (tests/indexing.test.mjs pins that). The one
  // other way to shut a URL is a noindex header, and it is given to /admin and /api only.
  const config = read("next.config.ts");
  const noindexRules = [...config.matchAll(/source:\s*"([^"]+)",\s*headers:\s*NOINDEX/g)].map((m) => m[1]);
  assert.ok(noindexRules.length >= 2, "the staff area and the API keep their noindex header");
  for (const source of noindexRules) {
    assert.match(source, /^\/(admin|api)\//, `${source} must not be able to match /${INDEXNOW_KEY}.txt`);
  }
});

/* ── Which addresses are announced ─────────────────────────────────────────── */

test("a path becomes an absolute address on the site's own host, once, in order", () => {
  assert.deepEqual(indexNowUrls(SITE, ["/", "/insights", "/insights/a-post", "/insights"]), [
    `${SITE}/`,
    `${SITE}/insights`,
    `${SITE}/insights/a-post`,
  ]);
});

test("what is not a page, and what is private, is never announced", () => {
  const paths = [
    "/sitemap.xml",
    "/robots.txt",
    `/${INDEXNOW_KEY}.txt`,
    "/admin",
    "/admin/insights",
    "/api/contact",
    "//elsewhere.example/x",
    "https://elsewhere.example/x",
    "insights",
    "",
    "/services",
  ];
  assert.deepEqual(indexNowUrls(SITE, paths), [`${SITE}/services`]);
});

test("a query or fragment is not part of the address that is announced", () => {
  assert.deepEqual(indexNowUrls(SITE, ["/services?utm_source=x", "/services#top"]), [`${SITE}/services`]);
});

/* ── The request ───────────────────────────────────────────────────────────── */

test("the message carries the host, the key, where the key file is, and the list", () => {
  const urls = [`${SITE}/`, `${SITE}/white-papers`];
  assert.deepEqual(indexNowBody(SITE, urls), {
    host: "www.infeara.com",
    key: INDEXNOW_KEY,
    keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
  });
});

test("a request never carries more than the protocol allows", () => {
  const many = Array.from({ length: INDEXNOW_MAX_URLS + 5 }, (_, i) => `${SITE}/p${i}`);
  assert.equal(indexNowBody(SITE, many).urlList.length, INDEXNOW_MAX_URLS);
});

test("the message is a JSON POST to the shared IndexNow address", async () => {
  const { fetch, calls } = fakeFetch(200);
  const urls = [`${SITE}/white-papers/it-outsourcing-strategic-guide-2027`];
  const result = await submitToIndexNow(SITE, urls, { fetch });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, INDEXNOW_ENDPOINT);
  assert.equal(INDEXNOW_ENDPOINT, "https://api.indexnow.org/indexnow");
  assert.equal(calls[0].init.method, "POST");
  assert.match(calls[0].init.headers["Content-Type"], /^application\/json; charset=utf-8$/i);
  assert.deepEqual(JSON.parse(calls[0].init.body), indexNowBody(SITE, urls));
  assert.ok(calls[0].init.signal, "a slow search engine must not hold the work open for ever");
  assert.deepEqual(result, { sent: true, ok: true, status: 200, count: 1, message: "Accepted." });
});

test("200 and 202 are both 'received'; every refusal says what to look at", async () => {
  const urls = [`${SITE}/`];
  for (const status of [200, 202]) {
    const result = await submitToIndexNow(SITE, urls, { fetch: fakeFetch(status).fetch });
    assert.equal(result.ok, true, String(status));
  }
  const refused = {
    400: /format/i,
    403: /key file/i,
    422: /host|format/i,
    429: /too many/i,
    503: /unexpected.*503/i,
  };
  for (const [status, words] of Object.entries(refused)) {
    const result = await submitToIndexNow(SITE, urls, { fetch: fakeFetch(Number(status)).fetch });
    assert.equal(result.ok, false, status);
    assert.equal(result.status, Number(status));
    assert.match(result.message, words, status);
    assert.equal(result.message, describeIndexNowStatus(Number(status)));
  }
});

test("a refusal keeps a short, clean excerpt of the engine's own reason for the log", async () => {
  const answer = (status, body) => async () => ({ status, text: async () => body });
  const urls = [`${SITE}/`];

  const refused = await submitToIndexNow(SITE, urls, { fetch: answer(403, '{"code":"SiteVerificationNotCompleted"}\n') });
  assert.equal(refused.ok, false);
  assert.equal(refused.status, 403);
  assert.equal(refused.message, `${describeIndexNowStatus(403)} Reply: {"code":"SiteVerificationNotCompleted"}`);

  // A reply that cannot be read leaves the plain sentence, and the save is still not failed.
  const unreadable = await submitToIndexNow(SITE, urls, {
    fetch: async () => ({
      status: 422,
      text: async () => {
        throw new TypeError("terminated");
      },
    }),
  });
  assert.equal(unreadable.message, describeIndexNowStatus(422));

  // A received message has nothing to explain, so its body is never read.
  let read = false;
  const received = await submitToIndexNow(SITE, urls, {
    fetch: async () => ({
      status: 202,
      text: async () => {
        read = true;
        return "ignored";
      },
    }),
  });
  assert.equal(read, false);
  assert.equal(received.message, describeIndexNowStatus(202));
});

test("the reply excerpt is one clean line, short, and never a page of markup", () => {
  assert.equal(replyExcerpt(""), "");
  assert.equal(replyExcerpt("  \n\t "), "");
  assert.equal(replyExcerpt("<html><body>Bad gateway</body></html>"), "");
  assert.equal(replyExcerpt("SiteVerification\r\nNotCompleted"), "SiteVerification NotCompleted");
  // Control characters would let a reply start a fake log line.
  assert.equal(replyExcerpt("a\u0000b\u001b[31mc"), "a b [31mc");
  const long = replyExcerpt("x".repeat(500));
  assert.equal(long.length, 201);
  assert.ok(long.endsWith("…"));
  assert.equal(replyExcerpt("y".repeat(200)), "y".repeat(200));
});

test("a search engine that cannot be reached is reported, never thrown: the save must not fail", async () => {
  const down = async () => {
    throw new TypeError("fetch failed");
  };
  const result = await submitToIndexNow(SITE, [`${SITE}/`], { fetch: down });
  assert.equal(result.sent, true);
  assert.equal(result.ok, false);
  assert.equal(result.status, null);
  assert.match(result.message, /could not reach/i);
});

test("nothing to announce means no request at all", async () => {
  const { fetch, calls } = fakeFetch(200);
  const result = await submitToIndexNow(SITE, [], { fetch });
  assert.equal(calls.length, 0);
  assert.equal(result.sent, false);
});

/* ── Which saves are announced, and where ──────────────────────────────────── */

test("a brand-new draft, archived or future-dated row has no public page, so it is not announced", () => {
  const now = new Date("2026-12-04T10:00:00Z");
  assert.equal(isPublicChange({ isNew: true, status: "draft" }, now), false);
  assert.equal(isPublicChange({ isNew: true, status: "archived" }, now), false);
  assert.equal(isPublicChange({ isNew: true, status: "published", publishedAt: "2026-12-10T00:00:00.000Z" }, now), false);
});

test("a new published row, and any edit, is announced: turning a live page into a draft removes it", () => {
  const now = new Date("2026-12-04T10:00:00Z");
  assert.equal(isPublicChange({ isNew: true, status: "published" }, now), true);
  assert.equal(isPublicChange({ isNew: true, status: "published", publishedAt: "2026-12-03T19:26:00.000Z" }, now), true);
  // A row type with no draft state at all (a sub-service, an FAQ group) is simply live.
  assert.equal(isPublicChange({ isNew: true }, now), true);
  assert.equal(isPublicChange({ isNew: false, status: "draft" }, now), true);
  assert.equal(isPublicChange({}, now), true, "a delete passes no change");
  assert.equal(isPublicChange(), true);
});

test("only the live site announces anything", () => {
  const base = { siteUrl: SITE, paths: ["/", "/insights"], change: { isNew: false } };
  assert.deepEqual(planAnnouncement({ ...base, live: true }), { urls: [`${SITE}/`, `${SITE}/insights`] });
  // A closed site, a preview deployment and a developer's machine are all "not live" (see the next test).
  assert.deepEqual(planAnnouncement({ ...base, live: false }), { skip: "not-live" });
});

test("live means open to search engines and the production deployment, decided in lib/site.ts alone", () => {
  const site = read("lib/site.ts");
  assert.ok(
    site.includes('export const SITE_IS_LIVE = SITE_INDEXABLE && process.env.VERCEL_ENV === "production";'),
    "SITE_IS_LIVE must be the open site, and only on production",
  );
  // tests/indexing.test.mjs holds the environment variables to lib/site.ts, so two parts of the site cannot disagree about
  // being open. The notifier asks lib/site.ts and does not read them itself.
  assert.doesNotMatch(read("lib/seo/indexnow-notify.ts"), /process\.env/);
  assert.doesNotMatch(read("lib/seo/indexnow.ts"), /process\.env/);
});

test("the plan leaves out a draft that is not public yet and a save that touched no page", () => {
  const live = { live: true, siteUrl: SITE };
  assert.deepEqual(
    planAnnouncement({ ...live, paths: ["/insights"], change: { isNew: true, status: "draft" } }),
    { skip: "not-public" },
  );
  assert.deepEqual(planAnnouncement({ ...live, paths: ["/sitemap.xml"], change: { isNew: false } }), { skip: "no-pages" });
});

/* ── The wiring ────────────────────────────────────────────────────────────── */

test("every admin write announces through one place, after it has purged the pages", () => {
  for (const path of ["lib/admin/content-actions.ts", "lib/admin/resource-actions.ts", "lib/admin/career-actions.ts"]) {
    const source = code(path);
    assert.match(source, /import \{ announceChange \} from "@\/lib\/seo\/indexnow-notify";/, path);

    const refresh = /function refresh\(paths: string\[\], change\?: ContentChange\) \{[\s\S]*?\n\}\n/.exec(source);
    assert.ok(refresh, `${path} has no refresh(paths, change)`);
    assert.ok(
      refresh[0].indexOf("revalidatePath(") >= 0 && refresh[0].indexOf("revalidatePath(") < refresh[0].indexOf("announceChange(paths, change)"),
      `${path}: announce only once the pages have been purged`,
    );

    // No write purges a page behind refresh()'s back, because that write would never be announced.
    assert.ok(!source.replace(refresh[0], "").includes("revalidatePath("), `${path} calls revalidatePath outside refresh()`);
  }
});

test("a save passes what it did to the row, so a new draft stays quiet", () => {
  for (const path of ["lib/admin/content-actions.ts", "lib/admin/resource-actions.ts", "lib/admin/career-actions.ts"]) {
    assert.match(
      code(path),
      /refresh\(paths, \{ isNew: id === null, status: payload\.status, publishedAt: payload\.published_at \}\);/,
      path,
    );
  }
});

test("the announcement waits for the answer to be sent, and a failure to schedule it never fails the save", () => {
  const source = code("lib/seo/indexnow-notify.ts");
  assert.match(source, /^import "server-only";/m);
  assert.match(source, /import \{ after \} from "next\/server";/);
  assert.match(source, /import \{ SITE_IS_LIVE, SITE_URL \} from "@\/lib\/site";/);
  assert.match(source, /live: SITE_IS_LIVE,/);
  assert.match(source, /siteUrl: SITE_URL,/);
  assert.match(source, /try \{\s*after\(async \(\) => \{[\s\S]*?submitToIndexNow\(SITE_URL, plan\.urls\)[\s\S]*?\}\);\s*\} catch/);

  // The catch logs and carries on: rethrowing would turn a failed announcement into a failed save.
  const handler = source.slice(source.indexOf("} catch (error) {"));
  assert.ok(handler.includes("console.error("), "the failure is logged");
  assert.doesNotMatch(handler, /\bthrow\b/, "the failure is not rethrown");
});

test("a use-server file exports async functions only, so the helper lives where it can export what it likes", () => {
  for (const path of ["lib/admin/content-actions.ts", "lib/admin/resource-actions.ts", "lib/admin/career-actions.ts"]) {
    assert.doesNotMatch(read(path), /^export (const|let|var|class|function)\b/m, path);
  }
});

test("only lib/seo/indexnow.ts knows where IndexNow lives", () => {
  const strays = sourceFiles("app")
    .concat(sourceFiles("lib"), sourceFiles("components"))
    .filter((path) => path !== join("lib", "seo", "indexnow.ts"))
    .filter((path) => /indexnow\.org|bing\.com\/indexnow/i.test(read(path)));
  assert.deepEqual(strays, []);
});
