// Unit tests for the wording of the legal documents.
//
//   npm run test:unit
//
// The site publishes no company mailbox: every enquiry goes through the contact form. The Privacy Policy and the
// Cookie Policy in the live database still told people to write to contact@infeara.com, because the live project
// was built from older content and nothing ever updated those rows. A migration brought three paragraphs to the
// wording the code carries. These tests keep that migration, the code and the README from drifting apart.
//
// No build, no server, no Supabase. lib/content/legal.ts has no imports, so it is compiled in memory with the
// project's own TypeScript and loaded from a data: URL. The migration was also rehearsed against the live project
// in a transaction that was rolled back (first run changes three paragraphs and nothing else, second run changes
// none), then applied and read back by hash; these tests cover what a file can promise.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");
/** SQL with its comments removed, so a comment cannot satisfy or break a check. */
const sqlCode = (sql) => sql.replace(/--.*$/gm, "");
const unquote = (literal) => literal.replaceAll("''", "'");

async function load(path) {
  const { outputText } = ts.transpileModule(text(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const { legalDocuments } = await load("../lib/content/legal.ts");

const MIGRATION = "../supabase/migrations/20261129160000_legal_contact_form.sql";
const OLD_MIGRATION = "../supabase/migrations/20261106160000_route_contact_through_form.sql";
const ADDRESS = "contact@infeara.com";

/** Every guarded update in the migration: what it sets, where, and the wording it expects to find. */
function updates() {
  const sql = sqlCode(text(MIGRATION));
  const pattern =
    /update public\.legal_documents\s+set sections = jsonb_set\(sections, '\{(\d+),paragraphs,(\d+)\}', to_jsonb\('((?:[^']|'')*)'::text\)\)\s+where slug = '([\w-]+)'\s+and sections #>> '\{(\d+),paragraphs,(\d+)\}' = '((?:[^']|'')*)';/g;
  return [...sql.matchAll(pattern)].map((m) => ({
    section: Number(m[1]),
    paragraph: Number(m[2]),
    next: unquote(m[3]),
    slug: m[4],
    guardSection: Number(m[5]),
    guardParagraph: Number(m[6]),
    previous: unquote(m[7]),
  }));
}

/** The stretch where two strings differ, with what they share at the start and at the end taken away. */
function difference(a, b) {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return { before: a.slice(start, a.length - end), after: b.slice(start, b.length - end) };
}

test("three guarded updates, each guarded at the very paragraph it sets", () => {
  const found = updates();
  assert.equal(found.length, 3, "the migration has three updates the test can read");
  assert.deepEqual(
    found.map((u) => `${u.slug}/${u.section}/${u.paragraph}`).sort(),
    ["cookies/5/0", "privacy-policy/0/1", "privacy-policy/7/1"],
  );
  for (const u of found) {
    assert.equal(u.guardSection, u.section, `${u.slug}: the guard looks at the section it sets`);
    assert.equal(u.guardParagraph, u.paragraph, `${u.slug}: the guard looks at the paragraph it sets`);
  }
  // Each statement is its own, so a paragraph an editor changed is skipped without stopping the others.
  const sql = sqlCode(text(MIGRATION));
  assert.equal((sql.match(/\bupdate public\.legal_documents\b/g) ?? []).length, 3);
  assert.equal((sql.match(/get diagnostics changed = row_count;/g) ?? []).length, 3);
  assert.equal((sql.match(/skipped := array_append\(skipped,/g) ?? []).length, 3);
  assert.ok(sql.includes("raise notice 'Left as they were (already changed): %'"), "a skipped paragraph is reported, not silent");
});

test("every new paragraph is exactly the wording in lib/content/legal.ts at that position", () => {
  for (const u of updates()) {
    const doc = legalDocuments.find((d) => d.slug === u.slug);
    assert.ok(doc, `${u.slug} is a document in the code`);
    const paragraph = doc.sections[u.section]?.paragraphs[u.paragraph];
    assert.equal(u.next, paragraph, `${u.slug} section ${u.section + 1} paragraph ${u.paragraph + 1} differs from the code`);
  }
});

test("the old wording gave the address, the new wording gives the form, and nothing else changed", () => {
  for (const u of updates()) {
    const where = `${u.slug} section ${u.section + 1} paragraph ${u.paragraph + 1}`;
    assert.equal(u.previous.split(ADDRESS).length - 1, 1, `${where}: the old wording names the address once`);
    assert.ok(!u.next.includes("@"), `${where}: the new wording names no address`);
    assert.ok(u.next.includes("the website contact form"), `${where}: the new wording says where to go`);

    // The two differ in one short stretch, the clause about how to get in touch: the rest of the paragraph is identical.
    const { before, after } = difference(u.previous, u.next);
    assert.ok(before.length <= 60 && after.length <= 60, `${where}: more than the contact clause differs (${before.length} and ${after.length} characters)`);
    assert.ok(before.length > 0 && after.length > 0);
  }
});

test("the migration changes only those paragraphs: one table, one column, no other kind of statement", () => {
  const sql = sqlCode(text(MIGRATION));
  // One statement a person can paste into the dashboard editor as it is.
  assert.equal((sql.match(/\bdo \$\$/g) ?? []).length, 1);
  assert.match(sql.trim(), /^do \$\$[\s\S]*\$\$;$/);

  assert.doesNotMatch(sql, /\b(delete\s+from|insert\s+into|drop\s|truncate|alter\s|create\s|grant\s|revoke\s)/i);
  // The audit trigger stays on: a legal document's change is recorded, as a change made by the system.
  assert.doesNotMatch(sql, /(enable|disable)\s+trigger|set\s+session_replication_role/i);

  assert.deepEqual([...new Set([...sql.matchAll(/\bpublic\.(\w+)/g)].map((m) => m[1]))], ["legal_documents"]);
  assert.deepEqual([...new Set([...sql.matchAll(/\n\s+set (\w+) = /g)].map((m) => m[1]))], ["sections"], "only the sections column is assigned");
  // It stops with a clear message, and changes nothing, if the table is missing.
  assert.match(sql, /if to_regclass\('public\.legal_documents'\) is null then\s+raise exception/);
});

test("no legal document in the code publishes a mailbox", () => {
  for (const doc of legalDocuments) {
    const everything = JSON.stringify(doc);
    assert.ok(!everything.includes(ADDRESS), `${doc.slug} names ${ADDRESS}`);
    assert.doesNotMatch(everything, /[\w.+-]+@[\w-]+(\.[\w-]+)+/, `${doc.slug} contains an email address`);
  }
  // The contact route is the contact form, in every place the documents say how to get in touch.
  const privacy = JSON.stringify(legalDocuments.find((d) => d.slug === "privacy-policy"));
  assert.ok(privacy.includes("through the website contact form"));
});

test("the earlier plain replace is still the record of an older idea, and the README and the note say what replaced it", () => {
  // It was never run in production, and it would leave "can be sent to the website contact form".
  const earlier = sqlCode(text(OLD_MIGRATION));
  assert.match(earlier, /replace\(sections::text, 'contact@infeara\.com', 'the website contact form'\)/);

  const readme = text("../README.md").replace(/\s+/g, " ");
  assert.ok(readme.includes("`20261129160000_legal_contact_form.sql`"), "the README lists the migration");
  assert.match(readme, /never run in production/i, "and says the earlier one was not run");

  const note = text("../notes/supabase-mumbai-migration.md").replace(/\s+/g, " ");
  assert.ok(note.includes("20261129160000_legal_contact_form.sql"), "the note records the fix");
});
