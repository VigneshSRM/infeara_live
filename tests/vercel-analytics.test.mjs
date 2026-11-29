// Unit tests for Vercel Web Analytics: it is loaded only after the visitor allows analytics (the choice that
// also gates Google Analytics), it never reports the CMS, and the address it reports carries no more than the
// page and its campaign tags.
//
//   npm run test:unit
//
// No build, no server. The rule that decides what may be sent (lib/analytics/vercel-events.ts) has no imports,
// so it is compiled in memory with the project's own TypeScript and run; the component and the layout are
// checked as source, in the same way as the other wiring tests.

import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");
/** Source without comments, so a sentence that explains the code is not mistaken for the code. */
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const code = (path) => stripComments(text(path));

async function load(path) {
  const { outputText } = ts.transpileModule(text(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const events = await load("../lib/analytics/vercel-events.ts");
const ORIGIN = "https://www.infeara.com";
const GRANTED = "granted";

/** Every .ts and .tsx file under the folders the site's own code lives in. */
function sourceFiles() {
  const root = fileURLToPath(here("../"));
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(name)) found.push(path.slice(root.length));
    }
  };
  for (const folder of ["app", "components", "lib"]) walk(join(root, folder));
  return found;
}

test("the package is a dependency, resolved from the npm registry", () => {
  const pkg = JSON.parse(text("../package.json"));
  assert.match(pkg.dependencies["@vercel/analytics"], /^\^\d+\./, "a normal version range in dependencies, not devDependencies");
  assert.equal(pkg.devDependencies?.["@vercel/analytics"], undefined);

  const lock = JSON.parse(text("../package-lock.json"));
  const entry = lock.packages["node_modules/@vercel/analytics"];
  assert.ok(entry, "the lockfile records the package, so a clean install gets it");
  assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\/@vercel\/analytics\/-\//);
  assert.match(entry.integrity, /^sha512-/);
  assert.equal(lock.packages[""].dependencies["@vercel/analytics"], pkg.dependencies["@vercel/analytics"]);
});

test("only one file imports the package, and the layout cannot render it without the consent check", () => {
  const importers = sourceFiles().filter((file) => /from\s+["']@vercel\/analytics/.test(text(`../${file}`)));
  assert.deepEqual(importers, ["components/analytics/VercelAnalytics.tsx"]);

  const component = code("../components/analytics/VercelAnalytics.tsx");
  assert.ok(component.includes('import { Analytics } from "@vercel/analytics/next";'), "the App Router entry the package documents");

  const layout = code("../app/layout.tsx");
  assert.ok(!layout.includes("@vercel/analytics"), "the layout reaches the package only through the consent component");
  const banner = layout.indexOf("<ConsentBanner />");
  const google = layout.indexOf("<Analytics />");
  const vercel = layout.indexOf("<VercelAnalytics />");
  assert.ok(banner >= 0 && google > banner && vercel > google, "rendered after the banner and the Google component, once each");
  assert.equal(layout.split("<VercelAnalytics />").length, 2);
  assert.ok(layout.includes('import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";'));
});

test("nothing is rendered, so nothing is fetched, until the visitor allows analytics", () => {
  const source = code("../components/analytics/VercelAnalytics.tsx");
  assert.ok(source.startsWith('"use client";'), "a client component: it reads the browser's storage");
  assert.match(source, /const \[granted, setGranted\] = useState\(false\);/, "the server render and the first client render show nothing");
  assert.ok(source.includes('if (!granted || pathname.startsWith("/admin")) return null;\n  return <Analytics beforeSend={beforeSend} />;'));
  assert.equal(source.split("<Analytics").length, 2, "one place renders it");
  assert.match(source, /setGranted\(window\.localStorage\.getItem\(CONSENT_KEY\) === CONSENT_GRANTED\)/);
  assert.ok(source.includes('window.addEventListener("infeara-consent-change", sync);'), "a choice made on this page counts at once");
  assert.ok(source.includes('window.removeEventListener("infeara-consent-change", sync);'));

  // The key and the event are the ones the banner writes, so the two cannot drift apart.
  const banner = code("../components/site/ConsentBanner.tsx");
  assert.ok(banner.includes(`const STORAGE_KEY = "${events.CONSENT_KEY}";`));
  assert.ok(banner.includes('const EVENT = "infeara-consent-change";'));
  assert.equal(events.CONSENT_GRANTED, GRANTED);
  assert.ok(banner.includes('choose("granted")'));
});

test("the CMS gets no script at all, even for a staff member who allowed analytics on the public site", () => {
  const source = code("../components/analytics/VercelAnalytics.tsx");
  assert.ok(source.includes('import { usePathname } from "next/navigation";'));
  assert.ok(source.includes("const pathname = usePathname();"));
  // The hooks all run before the early return, so the component never changes its hook order.
  const early = source.indexOf("return null;");
  assert.ok(source.indexOf("useState(") < early && source.indexOf("useEffect(") < early);
  // The Google component follows the same rule, so the two cannot disagree about the CMS.
  assert.ok(code("../components/analytics/Analytics.tsx").includes('pathname.startsWith("/admin")'));
});

test("the hook is defined once, outside the component, and asks the filter with the live choice", () => {
  const source = code("../components/analytics/VercelAnalytics.tsx");
  const hook = source.indexOf("function beforeSend");
  const component = source.indexOf("export function VercelAnalytics");
  assert.ok(hook >= 0 && hook < component, "module level, so the package is not handed a new function on every render");
  assert.match(
    source,
    /return prepareAnalyticsEvent\(event, window\.localStorage\.getItem\(CONSENT_KEY\), window\.location\.origin\);/,
  );
});

test("an event goes out only while analytics is allowed", () => {
  const view = { type: "pageview", url: `${ORIGIN}/services` };
  assert.deepEqual(events.prepareAnalyticsEvent(view, GRANTED, ORIGIN), { type: "pageview", url: `${ORIGIN}/services` });
  for (const choice of [null, "essential", "", "Granted", "GRANTED", "true", "1", " granted"]) {
    assert.equal(events.prepareAnalyticsEvent(view, choice, ORIGIN), null, `a choice of ${JSON.stringify(choice)} sends nothing`);
  }
  // A custom event is held to the same rule as a page view.
  assert.equal(events.prepareAnalyticsEvent({ type: "event", url: `${ORIGIN}/contact` }, "essential", ORIGIN), null);
  assert.deepEqual(events.prepareAnalyticsEvent({ type: "event", url: `${ORIGIN}/contact` }, GRANTED, ORIGIN), {
    type: "event",
    url: `${ORIGIN}/contact`,
  });
});

test("the CMS is never reported", () => {
  for (const path of ["/admin", "/admin/", "/admin/login", "/admin/leads/9f8e7d6c", "/admin?next=%2Fadmin%2Fleads", "/admin#top"]) {
    assert.equal(events.prepareAnalyticsEvent({ type: "pageview", url: `${ORIGIN}${path}` }, GRANTED, ORIGIN), null, path);
  }
  // Only the folder itself: a public page whose name merely starts the same way is still counted.
  for (const path of ["/administration", "/adminfoo/x", "/about/admin", "/careers/opportunities/admin-assistant"]) {
    assert.ok(events.prepareAnalyticsEvent({ type: "pageview", url: `${ORIGIN}${path}` }, GRANTED, ORIGIN), path);
  }
  // The rule applies to the address as the browser reports it, relative or not.
  assert.equal(events.prepareAnalyticsEvent({ type: "pageview", url: "/admin/users" }, GRANTED, ORIGIN), null);
});

test("what a visitor typed into a form that was sent before the page finished loading is never reported", () => {
  // The forms are sent by a script. Sent before it has loaded, the browser sends them as a plain GET, and the
  // fields end up in the address (this is the address the browser tests have seen).
  const leaked =
    `${ORIGIN}/contact?name=Asha+Raman&organisation=&email=asha%40example.com&phone=98400+00000&interest=&message=We+need+a+quote&website=`;
  const sent = events.prepareAnalyticsEvent({ type: "pageview", url: leaked }, GRANTED, ORIGIN);
  assert.equal(sent.url, `${ORIGIN}/contact`);
  for (const secret of ["Asha", "asha", "example.com", "98400", "quote"]) assert.ok(!sent.url.includes(secret), secret);

  // The hash goes too: it can hold a token or a name.
  assert.equal(events.cleanAnalyticsUrl(`${ORIGIN}/legal/cookies#analytics-cookies`, ORIGIN), `${ORIGIN}/legal/cookies`);
  assert.equal(events.cleanAnalyticsUrl(`${ORIGIN}/thank-you?ref=a1b2&email=a%40b.in#x`, ORIGIN), `${ORIGIN}/thank-you`);
  // An application's address, with its role in the path, is not a secret and stays.
  assert.equal(
    events.cleanAnalyticsUrl(`${ORIGIN}/careers/opportunities/network-engineer?name=A#apply`, ORIGIN),
    `${ORIGIN}/careers/opportunities/network-engineer`,
  );
});

test("campaign tags are kept, so a visit can still be traced to where it came from", () => {
  assert.deepEqual(events.CAMPAIGN_PARAMETERS, ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]);
  assert.equal(
    events.cleanAnalyticsUrl(`${ORIGIN}/blogs/x?utm_source=linkedin&utm_medium=social&utm_campaign=nov&email=a%40b.in&utm_term=it+support&utm_content=top#s`, ORIGIN),
    `${ORIGIN}/blogs/x?utm_source=linkedin&utm_medium=social&utm_campaign=nov&utm_term=it+support&utm_content=top`,
  );
  // Only the five, and only with a value.
  assert.equal(events.cleanAnalyticsUrl(`${ORIGIN}/?utm_source=&utm_id=1&utm_name=n&gclid=abc&fbclid=def`, ORIGIN), `${ORIGIN}/`);
  // A very long value is cut, so a tag cannot be used to carry a message out.
  const long = events.cleanAnalyticsUrl(`${ORIGIN}/?utm_source=${"x".repeat(500)}`, ORIGIN);
  assert.equal(new URL(long).searchParams.get("utm_source").length, 120);
});

test("an address that is not one sends nothing, and the event is not changed in place", () => {
  assert.equal(events.cleanAnalyticsUrl("http://", ORIGIN), null);
  assert.equal(events.cleanAnalyticsUrl("https://", ORIGIN), null);
  assert.equal(events.prepareAnalyticsEvent({ type: "pageview", url: "http://" }, GRANTED, ORIGIN), null);
  // A relative address is read against the page's own origin.
  assert.equal(events.cleanAnalyticsUrl("/services/managed-it?x=1", ORIGIN), `${ORIGIN}/services/managed-it`);

  const original = { type: "pageview", url: `${ORIGIN}/contact?name=A#top`, extra: 1 };
  const frozen = Object.freeze({ ...original });
  const sent = events.prepareAnalyticsEvent(frozen, GRANTED, ORIGIN);
  assert.deepEqual(sent, { type: "pageview", url: `${ORIGIN}/contact`, extra: 1 }, "every other field is kept");
  assert.equal(frozen.url, original.url, "the caller's event is untouched");
});

test("the banner and the preferences name both tools, and the banner still promises nothing before the choice", () => {
  const banner = text("../components/site/ConsentBanner.tsx").replace(/\s+/g, " ");
  assert.ok(banner.includes("we use Google Analytics and Vercel Web Analytics to understand which pages are useful"));
  assert.ok(banner.includes("Nothing is loaded before you choose."), "the promise the gate keeps");

  const preferences = text("../components/site/CookiePreferences.tsx");
  assert.ok(preferences.includes("Google Analytics and Vercel Web Analytics are loaded on page views."));
  assert.ok(preferences.includes("Analytics is not loaded."), "and not loaded after essential only");
});

test("the README says when it loads, what it sends, and where the results are read", () => {
  const readme = text("../README.md").replace(/\s+/g, " ");
  assert.ok(readme.includes("### Vercel Web Analytics"));
  const section = readme.slice(readme.indexOf("### Vercel Web Analytics"));
  for (const needle of [
    "Allow analytics",
    "@vercel/analytics",
    "components/analytics/VercelAnalytics.tsx",
    "lib/analytics/vercel-events.ts",
    "utm_",
    "never the CMS",
    "Vercel dashboard",
  ]) {
    assert.ok(section.includes(needle), `the README section does not mention ${needle}`);
  }
  // It says what Vercel says (no third-party cookies) and no more: "no cookies" is a stronger claim than Vercel makes.
  const own = section.slice(0, section.indexOf("### Internal notes on leads"));
  assert.ok(own.includes('"without using any third-party cookies"'));
  assert.doesNotMatch(own, /sets no cookies|does not set (any )?cookies|no cookies at all|cookie-?less/i, "a claim stronger than Vercel's own");
  // The script's address is set by Vercel when it builds, so the README must not pin one.
  assert.ok(!own.includes("/_vercel/insights/script.js"), "Vercel sets the script address at build time");
});
