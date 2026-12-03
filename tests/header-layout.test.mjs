// Unit test for the header's "Talk to an expert" button on a phone.
//
//   npm run test:unit
//
// The button is meant to disappear below the `sm` breakpoint: the mobile menu carries the same button. It was written as
// `hidden ... sm:inline-flex` on the button itself, and it showed anyway: .btn-solid and .btn-primary set `display` in
// app/globals.css inside the same `@layer utilities` as Tailwind's own utilities, and later in the file, so they win over
// `hidden`. On a phone the button wrapped onto two lines and the page was 8 px wider than a 320 px screen.
//
// Seen by drawing the site at 320 px; measured again after the fix at 320, 390, 639 (hidden) and 640 up (shown).

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const here = (path) => new URL(path, import.meta.url);
const stripComments = (source) => source.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

function tsxFiles(dir) {
  const out = [];
  const visit = (url) => {
    for (const entry of readdirSync(url, { withFileTypes: true })) {
      if (entry.isDirectory()) visit(new URL(`${entry.name}/`, url));
      else if (entry.name.endsWith(".tsx")) out.push(new URL(entry.name, url));
    }
  };
  visit(here(`../${dir}/`));
  return out;
}

test("the header button is hidden below sm by a wrapper, so the button's own display cannot undo it", () => {
  const header = stripComments(readFileSync(here("../components/site/Header.tsx"), "utf8"));
  assert.match(
    header,
    /<div className="hidden sm:block">\s*<Link href=\{primaryCta\.href\} className=\{overlay \? "btn-primary text-\[0\.82rem\]" : "btn-solid text-\[0\.82rem\]"\}>\s*\{primaryCta\.label\}\s*<\/Link>\s*<\/div>/,
  );
  // The mobile menu still has the button, so nothing is lost on a phone.
  assert.match(header, /<Link href=\{primaryCta\.href\} className="btn-primary mt-4 w-full justify-center text-sm">/);
});

test("no element combines a hide class with a button class: the button's display wins and it is never hidden", () => {
  const hides = (token) => token === "hidden" || /^[a-z0-9-]+:hidden$/.test(token);
  const isButton = (token) => /^(?:[a-z0-9-]+:)*btn-(?:solid|primary|outline|ghost)$/.test(token);
  const offenders = [];
  for (const dir of ["app", "components"]) {
    for (const url of tsxFiles(dir)) {
      const source = stripComments(readFileSync(url, "utf8"));
      for (const [, , literal] of source.matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
        if (!literal.includes("btn-")) continue;
        const tokens = literal.split(/\s+/);
        if (tokens.some(hides) && tokens.some(isButton)) offenders.push(`${decodeURIComponent(url.pathname).replace(/^.*\/infeara_live\//, "")}: "${literal}"`);
      }
    }
  }
  assert.deepEqual(offenders, [], "put the hide class on a wrapper around the button instead (see components/site/Header.tsx)");
});
