import Link from "next/link";
import { contentsEntry, sectionId } from "@/lib/content/white-paper-presentation";

type Section = { heading: string };

/**
 * The list of sections, written once and used twice. Each line shows the number the editor put in the heading, if
 * there is one (see contentsEntry), in a column of its own so the titles line up either way.
 */
function ContentsList({ sections }: { sections: Section[] }) {
  return (
    <ul className="grid">
      {sections.map((section, index) => {
        const { number, title } = contentsEntry(section.heading);
        return (
          <li key={`${index}-${section.heading}`}>
            <a
              href={`#${sectionId(section.heading, index)}`}
              className="flex min-w-0 gap-3 py-1 text-[0.84rem] leading-snug text-charcoal/75 transition-colors hover:text-blue"
            >
              <span aria-hidden={number ? undefined : true} className="w-5 shrink-0 text-right font-heading font-semibold tabular-nums text-blue/70">
                {number}
              </span>
              <span className="min-w-0 [overflow-wrap:anywhere]">{title}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Below the large breakpoint the contents sit above the article, folded away until opened. They used to be the last
 * thing on the page, after about ten thousand pixels of text on a tablet and sixteen thousand on a phone, where they
 * were no use for finding anything.
 */
export function PaperContentsDisclosure({ sections }: { sections: Section[] }) {
  return (
    <details className="group border-y border-navy/15 lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-sm font-semibold text-navy [&::-webkit-details-marker]:hidden">
        <span>
          In this paper <span className="font-normal text-charcoal/60">· {sections.length} sections</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          className="h-2.5 w-4 shrink-0 text-blue transition-transform group-open:rotate-180"
        >
          <path d="M1.5 1.5 8 8l6.5-6.5" />
        </svg>
      </summary>
      <nav aria-label="White paper contents" className="pb-4">
        <ContentsList sections={sections} />
      </nav>
    </details>
  );
}

/**
 * From the large breakpoint the contents stay beside the article while it scrolls. The list scrolls inside itself
 * when the window is too short for all of it (the panel used to be taller than a 900 pixel window, so its end and the
 * link under it could not be reached until the article ended).
 */
export function PaperContentsAside({ sections }: { sections: Section[] }) {
  return (
    <aside className="hidden min-w-0 lg:sticky lg:top-28 lg:block">
      <div className="border-t border-navy/20 pt-5">
        <p className="eyebrow text-blue">In this paper</p>
        <nav
          aria-label="White paper contents"
          className="mt-4 max-h-[calc(100svh-18rem)] overflow-y-auto overscroll-contain pr-2"
        >
          <ContentsList sections={sections} />
        </nav>
        <div className="mt-5 border-t border-navy/15 pt-4">
          <p className="text-[0.84rem] leading-relaxed text-charcoal/70">Questions about this paper?</p>
          <Link href="/contact" className="mt-2 inline-flex font-heading text-sm font-semibold text-blue hover:text-navy">
            Talk to Infeara <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
