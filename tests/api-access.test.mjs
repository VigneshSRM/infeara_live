// Unit tests for what the browser's two Supabase roles may do: anon (every visitor, the key ships in the page) and
// authenticated (a signed-in staff member). They pin 20261204200000_close_unused_api_access.sql, its rollback and its
// paste-ready copy, and the code that depends on the narrow grants.
//
//   npm run test:unit
//
// No database, no network. The statements were rehearsed on the live Mumbai project in a transaction that was rolled
// back, as an anonymous visitor and as the signed-in super admin, before and after, and then applied. These tests keep
// the files, and everything added after them, from drifting back:
//
//   * on 3 December 2026 every table gave anon and authenticated every privilege (TRUNCATE, TRIGGER and REFERENCES
//     included), anon could write to all of them, and every function in public could be called by anyone through
//     /rest/v1/rpc, including attach_content_triggers(target text), which drops and re-creates triggers on whatever
//     public table it is given. Row-level security kept the rows safe; these are the privileges nothing used.
//   * the repo said it had closed those (20261109120000_grant_data_api_access.sql), but that file only adds grants, and
//     "where a project still auto-exposes tables these statements are no-ops". Mumbai auto-exposes.

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");
/** SQL without its comments, so a sentence that explains a statement is not mistaken for it. */
const sqlCode = (sql) => sql.replace(/--.*$/gm, "");
/** The statements of a script that has no function bodies or DO blocks: split on semicolons, whitespace collapsed. */
const statements = (sql) =>
  sqlCode(sql)
    .split(";")
    .map((statement) => statement.replace(/\s+/g, " ").trim())
    .filter(Boolean);

const MIGRATION = "../supabase/migrations/20261204200000_close_unused_api_access.sql";
const ROLLBACK = "../supabase/rollback/10-close-unused-api-access-rollback.sql";
const APPLY = "../supabase/apply/09-close-unused-api-access.sql";

const closing = statements(text(MIGRATION));
const rollback = statements(text(ROLLBACK));

const migrationFiles = readdirSync(here("../supabase/migrations/"))
  .filter((name) => name.endsWith(".sql"))
  .sort()
  .map((name) => ({ name, sql: text(`../supabase/migrations/${name}`) }));

/** "public.a, public.b" → ["a", "b"] */
const tablesIn = (list) => list.split(",").map((item) => item.trim().replace(/^public\./, ""));

/** Every table-level GRANT in a script: { privileges, tables, roles }. */
function grantsOf(list) {
  const out = [];
  for (const statement of list) {
    const match = /^grant (.+?) on (?!sequence |function )(.+?) to (.+)$/i.exec(statement);
    if (match) out.push({ privileges: match[1].toLowerCase().split(",").map((p) => p.trim()), tables: tablesIn(match[2]), roles: match[3].split(",").map((r) => r.trim()) });
  }
  return out;
}

// ── The files ────────────────────────────────────────────────────────────────────────────────────────────────────

test("the migration, its rollback and its paste-ready copy all exist, and nothing sorted after it changes access", () => {
  for (const path of [MIGRATION, ROLLBACK, APPLY]) assert.ok(existsSync(here(path)), `${path} is missing`);
  const name = "20261204200000_close_unused_api_access.sql";
  assert.ok(migrationFiles.some((file) => file.name === name), `${name} is missing`);
  // A newer migration is allowed (content changes are). One that grants, revokes, adds a table or function, or touches a
  // policy could re-open what this closes, so it fails here until someone has decided who may call or read what it adds.
  for (const { name: later, sql } of migrationFiles.filter((file) => file.name > name)) {
    assert.doesNotMatch(
      sqlCode(sql),
      /\b(grant|revoke|create policy|alter policy|drop policy|create table|create (?:or replace )?function|alter default privileges)\b/i,
      `${later} is newer than the migration that closes the Data API: it must not change access (see this file's header)`,
    );
  }
});

test("the paste-ready file is exactly the script, wrapped as one statement, and it is committed", () => {
  const wrapper = text(APPLY);
  assert.match(wrapper, /^-- close the Data API access nothing uses \(grants, function privileges, media bucket listing\) - generated from supabase\/migrations\/20261204200000_close_unused_api_access\.sql by scripts\/make-apply-blobs\.mjs\./);
  const blob = wrapper.match(/decode\('([A-Za-z0-9+/=]+)', 'base64'\)/)[1];
  const withoutTransactionLines = (sql) => sql.replace(/^[ \t]*(?:begin|commit)[ \t]*;[ \t]*(?:\r?\n|$)/gim, "");
  assert.equal(Buffer.from(blob, "base64").toString("utf8"), withoutTransactionLines(text(MIGRATION)), "run: node scripts/make-apply-blobs.mjs");
  assert.match(text("../.gitignore"), /^!supabase\/apply\/09-close-unused-api-access\.sql$/m);
  assert.match(text("../scripts/make-apply-blobs.mjs"), /supabase\/apply\/09-close-unused-api-access\.sql/);
});

test("the migration only revokes, grants and changes policies: it is safe to run again and touches no data", () => {
  for (const statement of closing) {
    assert.match(
      statement,
      /^(revoke|grant|alter policy|drop policy if exists|create policy) /i,
      `unexpected statement: ${statement.slice(0, 80)}`,
    );
  }
  // A policy is only ever created straight after the same policy is dropped, so a second run does not fail.
  const created = closing.filter((s) => /^create policy /i.test(s)).map((s) => /^create policy (\S+) on (\S+)/i.exec(s));
  assert.equal(created.length, 1);
  for (const [, name, table] of created) {
    assert.ok(closing.some((s) => s === `drop policy if exists ${name} on ${table}`), `${name} is created without being dropped first`);
  }
  assert.doesNotMatch(sqlCode(text(MIGRATION)), /\b(insert into|update public|delete from|truncate|drop table|alter table)\b/i);
});

// ── Tables ───────────────────────────────────────────────────────────────────────────────────────────────────────

test("anon holds SELECT and nothing else, except INSERT on leads: no policy uses any other privilege", () => {
  for (const { privileges, tables, roles } of grantsOf(closing)) {
    if (!roles.includes("anon")) continue;
    for (const table of tables) {
      const allowed = table === "leads" ? ["insert"] : ["select"];
      assert.deepEqual(privileges, allowed, `anon is granted ${privileges.join(",")} on ${table}`);
    }
  }
  // The visitor-facing tables a page reads, and the one a form writes.
  const anonSelect = new Set(grantsOf(closing).filter((g) => g.roles.includes("anon") && g.privileges[0] === "select").flatMap((g) => g.tables));
  for (const table of ["services", "sub_services", "industries", "insights", "blog_posts", "case_studies", "white_papers", "legal_documents", "faq_groups", "job_openings", "media"]) {
    assert.ok(anonSelect.has(table), `anon cannot read ${table}`);
  }
  for (const table of ["leads", "lead_notes", "profiles", "audit_log"]) assert.ok(!anonSelect.has(table), `anon can read ${table}`);
});

test("nobody is granted TRUNCATE, REFERENCES, TRIGGER or ALL: row-level security does not guard TRUNCATE", () => {
  for (const { privileges, roles } of grantsOf(closing)) {
    assert.ok(!privileges.some((p) => ["truncate", "references", "trigger", "all"].includes(p)), `granted ${privileges.join(",")} to ${roles.join(",")}`);
  }
});

test("signed-in staff keep what the admin uses, table by table, and no more", () => {
  const held = {};
  for (const { privileges, tables, roles } of grantsOf(closing)) {
    if (!roles.includes("authenticated")) continue;
    for (const table of tables) held[table] = privileges.join(",");
  }
  const content = ["blog_posts", "case_studies", "faq_groups", "industries", "insights", "job_openings", "legal_documents", "media", "services", "sub_services", "white_papers"];
  for (const table of content) assert.equal(held[table], "select,insert,update,delete", table);
  assert.equal(held.leads, "select,insert,update,delete");
  // No policy lets anyone change a note, create a profile from the browser, or write the audit trail.
  assert.equal(held.lead_notes, "select,insert,delete");
  assert.equal(held.profiles, "select,update,delete");
  assert.equal(held.audit_log, "select");
});

test("every table the migrations create is closed here or in careers, so none falls back to the project's broad defaults", () => {
  const created = new Set();
  for (const { sql } of migrationFiles) for (const match of sqlCode(sql).matchAll(/create table (?:if not exists )?public\.([a-z_]+)/gi)) created.add(match[1]);
  assert.ok(created.size >= 15, `found ${created.size} tables`);

  const closed = new Set();
  for (const { sql } of migrationFiles) {
    for (const statement of statements(sql)) {
      const match = /^revoke all on (?!sequence |function )(.+?) from (.+)$/i.exec(statement);
      if (match && /\banon\b/.test(match[2]) && /\bauthenticated\b/.test(match[2])) for (const table of tablesIn(match[1])) closed.add(table);
    }
  }
  const open = [...created].filter((table) => !closed.has(table));
  assert.deepEqual(open, [], `no explicit REVOKE for: ${open.join(", ")}. The project's default privileges give a new public table to anon and authenticated; end the migration that creates it with the pattern in 20261129120000_careers.sql (revoke all, then grant exactly what the policies use).`);
});

test("the audit sequence is closed too: only the audit trigger, running as the table owner, uses it", () => {
  assert.ok(closing.includes("revoke all on sequence public.audit_log_id_seq from anon, authenticated"));
});

// ── Functions ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The functions the migrations define in public: name → what it returns. */
const functions = new Map();
for (const { sql } of migrationFiles) {
  for (const match of sqlCode(sql).matchAll(/create (?:or replace )?function public\.([a-z_]+)\s*\(([^)]*)\)\s*returns\s+([a-z_]+)/gi)) functions.set(match[1], { args: match[2].trim(), returns: match[3].toLowerCase() });
}

test("the ten functions in public are all accounted for", () => {
  assert.deepEqual(
    [...functions.keys()].sort(),
    ["attach_content_triggers", "can_edit", "current_staff_role", "enforce_seo_manager_columns", "handle_new_user", "is_staff", "is_super_admin", "lead_notes_stamp", "log_audit", "touch_row"],
    "a function was added or removed: decide who may call it, and add the REVOKE to a new migration (this file's list too)",
  );
});

test("no function in public can be called by a visitor: anon is revoked on every one", () => {
  for (const [name, { args }] of functions) {
    const signature = `public.${name}(${args === "" ? "" : args.replace(/^\w+ /, "")})`;
    const revoke = closing.find((s) => s.startsWith(`revoke execute on function ${signature} from `));
    assert.ok(revoke, `no REVOKE EXECUTE for ${signature}`);
    assert.match(revoke, /\bfrom public, anon\b/, `${signature} is still callable by anon or everyone`);
  }
});

test("trigger functions need no EXECUTE to fire, so signed-in users are revoked on them as well", () => {
  const triggers = [...functions].filter(([, { returns }]) => returns === "trigger").map(([name]) => name);
  assert.deepEqual(triggers.sort(), ["enforce_seo_manager_columns", "handle_new_user", "lead_notes_stamp", "log_audit", "touch_row"]);
  for (const name of triggers) {
    const revoke = closing.find((s) => s.startsWith(`revoke execute on function public.${name}() from `));
    assert.match(revoke, /\bauthenticated\b/, `${name} can be called by a signed-in user`);
  }
});

test("attach_content_triggers is callable by no API role at all: it re-creates triggers on any table it is named", () => {
  const revoke = closing.find((s) => s.startsWith("revoke execute on function public.attach_content_triggers(text) from "));
  assert.equal(revoke, "revoke execute on function public.attach_content_triggers(text) from public, anon, authenticated, service_role");
  // Only a migration, running as the table owner, calls it.
  for (const dir of ["app", "lib", "components"]) {
    for (const file of walk(dir)) assert.doesNotMatch(readFileSync(file, "utf8"), /attach_content_triggers/, file);
  }
});

test("the four role helpers stay callable by signed-in staff: row-level security calls them as that role", () => {
  for (const name of ["current_staff_role", "is_staff", "can_edit", "is_super_admin"]) {
    assert.ok(closing.includes(`grant execute on function public.${name}() to authenticated`), `${name} is not granted to authenticated`);
    assert.ok(!closing.some((s) => new RegExp(`^revoke execute on function public\\.${name}\\(\\) from .*authenticated`).test(s)), `${name} is revoked from authenticated`);
  }
  // …and no policy that anon is subject to calls one, which is why anon can lose them. (Anon's policies are the
  // public-read ones and the lead insert; each is limited to `to anon` or `to anon, authenticated`.)
  for (const { sql } of migrationFiles) {
    for (const match of sqlCode(sql).matchAll(/create policy (\w+) on ([\w.]+)\s+for \w+\s+to ([^\n]*?)\s*(?:using|with check)\s*\(([^;]*)\)\s*;/gis)) {
      const [, name, , roles, expression] = match;
      if (/\banon\b/.test(roles)) assert.doesNotMatch(expression, /\b(is_staff|can_edit|is_super_admin|current_staff_role)\s*\(/, `${name} is evaluated for anon and calls a role helper`);
    }
  }
});

// ── Policies ─────────────────────────────────────────────────────────────────────────────────────────────────────

test("the media bucket can be listed by staff only; its files are still served by address", () => {
  const create = closing.findIndex((s) => s.startsWith("create policy media_objects_staff_read on storage.objects"));
  const dropOld = closing.indexOf("drop policy if exists media_objects_public_read on storage.objects");
  assert.ok(create >= 0 && dropOld > create, "the staff read policy is made before the public one is dropped, so staff never lose it");
  assert.equal(closing[create], "create policy media_objects_staff_read on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_staff())");
  // Removing a file needs to read it, and the admin never signs a URL for the media bucket: a public bucket needs no policy to serve.
  for (const file of walk("app").concat(walk("lib"), walk("components"))) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /storage\.from\([^)]*\)\s*\.(list|createSignedUrl|download)\(/, `${file} lists, signs or downloads from a bucket as the browser's role`);
  }
});

test("the lead_notes policy evaluates auth.uid() once, not for every row", () => {
  assert.ok(closing.includes("alter policy lead_notes_insert_staff on public.lead_notes with check (public.is_staff() and author_id = (select auth.uid()))"));
});

// ── The code that depends on all this ────────────────────────────────────────────────────────────────────────────

test("the public site's client is used in two places only, and neither needs more than SELECT, or INSERT on leads", () => {
  const users = walk("app").concat(walk("lib"), walk("components")).filter((file) => /lib\/supabase\/public/.test(readFileSync(file, "utf8")));
  assert.deepEqual(
    users.map((file) => file.replace(/^.*\/infeara_live\//, "")).sort(),
    ["app/api/contact/route.ts", "lib/content/queries.ts"],
    "another file uses the anonymous client: check what it needs against the grants in the migration",
  );
  assert.doesNotMatch(text("../lib/content/queries.ts"), /\.(insert|update|delete|upsert)\(/, "queries.ts is the public read path: anon has SELECT only");
});

test("the contact form inserts a lead and asks for nothing back: anon can write a lead and can never read one", () => {
  const route = sqlLess(text("../app/api/contact/route.ts"));
  const call = /supabase\.from\("leads"\)\.insert\(\{[\s\S]*?\}\s*as never\)\s*;/.exec(route);
  assert.ok(call, "the insert is no longer in the shape the grants allow");
  // INSERT … RETURNING applies the SELECT policies to the new row, and anon has none on leads.
  assert.doesNotMatch(call[0], /\.(select|single|maybeSingle)\(/);
  assert.doesNotMatch(route, /from\("leads"\)\s*\.select\(/);
});

test("nothing in the app calls a database function over the API", () => {
  for (const file of walk("app").concat(walk("lib"), walk("components"))) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /\.rpc\(/, `${file} calls .rpc(): grant EXECUTE to the role that calls it, in a new migration, and update this test`);
  }
});

// ── The rollback ─────────────────────────────────────────────────────────────────────────────────────────────────

test("the rollback puts back exactly what the migration closed, and nothing else", () => {
  const closedTables = new Set(closing.filter((s) => /^revoke all on (?!sequence )/i.test(s) && !/function/i.test(s)).flatMap((s) => tablesIn(/^revoke all on (.+?) from /i.exec(s)[1])));
  const reopened = new Set(grantsOf(rollback).filter((g) => g.privileges[0] === "all" && g.roles.join() === "anon,authenticated").flatMap((g) => g.tables));
  // job_openings was already narrow before the migration, so the rollback leaves it alone.
  assert.deepEqual([...closedTables].filter((t) => !reopened.has(t)), ["job_openings"]);
  assert.deepEqual([...reopened].filter((t) => !closedTables.has(t)), []);

  for (const name of functions.keys()) {
    assert.ok(rollback.some((s) => s.startsWith(`grant execute on function public.${name}(`) && /to public, anon, authenticated, service_role$/.test(s)), `the rollback does not restore ${name}`);
  }
  assert.ok(rollback.includes("grant all on sequence public.audit_log_id_seq to anon, authenticated"));
  assert.ok(rollback.includes("create policy media_objects_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'media')"));
  assert.ok(rollback.includes("alter policy lead_notes_insert_staff on public.lead_notes with check (public.is_staff() and author_id = auth.uid())"));
});

// ── helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────

function walk(dir) {
  const root = here(`../${dir}/`);
  const out = [];
  const visit = (path) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = `${path.pathname ?? path}${entry.name}`;
      if (entry.isDirectory()) visit(new URL(`${entry.name}/`, path));
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(decodeURIComponent(new URL(entry.name, path).pathname));
    }
  };
  visit(root);
  return out;
}

/** Source without its comments (the contact route explains the grants it relies on in a comment). */
function sqlLess(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}
