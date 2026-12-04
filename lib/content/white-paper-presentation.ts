// How a white paper is put on the page. The text of a paper lives in the database and is managed in the admin
// (Admin → Resources → White papers). Its pictures do not: they are files in /public, so which picture belongs to
// which paper is decided here, by slug.
//
// A paper that is not listed below has no picture, and its page and its place on the list are laid out without
// one. Before this file the IT outsourcing illustration was written into the pages themselves, so the next paper an
// editor published would have shown it too.
//
// This file deliberately has no imports, so tests and scripts can load it as it is.

export type PaperImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

/** A row of numbered stages drawn after one section of a paper (see components/site/ProcessFigure.tsx). */
export type PaperFigure = {
  /** The figure follows the first section whose heading matches. If an editor renames that heading, no figure is shown. */
  after: RegExp;
  /** What the list of stages is called for someone using a screen reader. */
  label: string;
  stages: string[];
  caption: string;
};

export type PaperArt = {
  cover: PaperImage;
  figure?: PaperFigure;
};

const art: Record<string, PaperArt> = {
  "it-outsourcing-strategic-guide-2027": {
    // A photograph of three people on a plain backdrop in the hero band's own colour (#226192), cropped at the waist so
    // they stand on the bottom edge of the band. It is meant for that band: on any other colour it is a blue panel.
    cover: {
      src: "/white-papers/it-outsourcing-strategic-guide-2027-team.webp",
      alt: "Three smiling IT professionals standing together: a woman with a headset around her neck and a laptop, a man holding a tablet, and a woman in a coral top holding a laptop",
      width: 1024,
      height: 768,
    },
    figure: {
      after: /outsourcing transition/i,
      label: "The five stages of an IT outsourcing transition",
      stages: ["Discover", "Stabilise", "Handover", "Operate", "Improve"],
      caption: "A controlled transition with clear ownership and documented evidence.",
    },
  },
};

/** The picture and figure that belong to a paper, or null for a paper that has none. */
export function paperArt(slug: string): PaperArt | null {
  return Object.hasOwn(art, slug) ? art[slug] : null;
}

/** Which section the paper's figure follows: the index of the first heading that matches, or -1 for none. */
export function figureSectionIndex(figure: PaperFigure | undefined, sections: { heading: string }[]): number {
  if (!figure) return -1;
  return sections.findIndex((section) => figure.after.test(section.heading));
}

/**
 * The address a section can be linked to. Unchanged from the first version of the page, because people may have
 * linked to a section already.
 */
export function sectionId(heading: string, index: number): string {
  return `section-${index + 1}-${heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

/**
 * A heading as the contents list shows it. Editors number their own headings ("3. Common IT outsourcing models"), so
 * the contents list shows that number and does not add one of its own. A heading with no number gets none: the list
 * used to count every entry, which made "Understanding IT outsourcing" 02 in the list and "1." in the article.
 */
export function contentsEntry(heading: string): { number: string; title: string } {
  const text = heading.trim();
  const match = /^(\d{1,2})[.)]\s+(\S.*)$/.exec(text);
  return match ? { number: match[1], title: match[2] } : { number: "", title: text };
}

/** About 200 words a minute, never under one: the same rule as a blog post (readingMinutes in blogs.ts). */
export function paperReadingMinutes(paper: { body: { heading: string; paragraphs: string[]; bullets?: string[] }[] }): number {
  const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
  let total = 0;
  for (const section of paper.body) {
    total += words(section.heading);
    for (const paragraph of section.paragraphs) total += words(paragraph);
    for (const bullet of section.bullets ?? []) total += words(bullet);
  }
  return Math.max(1, Math.round(total / 200));
}

/** True for the section an editor calls "Frequently asked questions" (with or without a number in front). */
export function isFaqHeading(heading: string): boolean {
  return /^(frequently asked questions|faqs?)\b/i.test(contentsEntry(heading).title);
}

/**
 * In a question-and-answer section each paragraph is written "Question? Answer." Splitting at the first question mark
 * lets the page set the question in bold, so seven answers do not read as one block. A paragraph with no question
 * near its start is not split.
 */
export function splitQuestion(paragraph: string): { question: string; answer: string } | null {
  const match = /^(.{8,160}?\?)\s+(\S[\s\S]*)$/.exec(paragraph.trim());
  return match ? { question: match[1], answer: match[2] } : null;
}
