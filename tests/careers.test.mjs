// Unit tests for the Careers module: open roles that are managed in the admin, listed on
// /careers/opportunities, read and applied for on a page of their own.
//
//   npm run test:unit
//
// No build, no server, no Supabase. The TypeScript modules under test are plain files with no app
// imports, so they are compiled in memory with the project's own TypeScript and loaded from a data:
// URL (the same approach as tests/resource-modules.test.mjs). The database rules were also run
// against the live Mumbai project in a transaction that was rolled back (visitors, the three staff
// roles, the closing day, the constraints, the audit trail); these tests keep the files from drifting
// away from what was proven.

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");
/** Source without comments, so a sentence that explains the code is not mistaken for the code. */
const stripComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const code = (path) => stripComments(text(path));
/** SQL with its comments removed, so a comment cannot satisfy or break a check. */
const sqlCode = (sql) => sql.replace(/--.*$/gm, "");

async function load(path) {
  const { outputText } = ts.transpileModule(text(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const careers = await load("../lib/content/careers.ts");
const rules = await load("../lib/admin/career-validation.ts");
const schema = await load("../lib/seo/schema.ts");

const MIGRATION = "../supabase/migrations/20261129120000_careers.sql";
const APPLY = "../supabase/apply/08-careers.sql";
const migration = sqlCode(text(MIGRATION));

/** The column names in the table definition. */
const tableColumns = (() => {
  const start = migration.indexOf("create table if not exists public.job_openings (");
  const block = migration.slice(start, migration.indexOf("\n);", start));
  return [...block.matchAll(/^ {2}(\w+) /gm)].map((m) => m[1]).filter((name) => name !== "constraint");
})();

const role = (overrides = {}) => ({
  slug: "network-engineer",
  title: "Network engineer",
  team: "Infrastructure & network",
  location: "Chennai and client sites",
  remote: false,
  type: "full_time",
  experience: "3 to 5 years",
  summary: "Look after the networks our clients run.",
  description: "First paragraph.\n\nSecond paragraph,\nwith a line break.",
  responsibilities: ["Run the monthly review", "Document every change"],
  requirements: ["Routing and switching", "Clear writing"],
  postedOn: "2026-12-01",
  closesOn: "2026-12-31",
  ...overrides,
});

const jobInput = (r = role(), extra = {}) => ({
  siteUrl: "https://www.infeara.com",
  path: `/careers/opportunities/${r.slug}`,
  title: r.title,
  summary: r.summary,
  paragraphs: careers.descriptionParagraphs(r.description),
  responsibilities: r.responsibilities,
  requirements: r.requirements,
  type: r.type,
  remote: r.remote,
  postedOn: r.postedOn,
  closesOn: r.closesOn,
  organization: { name: "Infeara Technologies", city: "Chennai", region: "Tamil Nadu" },
  ...extra,
});

/* ── The model ─────────────────────────────────────────────────────────────── */

test("nothing is invented: the roles that ship in code are none", () => {
  assert.deepEqual(careers.openRoles, []);
  assert.match(code("../lib/content/careers.ts"), /export const openRoles: Role\[\] = \[\];/);
});

test("the employment types are the four the table allows, each with a label", () => {
  const allowed = migration.match(/employment_type in \(([^)]*)\)/)[1].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
  assert.deepEqual([...careers.employmentTypes], allowed);
  for (const type of allowed) {
    assert.ok(careers.employmentTypeLabel[type], `${type} has a label`);
    assert.equal(careers.isEmploymentType(type), true);
  }
  assert.equal(careers.isEmploymentType("freelance"), false);
  assert.equal(careers.isEmploymentType(undefined), false);
  assert.deepEqual(rules.cleanEmploymentType("contract"), "contract");
  assert.equal(rules.cleanEmploymentType("freelance"), null);
});

test("the description is read as paragraphs: a blank line starts one, a single break stays inside", () => {
  assert.deepEqual(careers.descriptionParagraphs("One.\n\nTwo,\nstill two.\n\n\n\nThree."), ["One.", "Two,\nstill two.", "Three."]);
  // Text from a browser form arrives with Windows line breaks; a line that holds only spaces is blank too.
  assert.deepEqual(careers.descriptionParagraphs("One.\r\n\r\nTwo.\r\n  \r\nThree."), ["One.", "Two.", "Three."]);
  assert.deepEqual(careers.descriptionParagraphs(""), []);
  assert.deepEqual(careers.descriptionParagraphs("  \n \n  "), []);
});

test("the location says remote once, and only when the role is remote", () => {
  assert.equal(careers.locationLabel({ location: "Chennai", remote: false }), "Chennai");
  assert.equal(careers.locationLabel({ location: "Chennai", remote: true }), "Chennai (remote)");
  assert.equal(careers.locationLabel({ location: "Remote, India", remote: true }), "Remote, India");
  assert.equal(careers.locationLabel({ location: "Fully REMOTE", remote: true }), "Fully REMOTE");
});

test("a long summary is cut at a word and says so, and a short one is left alone", () => {
  assert.equal(careers.trimToWords("Short and sweet.", 155), "Short and sweet.");
  const long = "word ".repeat(80);
  const cut = careers.trimToWords(long, 155);
  assert.ok(cut.length <= 155, `${cut.length} characters`);
  assert.ok(cut.endsWith("…"));
  assert.ok(!/\s…$/.test(cut), "no space before the ellipsis");
  assert.ok(!/wor…$/.test(cut), "cut at a word, not inside one");
  // One word that is longer than the budget is cut where it must be.
  assert.ok(careers.trimToWords("x".repeat(400), 155).length <= 155);
  assert.equal(careers.SEARCH_DESCRIPTION_FALLBACK, 155);
});

test("a day is shown as the India day it is, whatever the reader's time zone", () => {
  assert.equal(careers.dayLabel("2026-12-01"), "1 Dec 2026");
  assert.equal(careers.dayLabel("2026-01-31"), "31 Jan 2026");
  assert.equal(careers.dayLabel("not a day"), "not a day");
});

test("a role's address, and the topic its applications arrive under", () => {
  assert.equal(careers.rolePath("network-engineer"), "/careers/opportunities/network-engineer");
  assert.equal(careers.applicationTopic("Network engineer"), "Careers — Network engineer");
});

test("the longest title still fits the 120 characters a lead's topic keeps", () => {
  assert.equal(careers.MAX_ROLE_TITLE, rules.LIMITS.title);
  assert.ok(careers.applicationTopic("x".repeat(careers.MAX_ROLE_TITLE)).length <= 120);
  // ...and that is the number /api/contact really keeps.
  assert.match(code("../app/api/contact/route.ts"), /clean\(payload\.interest, 120\)/);
});

/* ── The form's rules ──────────────────────────────────────────────────────── */

test("the form's limits are the table's limits", () => {
  const between = (column) => migration.match(new RegExp(`char_length\\(btrim\\(${column}\\)\\) between (\\d+) and (\\d+)`)).slice(1).map(Number);
  assert.deepEqual(between("title"), [rules.LIMITS.titleMin, rules.LIMITS.title]);
  assert.deepEqual(between("team"), [1, rules.LIMITS.team]);
  assert.deepEqual(between("location"), [1, rules.LIMITS.location]);
  assert.deepEqual(between("summary"), [1, rules.LIMITS.summary]);
  assert.equal(Number(migration.match(/char_length\(experience\) <= (\d+)/)[1]), rules.LIMITS.experience);
  assert.equal(Number(migration.match(/char_length\(description\) <= (\d+)/)[1]), rules.LIMITS.description);
  const cardinalities = [...migration.matchAll(/cardinality\(\w+\) <= (\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(cardinalities, [rules.LIMITS.listItems, rules.LIMITS.listItems], "both lists");
  // A whole list is limited by the table to 6000 characters: 30 lines of 300 would be 9000, so the table
  // is the tighter rule and a full list of long lines is refused by it, not silently cut.
  assert.equal(Number(migration.match(/char_length\(array_to_string\(responsibilities[^)]*\)\) <= (\d+)/)[1]), 6000);
});

test("a closing day is empty or a real calendar day", () => {
  assert.deepEqual(rules.parseClosingDate(""), { ok: true, value: null });
  assert.deepEqual(rules.parseClosingDate("   "), { ok: true, value: null });
  assert.deepEqual(rules.parseClosingDate("2026-12-31"), { ok: true, value: "2026-12-31" });
  assert.deepEqual(rules.parseClosingDate("2028-02-29"), { ok: true, value: "2028-02-29" }, "a leap day in a leap year");
  for (const bad of ["2026-02-29", "2026-02-31", "2026-13-01", "2026-00-10", "2026-12-00", "31/12/2026", "2026-1-5", "tomorrow", "2026-12-31T10:00"]) {
    const result = rules.parseClosingDate(bad);
    assert.equal(result.ok, false, `${bad} should be refused`);
    assert.match(result.error, /closing date/);
  }
});

const draft = (overrides = {}) => ({
  title: "Network engineer",
  team: "Infrastructure & network",
  location: "Chennai",
  experience: "3 to 5 years",
  summary: "Look after the networks our clients run.",
  description: "The full description.",
  responsibilities: ["One"],
  requirements: ["Two"],
  type: "full_time",
  status: "published",
  ...overrides,
});

test("a complete role passes, and each missing or oversized field says what to fix", () => {
  assert.equal(rules.roleProblem(draft()), null);
  assert.equal(rules.roleProblem(draft({ experience: "", responsibilities: [], requirements: [] })), null, "experience and the lists are optional");

  const cases = [
    [{ title: "" }, /title/],
    [{ title: "ab" }, /title of at least 3/],
    [{ title: "x".repeat(101) }, /title can be up to 100/],
    [{ team: "" }, /team/],
    [{ team: "x".repeat(61) }, /team can be up to 60/],
    [{ location: "" }, /where the role is based/],
    [{ location: "x".repeat(121) }, /location can be up to 120/],
    [{ type: "freelance" }, /type of employment/],
    [{ type: "" }, /type of employment/],
    [{ experience: "x".repeat(81) }, /Experience can be up to 80/],
    [{ summary: "" }, /summary/],
    [{ summary: "x".repeat(401) }, /summary can be up to 400/],
    [{ description: "x".repeat(12001) }, /description can be up to 12000/],
    [{ responsibilities: Array(31).fill("x") }, /Responsibilities: at most 30/],
    [{ requirements: ["x".repeat(301)] }, /Requirements: each line can be up to 300/],
  ];
  for (const [overrides, pattern] of cases) {
    const problem = rules.roleProblem(draft(overrides));
    assert.ok(problem, `${JSON.stringify(overrides).slice(0, 60)} should be refused`);
    assert.match(problem, pattern);
  }
  // The edges themselves are fine.
  assert.equal(rules.roleProblem(draft({ title: "abc" })), null);
  assert.equal(rules.roleProblem(draft({ title: "x".repeat(100), summary: "y".repeat(400), description: "z".repeat(12000) })), null);
  assert.equal(rules.roleProblem(draft({ responsibilities: Array(30).fill("x".repeat(300)) })), null, "the form's limits alone; the table's 6000 is the tighter rule");
});

test("a draft can be half-written; a published role needs its full description", () => {
  assert.equal(rules.roleProblem(draft({ status: "draft", description: "" })), null);
  assert.equal(rules.roleProblem(draft({ status: "archived", description: "" })), null);
  assert.match(rules.roleProblem(draft({ status: "published", description: "" })), /full description before publishing/);
  assert.match(rules.roleProblem(draft({ status: "published", description: "  \n  " })), /full description before publishing/);
});

test("a role is closed the day after its last day, not on it", () => {
  assert.equal(rules.roleIsClosed(null, "2026-12-31"), false, "no closing day: open until taken down");
  assert.equal(rules.roleIsClosed("2026-12-31", "2026-12-30"), false);
  assert.equal(rules.roleIsClosed("2026-12-31", "2026-12-31"), false, "still open through its last day");
  assert.equal(rules.roleIsClosed("2026-12-31", "2027-01-01"), true);
  assert.equal(rules.roleIsClosed("2026-12-31", "2027-12-31"), true);
});

/* ── What search engines are told ──────────────────────────────────────────── */

test("a role's structured data is a JobPosting with the facts the page shows, and nothing else", () => {
  const data = schema.jobPostingSchema(jobInput());
  assert.equal(data["@context"], "https://schema.org");
  assert.equal(data["@type"], "JobPosting");
  assert.equal(data.title, "Network engineer");
  assert.equal(data.url, "https://www.infeara.com/careers/opportunities/network-engineer");
  assert.equal(data.datePosted, "2026-12-01T00:00:00+05:30", "the India day, with the offset written down");
  assert.equal(data.validThrough, "2026-12-31T23:59:59+05:30", "open through the whole of its last day");
  assert.equal(data.employmentType, "FULL_TIME");
  assert.equal(data.directApply, true);
  assert.deepEqual(data.hiringOrganization, {
    "@type": "Organization",
    name: "Infeara Technologies",
    url: "https://www.infeara.com/",
    logo: "https://www.infeara.com/brand/infeara-logo.png",
  });
  // The place is the base city and region, with no street: the company has no office to name.
  assert.deepEqual(data.jobLocation, {
    "@type": "Place",
    address: { "@type": "PostalAddress", addressLocality: "Chennai", addressRegion: "Tamil Nadu", addressCountry: "IN" },
  });
  assert.equal(data.jobLocationType, undefined);
  assert.equal(data.applicantLocationRequirements, undefined);
  for (const invented of ["baseSalary", "salaryCurrency", "jobBenefits", "benefits", "incentiveCompensation", "experienceRequirements"]) {
    assert.equal(data[invented], undefined, `${invented} is never made up`);
  }
});

test("each employment type maps to schema.org's name for it", () => {
  const names = Object.fromEntries(careers.employmentTypes.map((type) => [type, schema.jobPostingSchema(jobInput(role({ type }))).employmentType]));
  assert.deepEqual(names, { full_time: "FULL_TIME", part_time: "PART_TIME", contract: "CONTRACTOR", internship: "INTERN" });
});

test("a fully remote role says so and is open to India; any other role carries the base city", () => {
  const remote = schema.jobPostingSchema(jobInput(role({ remote: true })));
  assert.equal(remote.jobLocationType, "TELECOMMUTE");
  assert.deepEqual(remote.applicantLocationRequirements, { "@type": "Country", name: "India" });
  assert.equal(remote.jobLocation, undefined, "a remote role names no place");

  const onsite = schema.jobPostingSchema(jobInput(role({ remote: false })));
  assert.equal(onsite.jobLocationType, undefined);
  assert.equal(onsite.jobLocation.address.addressLocality, "Chennai");
});

test("a role with no closing day or posting day leaves those fields out", () => {
  const data = schema.jobPostingSchema(jobInput(role({ closesOn: null, postedOn: null })));
  assert.equal("validThrough" in data, false);
  assert.equal("datePosted" in data, false);
});

test("the description is HTML built from plain text: paragraphs, lists, and every typed character escaped", () => {
  const hostile = role({
    summary: "Summary with <b>tags</b> & an ampersand",
    description: "Para one has <script>alert(1)</script>.\n\nPara two,\nwith a break.",
    responsibilities: ["Fix <things> & stuff"],
    requirements: ["Know \"quotes\""],
  });
  const html = schema.jobPostingSchema(jobInput(hostile)).description;
  assert.ok(html.startsWith("<p>Summary with &lt;b&gt;tags&lt;/b&gt; &amp; an ampersand</p>"), "the summary opens it");
  assert.ok(html.includes("<p>Para one has &lt;script&gt;alert(1)&lt;/script&gt;.</p>"));
  assert.ok(html.includes("<p>Para two,<br>with a break.</p>"), "a single line break becomes <br>");
  assert.ok(html.includes("<p><strong>Responsibilities</strong></p><ul><li>Fix &lt;things&gt; &amp; stuff</li></ul>"));
  assert.ok(html.includes("<p><strong>Requirements</strong></p><ul><li>Know \"quotes\"</li></ul>"));
  assert.doesNotMatch(html, /<script|<b>/, "no tag the editor typed survives");
  // On top of that, the page writes the JSON with every "<" escaped, so a title cannot close the tag.
  const wire = schema.serializeJsonLd(schema.jobPostingSchema(jobInput(role({ title: "</script><script>alert(1)" }))));
  assert.doesNotMatch(wire, /<\/script>|<script>/);
  assert.equal(JSON.parse(wire).title, "</script><script>alert(1)", "and it reads back as typed");
});

test("empty lists add no empty headings", () => {
  const html = schema.jobPostingSchema(jobInput(role({ responsibilities: [], requirements: [] }))).description;
  assert.doesNotMatch(html, /Responsibilities|Requirements|<ul>/);
});

/* ── The database script ───────────────────────────────────────────────────── */

test("it creates one table, only if it is missing, with row-level security on", () => {
  const created = [...migration.matchAll(/create table (?:if not exists )?public\.(\w+)/g)];
  assert.deepEqual(created.map((m) => m[1]), ["job_openings"]);
  assert.match(migration, /create table if not exists public\.job_openings/);
  assert.match(migration, /alter table public\.job_openings enable row level security/);
});

test("it starts empty: no role is added by the script", () => {
  assert.doesNotMatch(migration, /\binsert\s+into\s+public\.job_openings\b/i);
  assert.doesNotMatch(text(MIGRATION), /insert\s+into\s+public\.job_openings/i, "not even in a comment's example");
});

test("visitors see a role only when it is published, live, and not past its closing day in India", () => {
  const policy = migration.slice(migration.indexOf("create policy job_openings_public_read"), migration.indexOf("drop policy if exists job_openings_staff_read"));
  assert.match(policy, /for select to anon, authenticated/);
  assert.match(policy, /status = 'published'/);
  assert.match(policy, /published_at is null or published_at <= now\(\)/);
  assert.match(policy, /closes_on is null or closes_on >= \(now\(\) at time zone 'Asia\/Kolkata'\)::date/);
});

test("staff policies: any staff member reads and updates, only editors create and delete", () => {
  assert.match(migration, /for select to authenticated using \(public\.is_staff\(\)\)/);
  assert.match(migration, /for insert to authenticated with check \(public\.can_edit\(\)\)/);
  assert.match(migration, /for update to authenticated using \(public\.is_staff\(\)\) with check \(public\.is_staff\(\)\)/);
  assert.match(migration, /for delete to authenticated using \(public\.can_edit\(\)\)/);
  assert.equal([...migration.matchAll(/create policy job_openings_/g)].length, 5);
});

test("visitors can read and nothing else, and whatever the project hands out by default is taken back first", () => {
  const revoke = migration.indexOf("revoke all on public.job_openings from anon, authenticated;");
  const grantAnon = migration.indexOf("grant select on public.job_openings to anon;");
  assert.ok(revoke > 0, "the default privileges are revoked");
  assert.ok(revoke < grantAnon, "revoke first, then grant exactly what is used");
  assert.match(migration, /grant select, insert, update, delete on public\.job_openings to authenticated;/);
  assert.match(migration, /grant select, insert, update, delete on public\.job_openings to service_role;/);
  assert.doesNotMatch(migration, /grant[^;]*\b(insert|update|delete|truncate|all)\b[^;]*to anon/i);
  assert.doesNotMatch(migration, /revoke[^;]*service_role/i, "the service key keeps what it has");
});

test("an SEO manager may change the SEO title and description here and nothing else, and every other table keeps its line", () => {
  assert.match(migration, /when 'job_openings' then array\['seo_title', 'seo_description', 'updated_at', 'updated_by'\]/);
  assert.match(migration, /select public\.attach_content_triggers\('job_openings'\);/);
  // The function is replaced as a whole, so no earlier table may drop out of it.
  for (const table of ["services", "industries", "insights", "legal_documents", "sub_services", "blog_posts", "case_studies", "white_papers"]) {
    assert.match(migration, new RegExp(`when '${table}' then array\\['seo_title', 'seo_description', 'updated_at', 'updated_by'\\]`), `${table} dropped from the SEO guard`);
  }
  assert.match(migration, /when 'faq_groups' then array\['updated_at', 'updated_by'\]/);
  assert.match(migration, /else array\['updated_at', 'updated_by'\]/);
});

test("the data rules are enforced by the database as well as by the screens", () => {
  assert.match(migration, /check \(slug ~ '\^\[a-z0-9\]\+\(-\[a-z0-9\]\+\)\*\$' and char_length\(slug\) <= 80\)/);
  assert.match(migration, /constraint job_openings_published_has_a_description\s+check \(status <> 'published' or nullif\(btrim\(description\), ''\) is not null\)/);
  assert.match(migration, /slug text not null unique/);
});

test("it never deletes, truncates or alters anything that already exists", () => {
  assert.doesNotMatch(migration, /\bdrop\s+(table|column|function|trigger|schema)\b/i);
  assert.doesNotMatch(migration, /\btruncate\b|\bdelete\s+from\b/i);
  assert.doesNotMatch(
    migration,
    /alter table public\.(services|industries|insights|legal_documents|faq_groups|leads|profiles|media|audit_log|sub_services|blog_posts|case_studies|white_papers)\b/i,
    "it must not touch an existing table",
  );
  for (const match of migration.matchAll(/drop policy if exists (\S+) on (\S+)/g)) {
    assert.match(match[1], /^job_openings_/, `drops a policy it does not own: ${match[1]}`);
    assert.equal(match[2].replace(/;$/, ""), "public.job_openings");
  }
});

test("the paste-ready file is exactly the script, wrapped as one statement, and it is committed", () => {
  const wrapper = text(APPLY);
  assert.match(wrapper, /^-- open roles, managed under Careers in the admin - generated from supabase\/migrations\/20261129120000_careers\.sql by scripts\/make-apply-blobs\.mjs\./);
  const blob = wrapper.match(/decode\('([A-Za-z0-9+/=]+)', 'base64'\)/)[1];
  const withoutTransactionLines = (sql) => sql.replace(/^[ \t]*(?:begin|commit)[ \t]*;[ \t]*(?:\r?\n|$)/gim, "");
  assert.equal(Buffer.from(blob, "base64").toString("utf8"), withoutTransactionLines(text(MIGRATION)), "run: node scripts/make-apply-blobs.mjs");
  assert.match(text("../.gitignore"), /^!supabase\/apply\/08-careers\.sql$/m);
  assert.match(text("../scripts/make-apply-blobs.mjs"), /supabase\/apply\/08-careers\.sql/);
  assert.match(text("../components/admin/CareersSchemaNotice.tsx"), /supabase\/apply\/08-careers\.sql/);
  assert.ok(existsSync(here(APPLY)));
});

test("the columns the site and the admin read all exist in the table", () => {
  assert.ok(tableColumns.length >= 20, `found the table's columns: ${tableColumns.join(",")}`);
  const named = (source, pattern) => source.match(pattern)[1].split(",");
  const sources = {
    "the public read": named(text("../lib/content/queries.ts"), /const JOB_COLUMNS =\s*"([^"]+)"/),
    "the admin list": named(text("../app/admin/(dashboard)/careers/page.tsx"), /columns: "([^"]+)"/),
    "the admin editor": named(text("../app/admin/(dashboard)/careers/[id]/page.tsx"), /const COLUMNS =\s*"([^"]+)"/),
  };
  for (const [what, columns] of Object.entries(sources)) {
    for (const column of columns) assert.ok(tableColumns.includes(column), `${what} reads ${column}, which the table does not have`);
  }
  // The action writes only columns that exist, too.
  const action = code("../lib/admin/career-actions.ts");
  const payload = action.slice(action.indexOf("const payload = {"), action.indexOf("const result = await commit(id, id ? payload"));
  for (const key of [...payload.matchAll(/^\s{4}(\w+):/gm)].map((m) => m[1])) {
    assert.ok(tableColumns.includes(key), `the save writes ${key}, which the table does not have`);
  }
});

/* ── The admin screens ─────────────────────────────────────────────────────── */

const LIST = "../app/admin/(dashboard)/careers/page.tsx";
const EDITOR = "../app/admin/(dashboard)/careers/[id]/page.tsx";

test("Careers has a list and an editor, a way into both from the side menu, and a place in the audit log", () => {
  assert.ok(existsSync(here(LIST)), "list");
  assert.ok(existsSync(here(EDITOR)), "editor");
  assert.match(text("../components/admin/AdminNav.tsx"), /href: "\/admin\/careers", label: "Careers"/);
  assert.match(text("../app/admin/(dashboard)/audit/page.tsx"), /"job_openings"/);
});

test("the list searches, filters and pages through the shared helpers, and never shows the database's wording", () => {
  const page = code(LIST);
  assert.match(page, /fetchListPage</);
  assert.match(page, /<ListToolbar/);
  assert.match(page, /<Pager/);
  assert.match(page, /<ResourceTable/);
  assert.match(page, /<ListError \/>/, "a failed read says so in fixed words");
  assert.match(page, /parseListParams\(raw/, "the address is cleaned before it reaches a query");
  assert.match(page, /searchColumns: \[/);
  assert.match(page, /table: "job_openings"/);
  assert.match(page, /await requireStaff\(\)/);
  assert.match(page, /export const dynamic = "force-dynamic"/);
  assert.match(page, /if \(isMissingSchema\(error\)\) return <CareersSchemaNotice \/>/);
  assert.doesNotMatch(page, /error\.message/);
  assert.doesNotMatch(page, /\.limit\(|\.range\(|\.order\(/, "paging and order belong to the shared query");
});

test("the list links to the applications, shows when a role has closed, and only editors see the New button", () => {
  const page = code(LIST);
  assert.match(page, /href="\/admin\/leads\?q=Careers"/, "applications are leads whose topic starts with Careers");
  assert.match(page, /roleIsClosed\(row\.closes_on, today\)/);
  assert.match(page, /canEdit\(user\) \?/);
  // The shared search keeps letters, digits, spaces, hyphens and dots, so "Careers" is a search it understands.
  assert.match("Careers", /^[A-Za-z0-9 .-]+$/);
});

test("every server action signs the person in and checks their role before it reads the form", () => {
  const source = text("../lib/admin/career-actions.ts");
  assert.match(source, /^"use server";/);
  assert.doesNotMatch(source, /^export (const|let|var|class|function)\b/m, "a use-server file may export async functions only");

  const bodies = source.split(/^export async function /m).slice(1);
  assert.equal(bodies.length, 2, "save and delete");
  for (const body of bodies) {
    const name = body.match(/^(\w+)/)[1];
    const guard = body.search(/await require(Staff|Editor)\(\)/);
    assert.ok(guard >= 0, `${name} never checks who is asking`);
    for (const touch of ["formData.get", "formData.getAll", "str(formData", "createClient()", "optional(formData", "linesField(formData"]) {
      const at = body.indexOf(touch);
      if (at >= 0) assert.ok(guard < at, `${name} reads ${touch} before the guard`);
    }
  }
  const remove = bodies.find((body) => body.startsWith("deleteRole"));
  assert.match(remove, /await requireEditor\(\)/, "only editors delete");
});

test("an SEO manager's save touches the SEO fields only, and cannot create", () => {
  const body = text("../lib/admin/career-actions.ts").split(/^export async function /m).find((b) => b.startsWith("saveRole"));
  assert.match(body, /if \(!id && seoOnly\) return \{ error: "Your role cannot create roles\." \}/);
  assert.match(body, /if \(seoOnly\) \{\n {4}const result = await commit\(id, seoFields\(formData\), rolePaths\(slug\)\)/);
  assert.match(body, /redirect\("\/admin\/careers\?saved=updated"\);\n {2}\}/);
  assert.ok(body.indexOf("if (seoOnly) {") < body.indexOf("await requireEditor()"), "the SEO branch returns before the editor-only code");
});

test("a save checks the slug, the closing day and the rules before it writes, and never changes a slug", () => {
  const source = code("../lib/admin/career-actions.ts");
  const save = source.slice(source.indexOf("export async function saveRole"), source.indexOf("export async function deleteRole"));
  const order = ["SLUG_PATTERN.test(slug)", "parseClosingDate(", "roleProblem(draft)", "const payload = {", "await commit(id, id ? payload"];
  let last = -1;
  for (const step of order) {
    const at = save.indexOf(step);
    assert.ok(at > last, `${step} is missing or out of order`);
    last = at;
  }
  assert.match(save, /id \? payload : \{ \.\.\.payload, slug \}/, "the slug is written on create only");
  assert.match(save, /formData\.get\("remote"\) === "on"/, "remote is a ticked box, never a guess");
  // A role published without a date is dated now.
  assert.match(save, /state\.status === "published" && !state\.published_at/);
});

test("a save and a delete refresh every page the role shows on", () => {
  const source = code("../lib/admin/career-actions.ts");
  assert.match(source, /\["\/careers", "\/careers\/opportunities", \.\.\.\(slug \? \[rolePath\(slug\)\] : \[\]\), "\/sitemap\.xml"\]/);
  assert.equal((source.match(/refresh\(/g) ?? []).length, 3, "the definition, a save and a delete");
});

test("the database's one new rule has plain wording", () => {
  assert.match(code("../lib/admin/errors.ts"), /job_openings_published_has_a_description"\)\) return "Add the full description before publishing this role\."/);
});

test("every field the save reads is a field the editor shows", () => {
  const action = code("../lib/admin/career-actions.ts");
  const read = new Set([
    ...[...action.matchAll(/(?:str|optional|num|linesField)\(formData, "(\w+)"/g)].map((m) => m[1]),
    ...[...action.matchAll(/formData\.get\("(\w+)"\)/g)].map((m) => m[1]),
    // publishState() in lib/admin/forms.ts reads these two.
    "status",
    "published_at",
  ]);
  assert.ok(read.size >= 15, `found the fields the save reads: ${[...read].join(",")}`);

  const shown = ["../app/admin/(dashboard)/careers/[id]/page.tsx", "../components/admin/Field.tsx", "../components/admin/SeoPanel.tsx"].map(text).join("\n");
  for (const name of read) {
    assert.match(shown, new RegExp(`name="${name}"`), `the save reads "${name}", which no input in the editor is called`);
  }
});

test("the editor locks the slug after creation, gives an SEO manager the search panel only, and offers delete to editors", () => {
  const page = code(EDITOR);
  assert.match(page, /<input type="hidden" name="id" value=\{isNew \? "" : row\.id\} \/>/);
  assert.match(page, /\{!isNew \? <input type="hidden" name="slug" value=\{row\.slug\} \/> : null\}/);
  assert.match(page, /<ReadOnlyField label="Slug"/);
  assert.match(page, /\{editable \? \(\s*<>\s*<Panel title="Role details"/, "the role's own fields are for editors");
  assert.match(page, /<SeoPanel[\s\S]*editable=\{editable\}/, "the search panel is for everyone, read-only for none");
  assert.match(page, /\{!isNew && editable \? \(\s*<form action=\{deleteRole\}/);
  assert.match(page, /await requireStaff\(\)/);
  assert.match(page, /export const dynamic = "force-dynamic"/);
  assert.match(page, /if \(isMissingSchema\(error\)\) return <CareersSchemaNotice \/>/);
  assert.doesNotMatch(page, /error\.message/);
});

/* ── The public pages ──────────────────────────────────────────────────────── */

test("the list of roles comes from the database, links each role to its page, and offers View role and Apply", () => {
  const page = code("../app/careers/opportunities/page.tsx");
  assert.match(page, /const roles = await listOpenRoles\(\)/);
  assert.doesNotMatch(page, /\bopenRoles\b/, "the code list is no longer what the page reads");
  assert.match(page, /export const revalidate = 300/);
  assert.match(page, /<Link href=\{rolePath\(role\.slug\)\}[^>]*>\s*\{role\.title\}/, "the title links to the role's page");
  assert.match(page, /View role/);
  assert.match(page, /href=\{`\$\{rolePath\(role\.slug\)\}#apply`\}/, "Apply goes straight to the form on the role's page");
  assert.match(page, /<ApplicationForm roles=\{roles\} \/>/);
  // The empty state stays honest.
  assert.match(page, /No open roles today\. Share your interest\./);
  assert.match(page, /We do not have a published vacancy at this time/);
});

test("the list's structured data points at each role's page; the JobPosting is on the page itself", () => {
  const page = code("../app/careers/opportunities/page.tsx");
  assert.match(page, /"@type": "ItemList"/);
  assert.match(page, /url: `\$\{SITE_URL\}\$\{rolePath\(role\.slug\)\}`/);
  assert.doesNotMatch(page, /JobPosting/);
  assert.match(page, /\{roles\.length > 0 \? <JsonLd data=\{roleListSchema\(roles\)\} \/> : null\}/, "no empty list is published");
});

test("each role has a page that is built, cached, searchable and a 404 when the role is gone", () => {
  const page = code("../app/careers/opportunities/[slug]/page.tsx");
  assert.match(page, /export const revalidate = 300/);
  assert.match(page, /export async function generateStaticParams\(\)/);
  assert.match(page, /params: Promise<\{ slug: string \}>/);
  assert.match(page, /const role = await getOpenRole\(slug\);\n {2}if \(!role\) notFound\(\);/);
  assert.match(page, /pageMetadata\(\{\s*title: role\.seo\.title,\s*description: role\.seo\.description,\s*path: rolePath\(role\.slug\)/);
  assert.doesNotMatch(page, /noIndex/, "an open role is meant to be found");
  assert.match(page, /<JsonLd\s+data=\{jobPostingSchema\(/);
  assert.match(page, /<JsonLd data=\{breadcrumbSchema\(crumbs\)\} \/>/);
  assert.match(page, /\{ label: role\.title, href: rolePath\(role\.slug\) \}/);
});

test("a role's page shows what the editor wrote, and nothing the editor did not", () => {
  const page = code("../app/careers/opportunities/[slug]/page.tsx");
  for (const shown of ["role.title", "role.summary", "role.responsibilities", "role.requirements", "paragraphs.map", "facts.map"]) {
    assert.ok(page.includes(shown), `${shown} is shown`);
  }
  // The description is rendered as text by React, never as HTML.
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  assert.match(page, /whitespace-pre-line/, "a single line break in the description stays a line break");
  // No pay, perks or promises that are not in the table.
  assert.doesNotMatch(page, /salary|benefit|perk|stipend|compensation/i);
});

test("Apply on a role's page jumps to the form with that role already chosen", () => {
  const page = code("../app/careers/opportunities/[slug]/page.tsx");
  assert.match(page, /<Link href="#apply"/);
  assert.match(page, /<section id="apply"/);
  assert.match(page, /<ApplicationForm roles=\{formRoles\} defaultRole=\{role\.title\} \/>/);
  assert.match(page, /const formRoles = roles\.some\(\(item\) => item\.slug === role\.slug\) \? roles : \[role, \.\.\.roles\]/, "the chosen role is always in the menu");
});

test("the application form reads its roles from the page and sends them to Leads as Careers — <title>", () => {
  const form = code("../components/site/ApplicationForm.tsx");
  assert.doesNotMatch(form, /\bopenRoles\b/);
  assert.match(form, /roles\?: readonly \{ slug: string; title: string \}\[\]/);
  assert.match(form, /interest: role \? applicationTopic\(role\) : "Careers"/);
  assert.match(form, /defaultValue=\{defaultRole \?\? ""\}/);
  assert.match(form, /<option value="">Speculative application<\/option>/, "a speculative application stays possible");
  assert.match(form, /We do not accept attachments through this form/);
});

test("the careers page counts the roles the database holds, and the sitemap lists their pages", () => {
  const landing = code("../app/careers/page.tsx");
  assert.match(landing, /const roles = await listOpenRoles\(\)/);
  assert.doesNotMatch(landing, /\bopenRoles\b/);
  const sitemap = code("../app/sitemap.ts");
  assert.match(sitemap, /listOpenRoles\(\),\n {2}\]\);/);
  assert.match(sitemap, /url: `\$\{SITE_URL\}\$\{rolePath\(role\.slug\)\}`/);
  assert.match(sitemap, /\.\.\.roleRoutes,/);
  // The posted day is not the last-changed day, so a role's entry carries no date (tests/indexing.test.mjs
  // allows dates for exactly insights, blog posts and white papers).
  const entry = sitemap.slice(sitemap.indexOf("const roleRoutes"), sitemap.indexOf("const legalRoutes"));
  assert.doesNotMatch(entry, /publishedDay|lastModified|new Date/);
});

test("a role with no search title of its own gets its title cut to the room the title budget leaves", async () => {
  const limits = await load("../lib/seo/limits.ts");
  const longTitle = "Senior site reliability engineer for regulated manufacturing and healthcare estates in India";
  assert.ok(longTitle.length <= rules.LIMITS.title, "a legal role title");
  const fallback = careers.trimToWords(longTitle, limits.TITLE_ROOM);
  assert.ok(fallback.length <= limits.TITLE_ROOM, `${fallback.length} characters`);
  assert.ok(fallback.length + limits.SITE_TITLE_SUFFIX.length <= limits.TITLE_MAX, "with the site name added, still within the budget");
  assert.equal(careers.trimToWords("Network engineer", limits.TITLE_ROOM), "Network engineer", "a short title is left alone");

  const queries = code("../lib/content/queries.ts");
  assert.match(queries, /title: row\.seo_title \|\| trimToWords\(row\.title, TITLE_ROOM\),/, "the fallback is trimmed; a title the editor typed is used as typed");
  assert.match(queries, /import \{ TITLE_ROOM \} from "@\/lib\/seo\/limits";/);
});

test("the site falls back to no roles, never to made-up ones, and leaves the dates to the database", () => {
  const index = code("../lib/content/index.ts");
  assert.match(index, /import \{ openRoles as codeOpenRoles, type Role \} from "\.\/careers"/);
  assert.match(index, /export async function listOpenRoles\(\): Promise<Role\[\]> \{\s*const result = await dbRoles\(\);\s*if \(result\.ok\) return result\.data;\s*return codeOpenRoles;/);
  const queries = code("../lib/content/queries.ts");
  const reads = queries.slice(queries.indexOf("export async function dbRoles"));
  assert.match(reads, /\.from\("job_openings"\)/);
  assert.equal((reads.match(/\.eq\("status", "published"\)/g) ?? []).length, 2);
  assert.doesNotMatch(reads, /closes_on|published_at <=|\.lte\(|\.gte\(/, "the closing day is the database's rule, not a second copy of it");
  assert.match(reads, /\.order\("sort_order"\)\s*\.order\("published_at", \{ ascending: false, nullsFirst: false \}\)/);
});

test("no page offers the old hard-coded list any more", () => {
  const root = fileURLToPath(here("..")); // ends with a slash
  const offenders = [];
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      if (["node_modules", ".next", ".git", "tests"].includes(name)) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(name) && /\bopenRoles\b/.test(stripComments(readFileSync(full, "utf8")))) offenders.push(full.slice(root.length));
    }
  })(root);
  // Only the model (which defines the empty fallback) and the content layer (which falls back to it) may name it.
  assert.deepEqual(offenders.sort(), ["lib/content/careers.ts", "lib/content/index.ts"]);
});
