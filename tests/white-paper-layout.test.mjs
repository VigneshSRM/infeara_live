// Unit tests for how a white paper is laid out: its pictures, its contents list, its figure, its buttons.
//
//   npm run test:unit
//
// No build, no server, no Supabase. lib/content/white-paper-presentation.ts has no imports, so it is compiled in
// memory with the project's own TypeScript and loaded from a data: URL (the same approach as
// tests/careers.test.mjs). The pages and components are checked as source, the way the other wiring tests are.
//
// Each test is named for the fault it keeps from coming back. They were all seen on the page when it was drawn in a
// browser at phone, tablet and desktop widths: a hero button nobody could see, a banner picture above the list,
// a contents list that disagreed with the headings, a figure whose labels were a few pixels tall on a phone.

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const here = (path) => new URL(path, import.meta.url);
const text = (path) => readFileSync(here(path), "utf8");
/** Source without comments, so a sentence that explains the code is not mistaken for the code. */
const stripComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
const code = (path) => stripComments(text(path));

async function load(path) {
  const { outputText } = ts.transpileModule(text(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const present = await load("../lib/content/white-paper-presentation.ts");
const papers = await load("../lib/content/white-papers.ts");

const SLUG = "it-outsourcing-strategic-guide-2027";

// The headings of the published paper, as they are on the live page: two are not numbered, twelve are.
const HEADINGS = [
  "Executive summary",
  "1. Understanding IT outsourcing",
  "2. Why businesses consider IT outsourcing",
  "3. Common IT outsourcing models",
  "4. Evaluating the total cost of IT outsourcing",
  "5. Cybersecurity, privacy and risk management",
  "6. Building a useful service-level agreement",
  "7. Selecting the right outsourcing partner",
  "8. Planning a controlled IT outsourcing transition",
  "9. Common outsourcing mistakes to avoid",
  "10. Measuring service performance and value",
  "11. IT outsourcing priorities for 2027",
  "12. Practical checklist before signing an IT outsourcing agreement",
  "Frequently asked questions",
];
const SECTIONS = HEADINGS.map((heading) => ({ heading }));

// ── The contents list ────────────────────────────────────────────────────────────────────────────────────────────

test("the contents list shows the number the editor typed in the heading, and none if there is none", () => {
  assert.deepEqual(present.contentsEntry("3. Common IT outsourcing models"), { number: "3", title: "Common IT outsourcing models" });
  assert.deepEqual(present.contentsEntry("12. Practical checklist before signing an IT outsourcing agreement"), {
    number: "12",
    title: "Practical checklist before signing an IT outsourcing agreement",
  });
  assert.deepEqual(present.contentsEntry("4) A bracket works too"), { number: "4", title: "A bracket works too" });
  assert.deepEqual(present.contentsEntry("  Executive summary  "), { number: "", title: "Executive summary" });
  // A number that is part of the words is not a heading number.
  assert.deepEqual(present.contentsEntry("2027 priorities"), { number: "", title: "2027 priorities" });
  assert.deepEqual(present.contentsEntry("Top 10 mistakes"), { number: "", title: "Top 10 mistakes" });
  assert.deepEqual(present.contentsEntry("11 steps"), { number: "", title: "11 steps" });
});

test("the contents list agrees with the headings: it used to number every line, so '1.' in the article was 02 in the list", () => {
  const entries = HEADINGS.map((heading) => present.contentsEntry(heading));
  // The first heading has no number, so counting lines would have put 01 on it and 02 on "1.".
  assert.equal(entries[0].number, "");
  assert.equal(entries[1].number, "1");
  assert.equal(entries[12].number, "12");
  assert.equal(entries[13].number, "");
  for (const [index, heading] of HEADINGS.entries()) {
    const shown = entries[index].number;
    const typed = /^(\d+)\./.exec(heading)?.[1] ?? "";
    assert.equal(shown, typed, `"${heading}" is listed as "${shown}"`);
  }
  // Every title is the heading without its number, and none is empty.
  for (const entry of entries) assert.ok(entry.title.length > 0 && !/^\d+\./.test(entry.title));
});

test("a section's address does not change: people may already link to it", () => {
  assert.equal(present.sectionId("3. Common IT outsourcing models", 3), "section-4-3-common-it-outsourcing-models");
  assert.equal(present.sectionId("Executive summary", 0), "section-1-executive-summary");
  assert.equal(present.sectionId("Frequently asked questions", 13), "section-14-frequently-asked-questions");
  assert.equal(present.sectionId("  --Odd!! heading??  ", 2), "section-3-odd-heading");
});

test("the contents sit above the article on a phone and tablet, beside it on a large screen, and stay reachable", () => {
  const source = code("../components/site/PaperContents.tsx");
  // Two placements of one list. The folded one is for small screens, the sticky one for large.
  assert.match(source, /export function PaperContentsDisclosure/);
  assert.match(source, /<details className="[^"]*\blg:hidden\b/);
  assert.match(source, /export function PaperContentsAside/);
  assert.match(source, /<aside className="hidden [^"]*\blg:sticky\b[^"]*\blg:block\b/);
  // The sticky list must not be taller than the window: it scrolls inside itself instead.
  assert.match(source, /max-h-\[calc\(100svh-[\d.]+rem\)\]/);
  assert.match(source, /overflow-y-auto/);
  // The list is written once.
  assert.equal((source.match(/function ContentsList/g) ?? []).length, 1);
  // Words, numbers and addresses come from the shared helpers, not from a second copy of the rules.
  assert.match(source, /contentsEntry\(section\.heading\)/);
  assert.match(source, /sectionId\(section\.heading, index\)/);
  // Whichever is hidden at a width must not be announced twice: one nav is display:none at each width.
  assert.equal((source.match(/aria-label="White paper contents"/g) ?? []).length, 2);
});

// ── The pictures ─────────────────────────────────────────────────────────────────────────────────────────────────

test("a paper's picture is chosen by its slug, so another paper never shows this one's", () => {
  const art = present.paperArt(SLUG);
  assert.ok(art, "the IT outsourcing paper has art");
  assert.equal(art.cover.src, "/white-papers/it-outsourcing-strategic-guide-2027-team.webp");
  // A landscape picture no wider than 16:9, so the hero column and the list stay balanced around it.
  const ratio = art.cover.width / art.cover.height;
  assert.ok(ratio >= 1 && ratio <= 16 / 9, `the cover is ${art.cover.width}x${art.cover.height}`);
  assert.ok(art.cover.alt.length > 20, "the picture has real alt text");

  assert.equal(present.paperArt("a-paper-nobody-has-drawn"), null);
  assert.equal(present.paperArt(""), null);
  // Names that exist on every object must not be mistaken for a paper.
  for (const name of ["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"]) {
    assert.equal(present.paperArt(name), null, name);
  }
});

test("the pages do not name a picture, a figure or an edition themselves", () => {
  for (const path of [
    "../app/white-papers/page.tsx",
    "../app/white-papers/[slug]/page.tsx",
    "../components/site/WhitePaperCard.tsx",
    "../components/site/ProcessFigure.tsx",
  ]) {
    const source = code(path);
    assert.doesNotMatch(source, /it-outsourcing/i, `${path} names the IT outsourcing paper`);
    assert.doesNotMatch(source, /\/white-papers\/[a-z-]+\.svg/, `${path} names a picture file`);
    assert.doesNotMatch(source, /2027 edition/, `${path} says every paper is the 2027 edition`);
    assert.doesNotMatch(source, /includes\("transition"\)/, `${path} puts a figure in any section that mentions a transition`);
  }
});

test("every picture file is used, and every picture that is used exists", () => {
  const art = present.paperArt(SLUG);
  assert.ok(existsSync(here(`../public${art.cover.src}`)), `${art.cover.src} is missing`);

  const presentation = text("../lib/content/white-paper-presentation.ts");
  for (const file of readdirSync(here("../public/white-papers/"))) {
    assert.ok(presentation.includes(`/white-papers/${file}`), `public/white-papers/${file} is not used by any paper`);
  }
});

/** The pixel size of a WebP file, read from its header (lossy, lossless or extended), so no image library is needed. */
function webpSize(bytes) {
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", "not a RIFF file");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", "not a WebP file");
  const kind = bytes.toString("ascii", 12, 16);
  // The first chunk starts at byte 12: its name, its length, then the data from byte 20.
  if (kind === "VP8 ") {
    // Lossy: a 3-byte frame tag, the start code 9d 01 2a, then width and height as 14 bits each.
    assert.deepEqual([...bytes.subarray(23, 26)], [0x9d, 0x01, 0x2a], "not a lossy WebP frame");
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (kind === "VP8L") {
    // Lossless: the signature byte 0x2f, then width-1 and height-1 as 14 bits each.
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (kind === "VP8X") {
    // Extended: four bytes of flags, then the canvas width-1 and height-1 as 24 bits each.
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`unknown WebP chunk "${kind}"`);
}

test("every cover is a light WebP, and the size the page declares is the size of the file", () => {
  const source = text("../lib/content/white-paper-presentation.ts");
  const covers = [...source.matchAll(/src: "(\/white-papers\/[^"]+)",\s*alt: "[^"]*",\s*width: (\d+),\s*height: (\d+),/g)];
  assert.ok(covers.length >= 1, "no cover found in the presentation file");

  for (const [, src, width, height] of covers) {
    assert.match(src, /\.webp$/, `${src} is not a WebP`);
    const bytes = readFileSync(here(`../public${src}`));
    // A picture whose declared size is not its real size shifts the page when it loads, or is stretched.
    const real = webpSize(bytes);
    assert.deepEqual(real, { width: Number(width), height: Number(height) }, `${src}: the page declares ${width}x${height} but the file is ${real.width}x${real.height}`);
    // The picture tool hands over a PNG of 1 to 1.5 MB. A cover beside a headline does not need that.
    assert.ok(bytes.length <= 150 * 1024, `${src} is ${Math.round(bytes.length / 1024)} KB: keep a cover under 150 KB`);
  }
});

test("the cover's backdrop is the hero band's own colour, so the people seem to stand on the band", async (t) => {
  // sharp ships with Next.js as an optional dependency; without it this check cannot read the picture.
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch (error) {
    // On a machine without it the check is skipped; on CI it must run, or the protection would be gone without a sound.
    if (process.env.CI) throw error;
    t.skip("sharp is not installed");
    return;
  }
  const band = /\.hero-surface\s*\{[^}]*background:\s*#([0-9a-fA-F]{6})/.exec(text("../app/globals.css"))?.[1];
  assert.ok(band, "the hero band's colour is not in app/globals.css");
  const want = [0, 2, 4].map((i) => parseInt(band.slice(i, i + 2), 16));

  const art = present.paperArt(SLUG);
  const { data, info } = await sharp(readFileSync(here(`../public${art.cover.src}`))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Where nobody stands: the top rows, and the left and right edges down to 45% of the height. The bottom is where the
  // people are cut off, so it is not sampled.
  const points = [];
  for (let x = 0; x < info.width; x += 16) points.push([x, 0], [x, 8]);
  for (let y = 0; y < info.height * 0.45; y += 16) points.push([0, y], [info.width - 1, y]);
  assert.ok(points.length > 100);

  for (const [x, y] of points) {
    const at = (y * info.width + x) * 3;
    const got = [data[at], data[at + 1], data[at + 2]];
    // A step of a few levels between the picture and the band shows as a faint box on some screens.
    const off = Math.max(...got.map((v, i) => Math.abs(v - want[i])));
    assert.ok(off <= 3, `at (${x}, ${y}) the picture is rgb(${got}) but the band is #${band}`);
  }
});

test("a paper with a picture has no padding under the band: the people stand on its bottom edge, and the text keeps its own", () => {
  const page = code("../app/white-papers/[slug]/page.tsx");
  const hero = between(page, '<section className="hero-surface', "</section>");
  // The band's bottom padding is given up only when there is a picture; a paper without one is laid out as before.
  assert.match(hero, /pt-14 md:pt-20 \$\{art \? "" : "pb-14 md:pb-20"\}/);
  assert.doesNotMatch(hero, /py-14 md:py-20/);
  // From lg both columns sit on the bottom edge, and the text column carries the padding the band gave up.
  assert.match(hero, /lg:items-end/);
  assert.doesNotMatch(hero, /lg:items-center/);
  assert.match(hero, /\$\{art \? "lg:pb-20" : ""\}/);
  // The picture is a block, so no line-height gap opens between it and the edge.
  assert.match(hero, /className="block h-auto w-full"/);
});

// ── Figure 1 ─────────────────────────────────────────────────────────────────────────────────────────────────────

test("the figure follows the transition section of that paper only, and is text", () => {
  const art = present.paperArt(SLUG);
  assert.ok(art.figure);
  assert.equal(art.figure.stages.length, 5);
  assert.deepEqual(art.figure.stages, ["Discover", "Stabilise", "Handover", "Operate", "Improve"]);
  assert.ok(art.figure.caption.endsWith("."));

  assert.equal(present.figureSectionIndex(art.figure, SECTIONS), 8, "after '8. Planning a controlled IT outsourcing transition'");
  assert.equal(SECTIONS[8].heading, "8. Planning a controlled IT outsourcing transition");

  // The old rule was heading.includes("transition"). These would all have received the IT outsourcing figure.
  for (const heading of ["Transition planning", "Cloud transition checklist", "Energy transition", "Transitioning to hybrid work"]) {
    assert.equal(present.figureSectionIndex(art.figure, [{ heading }]), -1, heading);
  }
  // An editor who renames the heading loses the figure rather than getting it in the wrong place.
  assert.equal(present.figureSectionIndex(art.figure, [{ heading: "8. Moving over" }]), -1);
  assert.equal(present.figureSectionIndex(undefined, SECTIONS), -1);
  // The page asks this question and nothing else, and draws the figure for that paper's art only.
  const page = code("../app/white-papers/[slug]/page.tsx");
  assert.match(page, /const figureAt = figureSectionIndex\(art\?\.figure, paper\.body\);/);
  assert.match(page, /art\?\.figure && index === figureAt/);
  // Only the first match counts.
  assert.equal(present.figureSectionIndex(art.figure, [{ heading: "A" }, { heading: "IT outsourcing transition" }, { heading: "IT outsourcing transition again" }]), 1);
});

test("the figure is a list of words, not a picture of words that shrinks to five pixels on a phone", () => {
  const source = code("../components/site/ProcessFigure.tsx");
  assert.doesNotMatch(source, /<img\b|next\/image/, "the figure is an image again");
  assert.match(source, /<ol aria-label=\{label\}/);
  assert.match(source, /grid-cols-5/, "five across from the medium width");
  assert.match(source, /<figcaption/);
  // Public pages use dividers: a panel with a card radius is flattened by app/globals.css, and the figure draws no border
  // of its own because the next section starts with a rule.
  assert.doesNotMatch(source, /rounded-\[var\(--radius-card\)\]/);
  assert.doesNotMatch(source, /\bborder-y\b|\bbg-white\b/);
  // The arrows are decoration.
  assert.match(source, /<svg\s+aria-hidden="true"/);
});

// ── Reading time, questions ──────────────────────────────────────────────────────────────────────────────────────

test("reading time is about 200 words a minute and never under one", () => {
  const body = (words) => [{ heading: "H", paragraphs: [Array(words).fill("word").join(" ")] }];
  assert.equal(present.paperReadingMinutes({ body: [] }), 1);
  assert.equal(present.paperReadingMinutes({ body: body(10) }), 1);
  assert.equal(present.paperReadingMinutes({ body: body(399) }), 2);
  assert.equal(present.paperReadingMinutes({ body: body(2000) }), 10);
  // Headings, paragraphs and bullets are all counted.
  const counted = present.paperReadingMinutes({
    body: [{ heading: Array(100).fill("a").join(" "), paragraphs: [Array(100).fill("b").join(" ")], bullets: [Array(200).fill("c").join(" ")] }],
  });
  assert.equal(counted, 2);
});

test("a question and its answer are told apart, so seven answers do not read as one block", () => {
  assert.deepEqual(present.splitQuestion("What is IT outsourcing? IT outsourcing is the practice of assigning IT functions."), {
    question: "What is IT outsourcing?",
    answer: "IT outsourcing is the practice of assigning IT functions.",
  });
  // Only the first question mark counts.
  assert.deepEqual(present.splitQuestion("Is it worth it? Often. Is it cheap? Not always."), { question: "Is it worth it?", answer: "Often. Is it cheap? Not always." });
  // Not a question, or no answer, or the question mark is far into the text: left alone.
  assert.equal(present.splitQuestion("No. A provider can perform defined tasks."), null);
  assert.equal(present.splitQuestion("What is this?"), null);
  assert.equal(present.splitQuestion(`${"x".repeat(200)}? Then an answer.`), null);
  assert.equal(present.splitQuestion(""), null);

  assert.equal(present.isFaqHeading("Frequently asked questions"), true);
  assert.equal(present.isFaqHeading("13. Frequently asked questions"), true);
  assert.equal(present.isFaqHeading("FAQ"), true);
  assert.equal(present.isFaqHeading("FAQs"), true);
  assert.equal(present.isFaqHeading("Facts and figures"), false);
  assert.equal(present.isFaqHeading("Frequently asked"), false);
  assert.equal(present.isFaqHeading("9. Common outsourcing mistakes to avoid"), false);
});

// ── The pages ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The part of a source file between the first `from` and the next `to`. */
function between(source, from, to) {
  const start = source.indexOf(from);
  assert.ok(start >= 0, `"${from}" not found`);
  const end = source.indexOf(to, start);
  assert.ok(end > start, `"${to}" not found after "${from}"`);
  return source.slice(start, end);
}

test("the buttons on the blue band are the ones made for it: the light-page buttons are invisible there", () => {
  const page = code("../app/white-papers/[slug]/page.tsx");
  const hero = between(page, '<section className="hero-surface', "</section>");
  assert.match(hero, /btn-primary/);
  assert.match(hero, /btn-ghost/);
  assert.doesNotMatch(hero, /btn-solid|btn-outline/, "navy-on-navy: the button vanishes on the hero");
  // The same pair PageHero uses on the list page, so the two pages agree.
  const pageHero = code("../components/site/PageHero.tsx");
  assert.match(pageHero, /btn-primary/);
  assert.match(pageHero, /btn-ghost/);
});

test("the paper can always be opened from its own page: a PDF button, or a way to ask for the file", () => {
  const page = code("../app/white-papers/[slug]/page.tsx");
  // A paper that is only a PDF opens it from the hero and from the body. These went missing once when the page was
  // rewritten around the article.
  assert.match(page, /href=\{paper\.fileUrl\}[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.ok((page.match(/href=\{paper\.fileUrl\}/g) ?? []).length >= 2, "the file is offered more than once");
  assert.match(page, /The file for this paper is not available right now\./);
  assert.match(page, /\(opens in a new tab\)/);
  // A paper with an article and a PDF offers the PDF as the second choice.
  assert.match(page, /Prefer to read it offline\?/);
});

test("the summary is said once on the page; the article's own 'Executive summary' is not repeated above it", () => {
  const page = code("../app/white-papers/[slug]/page.tsx");
  assert.equal((page.match(/\{paper\.summary\}/g) ?? []).length, 1, "the summary is printed in the hero only");
  assert.doesNotMatch(page, /<p className="eyebrow[^"]*">Executive summary<\/p>/);
});

test("the page names a picture in its structured data only when the paper has one", () => {
  const page = code("../app/white-papers/[slug]/page.tsx");
  assert.match(page, /\.\.\.\(art \? \{ image: \[`\$\{SITE_URL\}\$\{art\.cover\.src\}`\] \} : \{\}\)/);
  assert.match(page, /const art = paperArt\(paper\.slug\)/);
  // Nothing about the paper's date or author changed.
  assert.match(page, /datePublished: paper\.publishedAt/);
  assert.match(page, /"@type": "Article"/);
  // Not an "article" for the page-metadata rule that reserves it for guides and blog posts (tests/seo-audit-fixes.test.mjs).
  assert.doesNotMatch(page, /article: \{/);
});

test("the list has no banner picture: it showed the same illustration, huge, even when no paper was published", () => {
  const page = code("../app/white-papers/page.tsx");
  // The only <img> is the newest paper's own cover, and only when that paper has one.
  assert.equal((page.match(/<img\b/g) ?? []).length, 1);
  assert.match(page, /featuredArt \? \(/);
  assert.match(page, /const featuredArt = featured \? paperArt\(featured\.slug\) : null/);
  // The empty state is unchanged.
  assert.match(page, /We have not published any white papers yet\./);
  assert.match(page, /noIndex: true,/);
  // The newest paper leads and the others follow in a grid, the way the blog does.
  assert.match(page, /const \[featured, \.\.\.rest\] = papers/);
  assert.match(page, /Latest white paper/);
});

test("the byline shows only what a paper has: a white paper may have no date, and a PDF has nothing to time", () => {
  const byline = code("../components/site/ArticleByline.tsx");
  // What tests/seo-audit-fixes.test.mjs pins for guides and posts still holds.
  assert.ok(byline.includes("<time dateTime={publishedAt}>{formatPostDate(publishedAt)}</time>"));
  assert.ok(byline.includes('href="/about"'));
  assert.ok(byline.includes('rel="author"'));
  assert.match(byline, /publishedAt\?: string \| null/);
  assert.match(byline, /minutes\?: number \| null/);
  assert.match(byline, /\{publishedAt \? \(/);
  assert.match(byline, /\{minutes \? \(/);
  // Both callers that always have a date and a reading time still pass them.
  assert.match(text("../app/blogs/[slug]/page.tsx"), /<ArticleByline publishedAt=\{post\.publishedAt\} minutes=\{readingMinutes\(post\)\} \/>/);
  assert.match(text("../app/insights/[slug]/page.tsx"), /<ArticleByline publishedAt=\{insight\.publishedAt\} minutes=\{insight\.readingMinutes\} \/>/);
});

test("the card is flat like the blog's, offers the article first, and names the paper for a screen reader", () => {
  const card = code("../components/site/WhitePaperCard.tsx");
  assert.match(card, /border-t border-navy\/20 py-5/);
  assert.doesNotMatch(card, /rounded-\[var\(--radius-card\)\]|\bbg-white\b/);
  assert.match(card, /paper\.body\.length > 0/);
  assert.match(card, /Read the white paper/);
  // Two papers' links must not read the same to a screen reader.
  assert.match(card, /\{paper\.title\}/);
  assert.match(card, /of \{paper\.title\} \(opens in a new tab\)/);
  // Reading time only for a paper that is written out.
  assert.match(card, /minutes: paper\.body\.length > 0 \? paperReadingMinutes\(paper\) : null/);
});

test("a PDF's size is still shown as before", () => {
  assert.equal(papers.formatFileSize(340 * 1024), "340 KB");
  assert.equal(papers.formatFileSize(1.4 * 1024 * 1024), "1.4 MB");
  assert.equal(papers.formatFileSize(null), "");
});
