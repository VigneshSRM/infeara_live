// Unit tests for the managed IT page as the primary commercial landing page, and for the Chennai
// guide that points to it:
//
//   npm run test:unit
//
//   * the page adds scope, delivery from Chennai, industries and support after the shared
//     delivery model, and each of them says only what the site already says elsewhere;
//   * the support model is written once (SLA page and managed IT page read the same file);
//   * the sectors listed are the ones whose own page lists managed IT;
//   * no figure, response time, client, certification or office is claimed;
//   * the search description says where the company is, and the one reworded question is the
//     code fallback's as well as the database's;
//   * the guide links to the page from inside a sentence, stays informational, and repeats no
//     run of the page's own words;
//   * a service's name keeps its acronyms in the middle of a sentence ("managed IT", not "managed it");
//   * the SQL that puts the three changes into the database is exactly what the generator makes,
//     is guarded, and has a rollback.
//
// No build, no server, no Supabase. The TypeScript modules here import nothing (or only types), so
// they are compiled in memory with the project's own TypeScript and loaded from data: URLs; the
// components and pages are read as source text. How the page looks and behaves is covered by
// tests/http-smoke.test.mjs and tests/e2e/public.spec.ts against a build.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { MIGRATION, ROLLBACK, buildManagedItLandingMigration } from "../scripts/generate-managed-it-landing-migration.mjs";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");

async function load(path) {
  const { outputText } = ts.transpileModule(text(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const managedIt = await load("../lib/content/managed-it.ts");
const support = await load("../lib/content/support-model.ts");
const names = await load("../lib/content/names.ts");
const refresh = await load("../lib/content/copy-refresh.ts");
const blogs = await load("../lib/content/blogs.ts");
const caseStudies = await load("../lib/content/case-studies.ts");
const limits = await load("../lib/seo/limits.ts");
const { services: seededServices } = await load("../lib/content/services.ts");
const { industries: seededIndustries } = await load("../lib/content/industries.ts");
const { company } = await load("../lib/content/site.ts");

const landing = refresh.managedItLanding;
const GUIDE = landing.blog.slug;

const service = refresh.refreshServices(seededServices).find((item) => item.slug === "managed-it");
const guide = refresh.refreshBlogPosts(blogs.blogPosts).find((post) => post.slug === GUIDE);

/** Every string in a value, however deeply it is nested. */
function stringsOf(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringsOf);
  if (value && typeof value === "object") return Object.values(value).flatMap(stringsOf);
  return [];
}

const words = (value) =>
  value
    .toLowerCase()
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*#`]/g, " ")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const BANNED = /\b(best|leading|top|number one|world[- ]class|award[- ]winning|guarantee[sd]?|certified|cutting[- ]edge|state[- ]of[- ]the[- ]art|unrivalled|premier)\b|#1|\d\s?%/i;

/* ── The page: what is added, and where ─────────────────────────────────────── */

const sections = text("../components/site/ManagedItSections.tsx");
const template = text("../components/site/ServiceDetailPage.tsx");
const page = text("../app/services/managed-it/page.tsx");

test("the page adds scope, delivery, industries and support, each as its own section with its own heading", () => {
  for (const id of ["scope", "delivery", "industries", "support"]) {
    assert.ok(sections.includes(`<section id="${id}"`), `no section #${id}`);
  }
  assert.equal((sections.match(/<SectionHeading\b/g) ?? []).length, 4, "one h2 for each of the four sections");
  assert.equal(managedIt.managedItScope.title, "What is covered, and what is not.");
  assert.equal(managedIt.managedItDelivery.eyebrow, "Delivery from Chennai");
  assert.equal(managedIt.managedItIndustries.title, "Industries we support.");
  assert.equal(managedIt.managedItSupport.title, "How support works.");
});

test("the sections come after the shared delivery model and before the questions, and only this page uses the slot", () => {
  const delivery = template.indexOf('eyebrow="Delivery model"');
  const slot = template.indexOf("{after}");
  const questions = template.indexOf('eyebrow="Questions"');
  assert.ok(delivery > -1 && slot > delivery && questions > slot, "the order is delivery model, then {after}, then questions");

  assert.match(page, /after=\{<ManagedItSections industries=\{industries\} \/>\}/);
  assert.match(page, /Promise\.all\(\[getService\(serviceSlug\), listIndustries\(\)\]\)/);
  const users = ["ai-automations", "application-development", "cloud-datacenter", "it-facility-management", "network-engineering", "outsourcing-remote-support", "turnkey-projects"];
  for (const slug of users) {
    assert.doesNotMatch(text(`../app/services/${slug}/page.tsx`), /\bafter=/, `${slug} should not use the managed IT slot`);
  }
});

test("links inside the new sections are underlined, and the two outside sources open safely", () => {
  assert.match(sections, /const inlineLink =\s*"[^"]*\bunderline\b/, "the theme gives links no colour, so the underline is what marks them");
  assert.match(sections, /target="_blank" rel="noopener noreferrer"/);
  assert.match(sections, /\(opens in a new tab\)/);
  assert.equal(managedIt.chennaiPlanning.sources.length, 2);
  for (const source of managedIt.chennaiPlanning.sources) assert.match(source.href, /^https:\/\/[a-z.]+\//);
  const internal = managedIt.managedItScope.intro.filter((part) => typeof part === "object");
  assert.deepEqual(internal, [{ text: "approach page", href: "/approach" }]);
});

/* ── What the sections say: only what the site already says ─────────────────── */

test("the facts are the ones on the contact and about pages, and the hours are the company's own", () => {
  const facts = managedIt.managedItFacts(company.hours);
  const byTerm = Object.fromEntries(facts.map((fact) => [fact.term, fact.detail]));
  assert.equal(byTerm["Working hours"], company.hours);
  assert.equal(byTerm.Office, "None. We are a virtual company, so we meet online or at your site.");
  assert.ok(text("../app/contact/page.tsx").includes(byTerm.Office), "the contact page says the same about the office");
  assert.equal(byTerm["Based in"], "Chennai, Tamil Nadu");
  assert.equal(byTerm.Serves, "Organisations in Chennai and across India");
  assert.match(byTerm["Supported hours"], /service schedule/);
  assert.match(sections, /managedItFacts\(company\.hours\)/, "the page passes the company's hours, not a copy of them");

  const intro = managedIt.managedItDelivery.intro;
  assert.match(intro, /virtual company with no public office address/);
  assert.match(intro, /online or at your site/);
});

test("the scope lists restate the service's own questions and the SLA page, and nothing else", () => {
  const faq = (question) => service.faqs.find((item) => item.question === question)?.answer ?? "";
  const systems = faq("Which systems can you manage?").toLowerCase();
  for (const term of ["servers", "virtualisation", "storage", "directory", "identity", "endpoints", "network devices"]) {
    assert.ok(systems.includes(term), `"${term}" is not in the service's answer to "Which systems can you manage?"`);
  }
  const backups = service.deliverables.map((item) => item.body).join(" ").toLowerCase();
  assert.ok(backups.includes("restores are tested"), "restore tests are in the backup and recovery item");

  const said = `${faq("What is not covered by a managed IT agreement?")} ${text("../app/sla/page.tsx")}`.toLowerCase();
  const terms = [
    "not named in the",
    "software development",
    "procurement",
    "outside the supported hours",
    "third-party application",
    "statutory audit",
  ];
  const excluded = managedIt.managedItScope.excluded.items;
  assert.equal(excluded.length, terms.length);
  excluded.forEach((item, index) => assert.ok(said.includes(terms[index]), `"${item}" is not something the FAQ or the SLA page says`));
  assert.match(managedIt.managedItScope.excluded.note, /out of vendor support/);
  assert.ok(faq("What is not covered by a managed IT agreement?").includes("out of vendor support"));
});

test("the sections carry no figure, response time, client, certification, office or boast", () => {
  const all = stringsOf(managedIt.managedItScope)
    .concat(
      stringsOf(managedIt.managedItDelivery),
      stringsOf(managedIt.managedItIndustries),
      stringsOf(managedIt.managedItSupport),
      stringsOf(managedIt.managedItStart),
    )
    .join("\n");
  assert.doesNotMatch(all, BANNED);
  assert.doesNotMatch(all, /\d/, "no number: response numbers are set per client, and the page says so");
  assert.doesNotMatch(all, /\b(24\s?[/x]\s?7|round[- ]the[- ]clock|ISO|SOC ?2|CMMI|accredited)\b/i);
  assert.doesNotMatch(all, /\b(clients?|customers?) (include|such as)\b/i);
  assert.doesNotMatch(all, /\b(?:our|infeara['’]s)\s+(?:offices?|headquarters)\b/i, "Infeara has no office");
  assert.match(managedIt.managedItSupport.numbersNote, /set in the signed service schedule/);
  assert.match(managedIt.managedItSupport.numbersNote, /not published here/);
});

test("the Chennai planning note keeps to what its two named sources say, and to what the service already does", () => {
  const note = managedIt.chennaiPlanning;
  // The only numbers are the two years of the floods the sources describe.
  assert.deepEqual([...note.body.matchAll(/\d+/g)].map((m) => m[0]), ["2015", "2023"]);
  assert.match(note.body, /north-east monsoon, from October to December/);
  assert.match(note.body, /Cyclone Michaung closed its airport, shut factories in and around it and caused power outages/);
  assert.match(note.body, /main rainy season around Chennai/);
  assert.doesNotMatch(note.body, BANNED);
  assert.doesNotMatch(note.body, /\b(we|our clients?) (have|had|saved|recovered|protected)\b/i, "it is advice, not a claim about clients");

  // What it asks of a recovery plan is what the service's backup item already does.
  const backup = service.deliverables.find((item) => item.title === "Backup and recovery verification");
  assert.ok(backup, "the backup and recovery item exists");
  assert.match(backup.body, /restores are tested/);
  assert.match(backup.body, /time a restore actually takes is recorded/);
  assert.match(note.body, /Restore times are measured in our restore tests, not assumed/);

  const hosts = note.sources.map((source) => new URL(source.href).hostname);
  assert.deepEqual(hosts, ["www.worldweatherattribution.org", "www.bbc.com"]);
});

test("the invitation after the detail promises only what /approach and the service's own record already promise", () => {
  const start = managedIt.managedItStart;
  assert.deepEqual(start.cta, { label: "Ask about an assessment", href: "/contact" });
  assert.match(sections, /href=\{managedItStart\.cta\.href\} className="btn-solid/);
  // "Nothing is changed during it": the first deliverable says so.
  const first = service.deliverables.find((item) => item.title === "Estate assessment and onboarding");
  assert.match(first.body, /No changes are made during the assessment/);
  assert.match(start.body, /nothing is changed during it/);
  // "You keep the estate record and the risk list": the approach page and an outcome say so.
  assert.match(text("../app/approach/page.tsx"), /you still\s+have the estate record, the risk list/);
  assert.ok(service.outcomes.includes("An estate record and risk list that are yours to keep"));
  assert.match(start.body, /You keep the estate record and the risk list/);
  assert.doesNotMatch(start.body, BANNED);
});

/* ── Industries: the ones whose own page lists managed IT ───────────────────── */

test("the sectors listed are exactly those whose own page lists managed IT, in the order given", () => {
  const listed = managedIt.industriesForManagedIt(seededIndustries);
  assert.deepEqual(
    listed.map((industry) => industry.slug),
    seededIndustries.filter((industry) => industry.services.includes("managed-it")).map((industry) => industry.slug),
  );
  assert.ok(listed.length >= 4, "a page that says it supports sectors names several");
  for (const industry of listed) assert.ok(industry.services.includes("managed-it"), industry.slug);

  const other = { slug: "x", services: ["cybersecurity"] };
  assert.deepEqual(managedIt.industriesForManagedIt([other]), [], "a sector that does not list managed IT is left out");
  assert.match(sections, /sectors\.length > 0 \?/, "the section is left out when there is none to list");
  assert.match(sections, /industriesForManagedIt\(industries\)/);
  assert.equal(managedIt.managedItIndustries.all.href, "/industries");
  assert.match(managedIt.managedItIndustries.intro, /We do not claim every sector\./);
});

/* ── Support: written once ──────────────────────────────────────────────────── */

test("the support model is written once: the SLA page and the managed IT page both read support-model.ts", () => {
  const sla = text("../app/sla/page.tsx");
  assert.match(sla, /from "@\/lib\/content\/support-model"/);
  assert.match(sections, /from "@\/lib\/content\/support-model"/);
  assert.doesNotMatch(sla, /const severities\b/, "the SLA page must not keep a second copy of the severities");
  assert.doesNotMatch(sections, /Priority \d/, "the page must not spell a severity out itself");

  assert.deepEqual(support.severities.map((row) => row.level), ["Priority 1", "Priority 2", "Priority 3", "Priority 4"]);
  assert.deepEqual(support.severities.map((row) => row.label), ["Critical", "Major", "Standard", "Request"]);
  assert.equal(support.escalationSteps.length, 4);
  assert.equal(support.monthlyReport.length, 6);

  // The service's own incident item names the same range, so the page and the record agree.
  const incident = service.deliverables.find((item) => item.title === "Incident management");
  assert.match(incident.body, /from Priority 1 \(critical\) to Priority 4 \(request\)/);
});

test("the support model publishes no response numbers, because they differ by contract", () => {
  const all = stringsOf(support).join("\n");
  assert.doesNotMatch(all, /\d+\s?(minutes?|hours?|days?|%)/i);
  assert.doesNotMatch(all, BANNED);
});

/* ── The search description and the reworded question ───────────────────────── */

test("the search description says where the company is and who it serves, inside the budget", () => {
  const description = service.seo.description;
  assert.equal(description, landing.service.seoDescription.to);
  assert.match(description, /^Managed IT services in Chennai and across India:/);
  assert.ok(description.length <= limits.DESCRIPTION_MAX, `${description.length} characters`);
  assert.ok(description.length >= 120, "long enough to use the room a result gives");
  assert.doesNotMatch(description, BANNED);
  assert.equal(service.seo.title, "Managed IT Services in Chennai, India");
  assert.ok(service.seo.title.length <= limits.TITLE_ROOM);
});

test("the reworded question is asked the way people search, answered in the site's own words, and is the only one that changed", () => {
  const { from, to } = landing.service.faq;
  assert.equal(to.question, "Do you provide managed IT services in Chennai?");
  assert.ok(!service.faqs.some((item) => item.question === from.question), "the old question is gone");
  const reworded = service.faqs.find((item) => item.question === to.question);
  assert.deepEqual(reworded, to);
  assert.match(to.answer, /^Yes\. Infeara operates from Chennai, Tamil Nadu, and provides managed IT to organisations in Chennai and across India\./);
  assert.match(to.answer, /virtual company with no public office address/);
  assert.match(to.answer, /hardware replacement or cabling/);
  assert.doesNotMatch(to.answer, BANNED);

  const before = refresh.refreshedPages.find((item) => item.page === "managed-it").body.faqs;
  assert.deepEqual(
    service.faqs.filter((item) => item.question !== to.question),
    before.filter((item) => item.question !== from.question),
    "every other question is exactly as it was",
  );
  assert.equal(service.faqs.length, before.length);
});

/* ── The layer: what it matches, and what it leaves alone ───────────────────── */

test("each 'from' is what the page and guide held before: the earlier lists, not a copy typed twice", () => {
  const seededDescription = seededServices.find((item) => item.slug === "managed-it").seo.description;
  assert.equal(landing.service.seoDescription.from, seededDescription);

  const body = refresh.refreshedPages.find((item) => item.page === "managed-it").body;
  assert.ok(body.faqs.some((item) => item.question === landing.service.faq.from.question && item.answer === landing.service.faq.from.answer));

  // The guide: the seeded last section, with the one sentence the hybrid-delivery pass replaced.
  const seeded = blogs.laterBlogPosts.find((post) => post.slug === GUIDE).body.at(-1);
  assert.equal(seeded.heading, landing.blog.heading);
  const hybrid =
    "Infeara uses a hybrid delivery model, combining remote management with onsite service when a task or project requires physical access, for organisations in Chennai and across India.";
  const remote = "Delivery is remote by default, with onsite attendance arranged where it is needed, for organisations in Chennai and across India.";
  const expected = seeded.paragraphs.map((line) => line.replace(remote, hybrid));
  assert.deepEqual([...landing.blog.from], expected);
});

test("the layer leaves a description, question or section alone once an editor has changed it", () => {
  const edited = structuredClone(seededServices).map((item) => ({
    ...item,
    seo: item.slug === "managed-it" ? { ...item.seo, description: "Edited in the admin." } : item.seo,
  }));
  const kept = refresh.refreshServices(edited).find((item) => item.slug === "managed-it");
  assert.equal(kept.seo.description, "Edited in the admin.");
  assert.ok(kept.faqs.some((item) => item.question === landing.service.faq.to.question), "the question is still applied: it is guarded on its own");

  const posts = structuredClone(blogs.blogPosts);
  const last = posts.find((post) => post.slug === GUIDE).body.at(-1);
  last.paragraphs[0] = `${last.paragraphs[0]} (edited)`;
  const result = refresh.refreshBlogPosts(posts).find((post) => post.slug === GUIDE).body.at(-1);
  assert.match(result.paragraphs[0], /\(edited\)$/);
  assert.notDeepEqual(result.paragraphs, [...landing.blog.to]);
});

/* ── The Chennai guide: a link inside a sentence, informational, no repeats ─── */

test("the guide's last section links to the page from inside a sentence, then to the enquiry, and keeps its disclosure", () => {
  const section = guide.body.at(-1);
  assert.equal(section.heading, "Talk to Infeara about managed IT");
  assert.deepEqual(section.paragraphs, [...landing.blog.to]);

  const links = section.paragraphs.flatMap((line) => blogs.parseBlogInline(line)).filter((node) => node.type === "link");
  assert.deepEqual(links.map((link) => link.href), ["/services/managed-it", "/contact"]);
  assert.deepEqual(links.map((link) => link.text), ["managed IT services", "send an enquiry to Infeara"]);
  assert.ok(section.paragraphs.every((line) => !line.startsWith("- ")), "no bullet is a bare call to action: each link sits in a sentence");
  const [first] = section.paragraphs;
  assert.ok(first.indexOf("[managed IT services]") > 0 && first.indexOf("[managed IT services]") < first.length - 40, "the link is in the middle of the sentence, with words either side");
  assert.match(section.paragraphs.join(" "), /the publisher's own service enquiry\. It is separate from the list above/);
  assert.match(first, /^Infeara publishes this guide and also provides managed IT\./);
});

test("the guide no longer restates the service, and repeats no run of the page's own words", () => {
  const pageWords = words(
    [
      service.summary,
      service.intro,
      ...service.deliverables.flatMap((item) => [item.title, item.body]),
      ...service.outcomes,
      ...service.faqs.flatMap((item) => [item.question, item.answer]),
      ...stringsOf(managedIt.managedItScope),
      ...stringsOf(managedIt.managedItDelivery),
      ...stringsOf(managedIt.chennaiPlanning),
      ...stringsOf(managedIt.managedItSupport),
      ...support.severities.flatMap((row) => [row.definition, row.response]),
    ].join(" "),
  );
  // A run of nine words is a copied clause. The two share one shorter run, seven words long, in Infeara's own entry
  // ("with an assessment of the existing estate"): the entry has to say how an engagement starts, and the page says it too.
  const N = 9;
  const grams = new Set();
  for (let i = 0; i + N <= pageWords.length; i += 1) grams.add(pageWords.slice(i, i + N).join(" "));

  for (const section of guide.body) {
    const run = words(section.paragraphs.join(" "));
    for (let i = 0; i + N <= run.length; i += 1) {
      const gram = run.slice(i, i + N).join(" ");
      assert.ok(!grams.has(gram), `"${gram}" in the guide's "${section.heading}" is also on the managed IT page`);
    }
  }

  const before = landing.blog.from.join(" ");
  const after = landing.blog.to.join(" ");
  assert.ok(after.length < before.length, "the pointer is shorter than the description it replaced");
  assert.doesNotMatch(after, /monitoring, patching|incident response|monthly reporting|hybrid delivery model/i, "the service's contents are on the page, not here");
});

test("the guide keeps every rule it was held to: ten companies, five criteria, Infeara written like the others", () => {
  const list = guide.body.find((section) => /^Ten managed IT services companies/.test(section.heading));
  assert.equal(list.paragraphs.filter((line) => line.startsWith("### ")).length, 10);
  const internal = list.paragraphs.flatMap((line) => blogs.parseBlogInline(line)).filter((node) => node.type === "link" && !node.external);
  assert.deepEqual(internal, [], "an internal link in the list would be a call to action in it");
  assert.equal(guide.relatedServices[0].href, "/services/managed-it", "the buttons under the post still lead with the page");
});

/* ── A service's name in the middle of a sentence ───────────────────────────── */

test("lowerName keeps acronyms, lower-cases everything else", () => {
  for (const [input, expected] of [
    ["Managed IT", "managed IT"],
    ["Managed IT Services", "managed IT services"],
    ["IT Infrastructure", "IT infrastructure"],
    ["IT Facility Management", "IT facility management"],
    ["AI Automations", "AI automations"],
    ["Cloud AI & Data Services", "cloud AI & data services"],
    ["Managed Cloud Support Services (MSP)", "managed cloud support services (MSP)"],
    ["LLM Development", "LLM development"],
    ["AI ChatBot Development", "AI chatbot development"],
    ["IT Infrastructure AI Automations", "IT infrastructure AI automations"],
    ["Cloud DevOps & Automation", "cloud DevOps & automation"],
    ["Penetration Testing", "penetration testing"],
    ["Cloud & Datacenter", "cloud & datacenter"],
    ["Turnkey Projects", "turnkey projects"],
    ["", ""],
  ]) {
    assert.equal(names.lowerName(input), expected, input);
  }
  assert.equal(names.lowerName("A Plan"), "a plan", "a one-letter word is a word, not an acronym");
});

test("no page lower-cases a service's name with toLowerCase() any more, so none says 'managed it'", () => {
  for (const file of [
    "../components/site/ServiceDetailPage.tsx",
    "../components/site/CloudSubservicePage.tsx",
    "../components/site/CybersecuritySubservicePage.tsx",
    "../components/site/ProductSubservicePage.tsx",
  ]) {
    const source = text(file);
    assert.doesNotMatch(source, /(?:service|shortName|name)\.toLowerCase\(\)/, `${file} still lower-cases a name`);
    assert.match(source, /lowerName\(/, `${file} should use lowerName`);
  }
  assert.match(template, /Talk to us about \$\{lowerName\(service\.shortName\)\}\./);
  assert.match(template, /How \$\{lowerName\(service\.shortName\)\} is structured at Infeara/);

  // The text the visitor reads, for every service: no acronym of the names has been turned into a word.
  for (const item of seededServices) {
    const spoken = names.lowerName(item.shortName);
    assert.doesNotMatch(spoken, /\b(it|ai)\b/, `${item.shortName} -> ${spoken}`);
  }
});

test("a case study's link to a service reads as the service's name, not 'managed it'", () => {
  assert.equal(caseStudies.serviceLinkLabel("managed-it"), "Managed IT");
  assert.equal(caseStudies.serviceLinkLabel("it-infrastructure"), "IT infrastructure");
  assert.equal(caseStudies.serviceLinkLabel("ai-automations"), "AI automations");
  assert.equal(caseStudies.serviceLinkLabel("cloud-datacenter"), "Cloud datacenter");

  const chips = text("../components/site/CaseStudyServiceLinks.tsx");
  assert.match(chips, /names\?\.\[slug\] \?\? serviceLinkLabel\(slug\)/, "the service's own name comes first");
  assert.match(text("../app/case-studies/page.tsx"), /<CaseStudyServiceLinks [\s\S]*? names=\{serviceNames\}/);
  assert.match(text("../app/case-studies/[slug]/page.tsx"), /<CaseStudyServiceLinks [\s\S]*? names=\{serviceNames\}/);
});

/* ── The SQL ────────────────────────────────────────────────────────────────── */

test("the migration and its rollback on disk are exactly what the generator makes from the content", async () => {
  const built = await buildManagedItLandingMigration();
  assert.ok(existsSync(here(`../${MIGRATION}`)), `${MIGRATION} is missing`);
  assert.ok(existsSync(here(`../${ROLLBACK}`)), `${ROLLBACK} is missing`);
  assert.equal(text(`../${MIGRATION}`), built.migration, "run: node scripts/generate-managed-it-landing-migration.mjs");
  assert.equal(text(`../${ROLLBACK}`), built.rollback, "run: node scripts/generate-managed-it-landing-migration.mjs");
});

test("the migration changes three places, each guarded by what it held before, and nothing else", async () => {
  const { migration, rollback } = await buildManagedItLandingMigration();
  const quote = (value) => `'${value.replaceAll("'", "''")}'`;

  assert.equal((migration.match(/^\s*update public\.services\b/gm) ?? []).length, 2);
  assert.equal((migration.match(/^\s*update public\.blog_posts\b/gm) ?? []).length, 1);
  assert.doesNotMatch(migration, /\b(delete|insert|truncate|drop|alter table [^;]*\b(add|drop)\b)\b/i, "it only updates");
  assert.equal([...migration.matchAll(/^\s*set (\w+) =/gm)].map((m) => m[1]).sort().join(), "body,faqs,seo_description");
  for (const forbidden of ["status", "slug", "title", "published_at", "summary", "intro", "name"]) {
    assert.doesNotMatch(migration, new RegExp(`\\bset\\s+${forbidden}\\s*=`), `must not change ${forbidden}`);
  }

  // The guards are the "from" values; the new values are the "to" values.
  assert.ok(migration.includes(`seo_description = ${quote(landing.service.seoDescription.from)};`), "guard on the old description");
  assert.ok(migration.includes(`set seo_description = ${quote(landing.service.seoDescription.to)}`));
  assert.ok(migration.includes(quote(JSON.stringify(landing.service.faq.from))), "guard on the old question");
  assert.ok(migration.includes(quote(JSON.stringify(landing.service.faq.to))));
  assert.ok(migration.includes(quote(JSON.stringify(landing.blog.from))), "guard on the old section");
  assert.ok(migration.includes(quote(JSON.stringify(landing.blog.to))));
  assert.equal((migration.match(/status = 'published'/g) ?? []).length, 3, "only a published row is touched");
  assert.ok(migration.includes(`slug = ${quote(landing.blog.slug)}`));

  // It never overwrites an editor's work, and says what it left.
  assert.match(migration, /get diagnostics changed = row_count;/);
  assert.equal((migration.match(/skipped := array_append/g) ?? []).length, 3);
  assert.match(migration, /raise notice 'Left unchanged/);
  assert.equal((migration.match(/raise exception/g) ?? []).length, 1, "the only exception is a missing table");

  // The audit trigger goes off for the one-time change and back on, only if it was on.
  for (const table of ["services", "blog_posts"]) {
    assert.match(migration, new RegExp(`alter table public\\.${table} disable trigger c_audit`));
    assert.match(migration, new RegExp(`alter table public\\.${table} enable trigger c_audit`));
  }
  assert.match(migration, /tgenabled = 'O'/);

  // The rollback is the same three updates the other way round.
  assert.ok(rollback.includes(`seo_description = ${quote(landing.service.seoDescription.to)};`));
  assert.ok(rollback.includes(`set seo_description = ${quote(landing.service.seoDescription.from)}`));
  assert.ok(rollback.includes(quote(JSON.stringify(landing.blog.to))));
  assert.ok(rollback.includes(quote(JSON.stringify(landing.blog.from))));
  assert.equal((rollback.match(/^\s*update public\./gm) ?? []).length, 3);
});

test("the migration is a new file: the earlier migrations, the seeds and the generated lists are not edited for it", () => {
  const log = (path) => text(path);
  // The immutable files do not mention the new wording.
  for (const file of [
    "../supabase/migrations/20261111120000_blog_top_10_managed_it_chennai.sql",
    "../supabase/migrations/20261121120000_seo_audit_copy.sql",
  ]) {
    assert.doesNotMatch(log(file), /Do you provide managed IT services in Chennai\?/, file);
    assert.doesNotMatch(log(file), /Managed IT services in Chennai and across India: monitoring/, file);
  }
  // The earlier list the SEO audit migration is made from keeps its question.
  const managed = refresh.refreshedPages.find((item) => item.page === "managed-it").body.faqs;
  assert.ok(managed.some((item) => item.question === "Where is managed IT delivered from?"));
  assert.ok(MIGRATION > "supabase/migrations/20261204200000_close_unused_api_access.sql", "it sorts after every migration that has run");
});
