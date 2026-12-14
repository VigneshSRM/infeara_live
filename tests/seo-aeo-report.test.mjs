// Unit tests for the follow-ups to the daily SEO/AEO report of 13 December 2026:
//
//   npm run test:unit
//
//   * the contact form counts a lead once, only after the API accepted it, and never for a request the
//     server discards as spam;
//   * a guide's text is read with the same conventions as a blog post (links, bullets, bold), and the admin
//     refuses an address that cannot be a link;
//   * no page emits FAQPage structured data (Google no longer shows FAQ rich results); the visible questions stay;
//   * the wording added to the guides and to the managed IT page (lib/content/seo-followups.ts) keeps the voice
//     the site has held since the first audit: no figure, no claim, only vetted sources, and every link goes to a
//     page that exists;
//   * the SQL that puts that wording into the database is exactly what the generator makes, is guarded, and has
//     a rollback;
//   * the status table of the report (notes/seo-aeo-report-2026-12-13.md) gives every item exactly one of the
//     five agreed labels.
//
// No build, no server, no Supabase. What the SQL does to rows is checked separately against a copy of the tables
// (notes/seo-aeo-report-2026-12-13.md says how). How the pages and the form behave is covered by
// tests/http-smoke.test.mjs and tests/e2e/lead-tracking.spec.ts against a build.

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";
import { MIGRATION, ROLLBACK, buildSeoFollowupsMigration } from "../scripts/generate-seo-followups-migration.mjs";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");

async function load(path) {
  const { outputText } = ts.transpileModule(text(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const { seoFollowups, withInsightFollowups, withSupportFaq } = await load("../lib/content/seo-followups.ts");
const blogs = await load("../lib/content/blogs.ts");
const refresh = await load("../lib/content/copy-refresh.ts");
const limits = await load("../lib/seo/limits.ts");
const { insights } = await load("../lib/content/insights.ts");
const { services } = await load("../lib/content/services.ts");
const { faqGroups } = await load("../lib/content/faqs.ts");
const { cybersecuritySubservices } = await load("../lib/content/cybersecurity-subservices.ts");
const { cloudSubservices } = await load("../lib/content/cloud-subservices.ts");

/** Every string in a value, however deeply it is nested. */
function stringsOf(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringsOf);
  if (value && typeof value === "object") return Object.values(value).flatMap(stringsOf);
  return [];
}

/** Every file under a folder, for the source scans. */
function filesUnder(folder, extensions) {
  const root = fileURLToPath(here(folder));
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === ".next") continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (extensions.some((extension) => name.endsWith(extension))) out.push(full);
    }
  };
  walk(root);
  return out;
}

/* ── The contact form ───────────────────────────────────────────────────────── */

test("the contact form counts a lead once: guarded against a second submit, and not for a request the server discards", () => {
  const form = text("../components/site/ContactForm.tsx");

  // A second submit event inside the same task gets past a button that React has not yet disabled.
  assert.match(form, /import \{ useRef, useState \} from "react";/);
  assert.match(form, /const sending = useRef\(false\);/);
  const start = form.indexOf("async function onSubmit");
  const guard = form.indexOf("if (sending.current) return;", start);
  const validation = form.indexOf("setErrors(nextErrors);", start);
  const armed = form.indexOf("sending.current = true;", start);
  const submitting = form.indexOf('setStatus("submitting");', start);
  assert.ok(guard > start && guard < validation, "the guard comes first, before the form is read");
  assert.ok(armed > validation && armed < submitting, "the guard is armed only for a form that passed validation, just before it is sent");
  assert.match(form.slice(form.indexOf("} catch {", start)), /^} catch \{\s*sending\.current = false;/, "a failure lets the visitor try again");

  // The hidden field that only a script fills in: the API answers 200 and stores nothing, so it is not a lead.
  assert.match(form, /const trap = String\(data\.get\("website"\) \?\? ""\);/);
  assert.match(form, /website: trap,/);
  const responseCheck = form.indexOf("if (!response.ok)", start);
  const trapCheck = form.indexOf("if (!trap) {", start);
  const leadEvent = form.indexOf('gtag?.("event", "generate_lead"', start);
  const success = form.indexOf('setStatus("success")', start);
  assert.ok(responseCheck > 0 && trapCheck > responseCheck && leadEvent > trapCheck && leadEvent < success, "order: answer checked, then the trap, then the event, then the thank-you panel");

  // The event still carries two things and nothing else.
  assert.match(form.slice(leadEvent, success), /\{\s*method: "contact_form",\s*page_path: window\.location\.pathname,?\s*\}\);/);
});

test("a public form submitted before its script has run does not put the visitor's details in the address", () => {
  // No method means GET, and a GET writes every field into the URL: history, server logs and the page address that
  // Analytics.tsx sends as page_location. React's onSubmit takes over once the script has run (and calls preventDefault).
  for (const file of ["../components/site/ContactForm.tsx", "../components/site/ApplicationForm.tsx"]) {
    const source = text(file);
    assert.match(source, /<form\s+method="post"\s+onSubmit=\{onSubmit\}/, `${file} must send by POST`);
    assert.match(source, /async function onSubmit\(event: React\.FormEvent<HTMLFormElement>\) \{\s*event\.preventDefault\(\);/, `${file} must still take the submit over`);
  }
  assert.match(text("../components/analytics/Analytics.tsx"), /page_location: window\.location\.href/, "the reason it matters: analytics is given the whole address");
});

test("the admin forms that arrive enabled and name a secret or an address are sent by POST too, and the ones left alone have a reason", () => {
  // PasswordForm: enabled in the page's HTML, two named password boxes. ResetPasswordForm's first step: enabled wherever
  // Supabase is configured (isSupabaseConfigured is true on the live site), one named email box.
  assert.match(text("../components/admin/PasswordForm.tsx"), /<form\s+method="post"\s+onSubmit=\{submit\}/);
  assert.match(text("../components/admin/ResetPasswordForm.tsx"), /<form\s+method="post"\s+onSubmit=\{requestLink\}/);

  // Not changed, and why. AcceptInviteForm: its boxes and button are disabled until the invite has been read in the browser,
  // and a disabled control is not sent, so nothing can be submitted before the script runs.
  const invite = text("../components/admin/AcceptInviteForm.tsx");
  assert.equal((invite.match(/disabled=\{!email \|\| pending\}/g) ?? []).length, 3, "both password boxes and the button wait for the invite");
  // ResetPasswordForm's second step only exists once the script has read the link; LeadChat's textarea has no name, so a
  // native submit would send nothing. If either changes, this test is the place to decide again.
  assert.match(text("../components/admin/ResetPasswordForm.tsx"), /<form onSubmit=\{saveNewPassword\}/);
  const chat = text("../components/admin/LeadChat.tsx");
  const chatTextarea = chat.slice(chat.indexOf("<textarea"), chat.indexOf("/>", chat.indexOf("<textarea")));
  assert.doesNotMatch(chatTextarea, /\sname=/, "an unnamed textarea sends nothing if the form is submitted natively");
});

test("the contact API still answers a filled hidden field with 200 and stores nothing (what the form relies on)", () => {
  const route = text("../app/api/contact/route.ts");
  assert.match(route, /website/);
  assert.match(route, /ok: true/);
  assert.ok(existsSync(here("./e2e/lead-tracking.spec.ts")), "the browser test that drives the form exists");
});

/* ── A guide's text ─────────────────────────────────────────────────────────── */

test("a guide is read with the same text conventions as a blog post, and the admin refuses a link that cannot be one", () => {
  const page = text("../app/insights/[slug]/page.tsx");
  assert.match(page, /import \{ BlogBody \} from "@\/components\/site\/BlogBody";/);
  assert.match(page, /<BlogBody paragraphs=\{section\.paragraphs\} \/>/);
  assert.doesNotMatch(page, /section\.paragraphs\.map/, "paragraphs are no longer printed as typed");

  const actions = text("../lib/admin/content-actions.ts");
  const save = actions.slice(actions.indexOf("export async function saveInsight"), actions.indexOf("export async function deleteInsight"));
  assert.match(save, /blogLinkProblem\(unsafeBlogLinks\(body\.flatMap\(\(section\) => section\.paragraphs\)\)\)/);
  assert.match(save, /if \(linkProblem\) return \{ error: linkProblem \};/);

  const admin = text("../app/admin/(dashboard)/insights/[id]/page.tsx");
  assert.match(admin, /for a link/);

  // A plain paragraph is the same <p> as before, so no existing guide changes by being read this way.
  for (const guide of insights) {
    for (const section of guide.body) {
      for (const paragraph of section.paragraphs) {
        const blocks = blogs.parseBlogBlocks([paragraph]);
        assert.equal(blocks.length, 1);
        assert.equal(blocks[0].type, "paragraph", `${guide.slug}: "${paragraph.slice(0, 40)}…" would not be a plain paragraph`);
        assert.deepEqual(blocks[0].inline, [{ type: "text", text: paragraph }]);
      }
    }
  }
});

/* ── FAQPage ────────────────────────────────────────────────────────────────── */

test("no page emits FAQPage structured data, and the questions stay visible", () => {
  const sources = [...filesUnder("../app", [".ts", ".tsx"]), ...filesUnder("../components", [".ts", ".tsx"]), ...filesUnder("../lib", [".ts", ".tsx"])];
  for (const file of sources) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /["']@type["']\s*:\s*["']FAQPage["']/, `${file} builds FAQPage data`);
    assert.doesNotMatch(source, /\bfaqSchema\s*\(/, `${file} calls faqSchema`);
  }

  const list = text("../components/site/FaqList.tsx");
  assert.match(list, /<details/);
  assert.match(list, /<summary/);
  assert.match(list, /Google stopped showing FAQ rich results on 7 May 2026/);

  // The pages that had the markup still show their questions.
  for (const file of [
    "../app/page.tsx",
    "../app/faq/page.tsx",
    "../app/services/cybersecurity/page.tsx",
    "../app/services/it-infrastructure/page.tsx",
    "../components/site/ServiceDetailPage.tsx",
    "../components/site/CloudSubservicePage.tsx",
    "../components/site/CybersecuritySubservicePage.tsx",
    "../components/site/ProductSubservicePage.tsx",
  ]) {
    assert.match(text(file), /<FaqList /, `${file} no longer shows its questions`);
  }
});

/* ── The wording added after the report ─────────────────────────────────────── */

const BANNED = /\b(best|leading|top|number one|world[- ]class|award[- ]winning|guarantee[sd]?|certified|cutting[- ]edge|state[- ]of[- ]the[- ]art|unrivalled|premier)\b|#1|\d\s?%/i;

const addedParagraphs = [
  ...seoFollowups.ifsca.changes.flatMap((change) => change.to),
  ...seoFollowups.ifsca.append.paragraphs,
  ...seoFollowups.aiAttacks.changes.flatMap((change) => change.to),
  ...seoFollowups.aiAttacks.append.paragraphs,
  ...seoFollowups.guides.flatMap((guide) => guide.changes.flatMap((change) => change.to)),
];

test("the IFSCA guide's search title and description fit a results page and say what the guide is about", () => {
  const { seoTitle, seoDescription } = seoFollowups.ifsca;
  assert.ok(seoTitle.to.length <= limits.TITLE_ROOM, `title is ${seoTitle.to.length} characters, room is ${limits.TITLE_ROOM}`);
  assert.ok(seoDescription.to.length <= limits.DESCRIPTION_MAX, `description is ${seoDescription.to.length} characters`);
  assert.ok(seoDescription.to.length >= 120, "description is long enough to be a description");
  assert.notEqual(seoTitle.to, seoTitle.from);
  assert.notEqual(seoDescription.to, seoDescription.from);
  for (const value of [seoTitle.to, seoDescription.to]) {
    assert.match(value, /IFSCA/);
    assert.match(value, /CERT-In/);
    assert.match(value, /25 (December|November)/);
    assert.doesNotMatch(value, BANNED);
  }
  // It states the deadline the circular sets, not a larger promise: the 30 days are for the tracking mechanism.
  assert.match(seoDescription.to, /30 days to set up CERT-In advisory tracking/);
});

test("what is added claims no figure, no result and no credential", () => {
  for (const line of [...addedParagraphs, seoFollowups.supportFaq.question, seoFollowups.supportFaq.answer]) {
    assert.doesNotMatch(line, BANNED, line.slice(0, 70));
    assert.doesNotMatch(line, /\b(we|our clients?|customers?) (have|has|achieved|reduced|saved|delivered)\b/i, line.slice(0, 70));
    assert.doesNotMatch(line, /@|\b\d{10}\b/, "no mailbox or telephone number");
  }
  // The only digits are dates, paragraph numbers, standard names and the circular's own numbers.
  const figures = addedParagraphs.join(" ").replace(/https?:\/\/\S+/g, "").match(/\d+/g) ?? [];
  const allowed = new Set(["4", "5", "05", "14", "20", "25", "30", "70", "2000", "2026", "0062"]);
  for (const figure of figures) assert.ok(allowed.has(figure), `an unexpected figure in the added text: ${figure}`);
});

test("every link added goes to a page that exists on the site or to a vetted primary source", () => {
  const internalTargets = new Set([
    "/contact",
    ...services.map((service) => `/services/${service.slug}`),
    ...cybersecuritySubservices.map((item) => `/services/cybersecurity/${item.slug}`),
    ...cloudSubservices.map((item) => `/services/cloud-datacenter/${item.slug}`),
  ]);
  const vettedHosts = new Set(["ifsca.gov.in", "www.cert-in.org.in", "csrc.nist.gov"]);

  const links = [];
  for (const paragraph of addedParagraphs) {
    assert.deepEqual(blogs.unsafeBlogLinks([paragraph]), [], paragraph.slice(0, 60));
    for (const block of blogs.parseBlogBlocks([paragraph])) {
      const nodes = block.type === "paragraph" ? block.inline : block.type === "list" ? block.items.flat() : [];
      links.push(...nodes.filter((node) => node.type === "link"));
    }
  }
  assert.ok(links.length >= 15, `expected the added text to hold its links, found ${links.length}`);

  for (const link of links) {
    if (!link.external) {
      assert.ok(internalTargets.has(link.href), `${link.href} is not a page of this site`);
      continue;
    }
    const url = new URL(link.href);
    assert.equal(url.protocol, "https:");
    assert.ok(vettedHosts.has(url.host), `${url.host} is not one of the sources read for these guides`);
  }

  // No address is typed as bare text any more: a line a reader cannot click is the thing that was fixed.
  for (const paragraph of addedParagraphs) {
    const withoutLinks = paragraph.replace(/\[[^\]]*\]\([^)]*\)/g, "");
    assert.doesNotMatch(withoutLinks, /https?:\/\//, `a bare address in: ${paragraph.slice(0, 60)}`);
  }
});

test("the IFSCA guide says what paragraph 5 of the circular limits, and where its sources are", () => {
  const first = seoFollowups.ifsca.changes[0];
  const added = first.to.filter((line) => !first.from.includes(line));
  assert.equal(added.length, 1);
  assert.match(added[0], /Paragraph 5/);
  assert.match(added[0], /4\(b\) to 4\(e\)/);
  assert.match(added[0], /on or after the date of the circular, 25 November 2026/);
  assert.match(added[0], /4\(a\)/);
  assert.match(added[0], /30 days/);

  const sources = seoFollowups.ifsca.append;
  assert.equal(sources.heading, "Sources");
  assert.match(sources.paragraphs.join("\n"), /ifsca\.gov\.in/);
  assert.match(sources.paragraphs.join("\n"), /cert-in\.org\.in/);
  assert.match(sources.paragraphs.at(-1), /not legal advice/);
  assert.equal(seoFollowups.aiAttacks.append.heading, "Sources");
  assert.match(seoFollowups.aiAttacks.append.paragraphs.join("\n"), /CIAD-2026-0062/);
});

test("the three older guides' 'from' text is the seeded text, so the database guard and the code fallback agree", () => {
  assert.equal(seoFollowups.guides.length, 3);
  for (const entry of seoFollowups.guides) {
    const seeded = insights.find((guide) => guide.slug === entry.slug);
    assert.ok(seeded, `${entry.slug} is not a seeded guide`);
    for (const change of entry.changes) {
      const section = seeded.body.find((item) => item.heading === change.heading);
      assert.ok(section, `${entry.slug} has no section "${change.heading}"`);
      assert.deepEqual([...change.from], section.paragraphs);
      assert.deepEqual(change.to.slice(0, change.from.length), [...change.from], "an addition keeps every paragraph that was there");
      assert.ok(change.to.length > change.from.length, "and adds at least one");
    }
  }

  // The fallback applies exactly those changes, once, and nothing else.
  const refreshed = withInsightFollowups(insights);
  assert.equal(refreshed.length, insights.length);
  for (const entry of seoFollowups.guides) {
    const guide = refreshed.find((item) => item.slug === entry.slug);
    for (const change of entry.changes) {
      assert.deepEqual(guide.body.find((item) => item.heading === change.heading).paragraphs, [...change.to]);
    }
  }
  assert.deepEqual(withInsightFollowups(refreshed), refreshed, "applying it twice changes nothing");
  const stranger = { slug: "not-listed", body: [{ heading: "h", paragraphs: ["p"] }] };
  assert.deepEqual(withInsightFollowups([stranger]), [stranger]);

  // The seed itself is not edited.
  assert.ok(insights.every((guide) => guide.body.every((section) => section.paragraphs.every((line) => !line.includes("](/")))));
});

test("the managed IT question is asked the way people search, answered from what the site already says, and is not asked elsewhere", () => {
  const { service, question, answer } = seoFollowups.supportFaq;
  assert.equal(service, "managed-it");
  assert.match(question, /IT support/);
  assert.match(question, /managed IT/);
  assert.match(answer, /^IT support responds when something is reported\./);

  const seeded = refresh.refreshServices(services).find((item) => item.slug === "managed-it");
  const asked = [...seeded.faqs.map((faq) => faq.question), ...faqGroups.flatMap((group) => group.items.map((faq) => faq.question))];
  assert.ok(!asked.some((existing) => existing.toLowerCase() === question.toLowerCase()), "the question is new on the site");

  // The words of the answer are the words the page and the SLA already use.
  const page = [...stringsOf(seeded), text("../lib/content/support-model.ts"), text("../lib/content/managed-it.ts")].join(" ").toLowerCase();
  for (const phrase of ["monitoring", "patching", "backup", "restore test", "named owner", "escalation path", "monthly report", "response targets", "set per client", "service schedule"]) {
    assert.ok(answer.toLowerCase().includes(phrase), `the answer no longer says "${phrase}"`);
    assert.ok(page.includes(phrase.replace("response targets", "response target")), `the site does not say "${phrase}" anywhere else`);
  }

  const once = withSupportFaq({ slug: "managed-it", faqs: [{ question: "Q?", answer: "A." }] });
  assert.equal(once.faqs.length, 2);
  assert.deepEqual(once.faqs[1], { question, answer });
  assert.equal(withSupportFaq(once).faqs.length, 2, "added once");
  const other = { slug: "cybersecurity", faqs: [] };
  assert.equal(withSupportFaq(other), other);

  const index = text("../lib/content/index.ts");
  assert.match(index, /const codeServices = refreshServices\(services\)\.map\(withSupportFaq\);/);
  assert.match(index, /const codeInsights = withInsightFollowups\(insights\);/);
});

/* ── The SQL ────────────────────────────────────────────────────────────────── */

test("the migration and its rollback are what the generator makes, and they are guarded", async () => {
  const { migration, rollback } = await buildSeoFollowupsMigration();
  assert.equal(text(`../${MIGRATION}`), migration, "run: node scripts/generate-seo-followups-migration.mjs");
  assert.equal(text(`../${ROLLBACK}`), rollback, "run: node scripts/generate-seo-followups-migration.mjs");

  for (const sql of [migration, rollback]) {
    // The audit trigger is switched off for the run and back on, only if it was on.
    assert.match(sql, /tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'/);
    assert.match(sql, /if audit_insights then alter table public\.insights disable trigger c_audit; end if;/);
    assert.match(sql, /if audit_insights then alter table public\.insights enable trigger c_audit; end if;/);
    assert.match(sql, /if audit_services then alter table public\.services disable trigger c_audit; end if;/);
    assert.match(sql, /if audit_services then alter table public\.services enable trigger c_audit; end if;/);
    // Nothing is created, dropped, granted or revoked: tests/api-access.test.mjs is about those.
    assert.doesNotMatch(sql, /\b(create|drop|grant|revoke)\s+(table|policy|function|trigger|role|extension)\b/i);
    assert.doesNotMatch(sql, /\bdelete\s+from\b|\btruncate\b/i);
    assert.doesNotMatch(sql, /service_role|eyJ|password|secret/i);
    // Every update is guarded by the state it expects.
    const updates = sql.match(/\n\s{2}update public\.\w+/g) ?? [];
    assert.equal(updates.length, 12, `expected the twelve guarded updates, found ${updates.length}`);
    for (const chunk of sql.split(/\n\s{2}-- /).slice(1)) {
      if (!/update public\./.test(chunk)) continue;
      assert.match(chunk, /where slug = /);
      assert.match(chunk, /get diagnostics changed = row_count;/);
    }
  }
  assert.match(migration, /status = 'published'/);
  assert.match(rollback, /where not \(item\.section ->> 'heading' = 'Sources'/);
  assert.match(rollback, /where item\.faq <> /);
  assert.match(migration, /^-- Generated by scripts\/generate-seo-followups-migration\.mjs - do not edit by hand\./);
  assert.match(migration, /Deploy the code that reads links in a guide's paragraphs first/);
  assert.equal((migration.match(/\n  update public\./g) ?? []).length, (rollback.match(/\n  update public\./g) ?? []).length, "every change has its undo");
});

test("the follow-up migration sorts after the one that ran before it, and has a rollback", () => {
  const migrations = readdirSync(fileURLToPath(here("../supabase/migrations"))).filter((name) => name.endsWith(".sql")).sort();
  const mine = migrations.indexOf("20261214120000_seo_aeo_followups.sql");
  const previous = migrations.indexOf("20261208150000_managed_it_landing_page.sql");
  assert.ok(previous >= 0 && mine > previous, "it must run after the managed IT landing migration");
  assert.ok(existsSync(here(`../${ROLLBACK}`)));
});

/* ── The report's status table ──────────────────────────────────────────────── */

const LABELS = [
  "Confirmed and fixed",
  "Confirmed but not fixed",
  "Already resolved",
  "Not reproducible",
  "Requires external access or manual action",
];

test("every item in the report's status table has exactly one of the five labels", () => {
  const path = "../notes/seo-aeo-report-2026-12-13.md";
  assert.ok(existsSync(here(path)), "notes/seo-aeo-report-2026-12-13.md is missing");
  const rows = text(path)
    .split("\n")
    .filter((line) => /^\|\s*\d+\s*\|/.test(line));
  assert.ok(rows.length >= 20, `expected the status table, found ${rows.length} rows`);

  const numbers = [];
  for (const row of rows) {
    const cells = row.split("|").slice(1, -1).map((cell) => cell.trim());
    numbers.push(Number(cells[0]));
    const label = cells.at(-1);
    assert.ok(LABELS.includes(label), `row ${cells[0]} ends with "${label}", which is not one of the five labels`);
    const mentioned = LABELS.filter((candidate) => row.includes(candidate));
    assert.deepEqual(mentioned, [label], `row ${cells[0]} names ${mentioned.length} labels`);
  }
  assert.deepEqual(numbers, numbers.map((_, index) => index + 1), "the rows are numbered 1, 2, 3, … without a gap");
});
