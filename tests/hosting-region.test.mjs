// Where the site's server-side code runs. Vercel runs it in Washington, D.C. (iad1) unless the project
// says otherwise, and the owner asked for India (27 November 2026), so vercel.json names Mumbai (bom1).
//
//   npm run test:unit
//
// No build and no server: the files and the notes are read as they are. What a live deployment reports
// (`regions` in its record, and the second part of the X-Vercel-Id header) is checked by hand after a
// deploy; notes/hosting-region.md says how.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const here = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(here(path), "utf8");

test("the functions run in Mumbai (bom1), and in one region only", () => {
  assert.ok(existsSync(here("vercel.json")), "vercel.json is missing: Vercel would run the functions in Washington, D.C.");
  const config = JSON.parse(read("vercel.json"));

  assert.deepEqual(config.regions, ["bom1"]);
  // The Hobby plan allows a single region. A second one makes the deployment fail before the build starts.
  assert.equal(config.regions.length, 1);
  // A per-function setting overrides the project's region, which would take a function out of India
  // without anyone noticing.
  assert.equal(config.functions, undefined, "a per-function setting can override the region");
});

test("nothing in the app picks another region, or runs on the edge outside the function region", () => {
  const files = ["proxy.ts", "next.config.ts"];
  const walk = (dir) => {
    for (const entry of readdirSync(here(dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|tsx|mjs|js)$/.test(entry.name)) files.push(path);
    }
  };
  for (const dir of ["app", "lib", "components"]) walk(dir);

  assert.ok(files.length > 100, "the scan found too few files to mean anything");
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /preferredRegion/, `${file} picks its own region`);
    assert.doesNotMatch(source, /runtime\s*=\s*["']edge["']/, `${file} runs on the edge, outside the function region`);
  }
});

test("the notes say where the site runs and where the database is", () => {
  const readme = read("README.md");
  assert.match(readme, /^## Hosting region$/m);
  assert.ok(readme.includes("bom1"), "the README does not name the region");
  assert.ok(readme.includes("notes/hosting-region.md"), "the README does not point to the note");

  assert.ok(existsSync(here("notes/hosting-region.md")), "notes/hosting-region.md is missing");
  const note = read("notes/hosting-region.md");
  for (const needle of ["iad1", "bom1", "Sydney", "Mumbai", "ap-south-1", "X-Vercel-Id", "notes/supabase-mumbai-migration.md"]) {
    assert.ok(note.includes(needle), `the note does not mention ${needle}`);
  }
  assert.ok(readme.includes("notes/supabase-mumbai-migration.md"), "the README does not point to the database move");

  // The functions and the database run in Mumbai, but Vercel's CDN caches pages around the world and
  // analytics is Google's, so the notes must not promise that all data stays in India.
  assert.doesNotMatch(readme + note, /data (is|are) stored in India/i, "a claim of Indian data residency");
  assert.doesNotMatch(
    readme + note,
    /all (of )?(the |our |your )?data (stays|is kept|remains|is held) in India/i,
    "a claim that all data stays in India",
  );
});
