// The database moved from Sydney to Mumbai on 28 November 2026 (notes/supabase-mumbai-migration.md).
//
//   npm run test:unit
//
// No server and no database: the files are read as they are. What the live project answers is checked by
// hand after a change; the note says how.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const here = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(here(path), "utf8");

test("the move is written down: where the database is, what moved, what did not, and how to go back", () => {
  assert.ok(existsSync(here("notes/supabase-mumbai-migration.md")), "notes/supabase-mumbai-migration.md is missing");
  const note = read("notes/supabase-mumbai-migration.md");

  for (const needle of [
    "ap-south-1",
    "Mumbai",
    "kbelphvjlsvbsktgriwc", // the new project
    "plxnxfqudvvqmieptyei", // the old one, which must not be lost track of
    "## Not moved",
    "## No way back to the old project",
    "## What the owner still has to do",
    "SUPABASE_SERVICE_ROLE_KEY",
    "OLD_SUPABASE_SERVICE_ROLE_KEY",
    "vercel_production",
    "supabase/migrate/01-copy-live-content.sql",
    "supabase/migrate/02-copy-leads.sql",
    "Deleted by the owner on 28 November 2026",
  ]) {
    assert.ok(note.includes(needle), `the note does not mention ${needle}`);
  }

  // The old project is gone, so the note must not tell anyone to revoke its key or to roll back to it.
  assert.ok(!note.includes("Revoke the old project's secret key"), "the note still tells the owner to revoke a key of a deleted project");
  assert.doesNotMatch(note, /^## Rolling back$/m, "the note still has a rollback section for a project that no longer exists");

  // What did not come across must be named, so nobody assumes it did, and what was counted as empty must say so.
  const notMoved = note
    .slice(note.indexOf("## Not moved"), note.indexOf("## What the owner still has to do"))
    .toLowerCase()
    .replace(/\s+/g, " ");
  for (const word of ["audit log", "password", "copied, not moved", "no drafts", "no uploaded files"]) {
    assert.ok(notMoved.includes(word), `the "Not moved" section never says: ${word}`);
  }

  // The leads were asked for by name, so the note must say that they came across, and how it was checked.
  const moved = note.slice(note.indexOf("## What was moved"), note.indexOf("## How it was checked"));
  assert.match(moved, /The leads and the notes on them/);
  assert.match(note.replace(/\s+/g, " "), /public key reads 0 rows from `leads`/);
});

test("the content-copy script is safe to keep in the repository", () => {
  const dir = readdirSync(here("supabase/migrate"));
  assert.deepEqual(
    dir,
    ["01-copy-live-content.sql", "02-copy-leads.sql"],
    "supabase/migrate holds something this test does not know about",
  );
  const sql = read("supabase/migrate/01-copy-live-content.sql");

  // It carries placeholders, never the real project or key, and stops if they are still there.
  assert.ok(sql.includes("<OLD_PROJECT_REF>") && sql.includes("<OLD_PUBLISHABLE_KEY>"), "the placeholders are gone");
  assert.match(sql, /if base like '%<%' or anon like '<%' then\s+raise exception/);
  assert.doesNotMatch(sql, /sb_(publishable|secret)_[A-Za-z0-9_-]{6,}/, "a key is written into the script");
  assert.doesNotMatch(sql, /service[_ ]role/i, "the script mentions a service key");
  assert.doesNotMatch(sql, /\b[a-z0-9]{20}\.supabase\.co/, "a real project address is written into the script");

  // It refuses to run over a project that is already in use, because that would put older edits over newer.
  assert.match(sql, /exists \(select 1 from public\.profiles\) or exists \(select 1 from public\.leads\)/);
  assert.match(sql, /it is in use/);

  // It leaves nothing behind: the extension is removed, and audit triggers are switched back on.
  assert.match(sql, /drop extension if exists http;/);
  const off = (sql.match(/disable trigger user/g) ?? []).length;
  const on = (sql.match(/enable trigger user/g) ?? []).length;
  assert.equal(off, on, "a table's triggers are switched off and not back on");

  // It only reads what a visitor can read: GET requests, no writes to the other project.
  assert.doesNotMatch(sql, /http_(post|put|patch|delete)\(/i);
});

test("the leads-copy script keeps no secret, only reads from the other project, and cannot hurt what is already here", () => {
  const sql = read("supabase/migrate/02-copy-leads.sql");

  // Placeholders, never the real project or key, and it stops if they are still there.
  assert.ok(sql.includes("<OLD_PROJECT_REF>") && sql.includes("<OLD_SECRET_KEY>"), "the placeholders are gone");
  assert.match(sql, /if base like '%<%' or old_key like '<%' then\s+raise exception/);
  assert.doesNotMatch(sql, /sb_(publishable|secret)_[A-Za-z0-9_-]{6,}/, "a key is written into the script");
  assert.doesNotMatch(sql, /eyJ[A-Za-z0-9_-]{10,}/, "a signed token is written into the script");
  assert.doesNotMatch(sql, /\b[a-z0-9]{20}\.supabase\.co/, "a real project address is written into the script");

  // It only ever reads from the other project.
  assert.match(sql, /extensions\.http\(\('GET',/);
  assert.doesNotMatch(sql, /'(POST|PUT|PATCH|DELETE)'/, "a request that is not a GET");
  assert.doesNotMatch(sql, /http_(post|put|patch|delete)\(/i);

  // It only ever adds here: an id that already exists is skipped, and nothing is deleted or rewritten.
  assert.equal((sql.match(/on conflict \(id\) do nothing/g) ?? []).length, 2, "both inserts must skip what already exists");
  assert.doesNotMatch(sql, /\bdelete\s+from\b/i);
  assert.doesNotMatch(sql, /\btruncate\b/i);
  assert.doesNotMatch(sql, /\bupdate\s+public\./i);
  assert.doesNotMatch(sql, /do update set/i);

  // All or nothing: it checks what it stored against what it read, and the triggers it paused come back on.
  assert.match(sql, /Everything was undone/);
  assert.equal((sql.match(/disable trigger user/g) ?? []).length, 2);
  assert.equal((sql.match(/enable trigger user/g) ?? []).length, 2);
  assert.match(sql, /tgenabled <> 'O'/, "it must check that no trigger was left off");

  // It leaves nothing behind, and says nothing about people: the report is counts, and nothing is raised as a notice.
  assert.match(sql, /drop extension if exists http;/);
  assert.match(sql, /drop function pg_temp\.old_get/);
  assert.doesNotMatch(sql, /raise notice/i);
  assert.match(sql.trimEnd(), /select k, v from _leads_copy_report order by n;$/);
});

test("no key, token or database password is committed", () => {
  const skipDirs = new Set(["node_modules", ".next", ".git", "test-results", "playwright-report", ".vercel", "coverage"]);
  const textFile = /\.(md|mdx|mjs|cjs|js|jsx|ts|tsx|json|sql|txt|yml|yaml|toml|css|html|sh)$/i;
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(here(dir), { withFileTypes: true })) {
      const path = dir === "." ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) walk(path);
      } else if (textFile.test(entry.name) && entry.name !== "package-lock.json" && !entry.name.startsWith(".env")) {
        files.push(path);
      }
    }
  };
  walk(".");
  assert.ok(files.length > 150, `the scan found only ${files.length} files, which is too few to mean anything`);

  const secrets = [
    [/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, "a signed token (the legacy Supabase anon or service_role key is one)"],
    [/sb_secret_[A-Za-z0-9_-]{8,}/, "a Supabase secret key"],
    [/postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@/, "a database connection string with a password"],
  ];
  for (const file of files) {
    const source = read(file);
    for (const [pattern, what] of secrets) {
      assert.doesNotMatch(source, pattern, `${file} contains ${what}`);
    }
  }
});
