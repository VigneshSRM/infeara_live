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
    "## Rolling back",
    "## What the owner still has to do",
    "SUPABASE_SERVICE_ROLE_KEY",
    "OLD_SUPABASE_SERVICE_ROLE_KEY",
    "vercel_production",
    "supabase/migrate/01-copy-live-content.sql",
  ]) {
    assert.ok(note.includes(needle), `the note does not mention ${needle}`);
  }

  // The things that did not come across must be named, so nobody assumes they did.
  for (const word of ["Leads", "Drafts", "audit log", "Uploaded files", "passwords"]) {
    assert.ok(note.toLowerCase().includes(word.toLowerCase()), `the "Not moved" list never mentions ${word}`);
  }
});

test("the content-copy script is safe to keep in the repository", () => {
  const dir = readdirSync(here("supabase/migrate"));
  assert.deepEqual(dir, ["01-copy-live-content.sql"], "supabase/migrate holds something this test does not know about");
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
