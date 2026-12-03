/**
 * A row of numbered stages with a caption: "Figure 1" in a white paper.
 *
 * It replaces a picture of the same thing. The picture was a 1200 × 360 image: on a phone it was drawn 340 pixels
 * wide, so its labels came out at about 5 pixels and could not be read. This is text, so it stays the size of the
 * page's own text, reflows (five across from the medium breakpoint, stacked below it), can be selected, and is part
 * of the page for a search engine and a screen reader. The words are the paper's, kept in
 * lib/content/white-paper-presentation.ts.
 *
 * No panel, no border and no radius class on purpose: public pages use dividers and whitespace (app/globals.css),
 * any element with a card radius inside <main> has its border and padding replaced there, and the section that
 * follows a figure already starts with a rule of its own.
 */
export function ProcessFigure({
  label,
  stages,
  caption,
  number,
}: {
  label: string;
  stages: string[];
  caption: string;
  number: number;
}) {
  return (
    <figure className="my-10">
      <ol aria-label={label} className="grid gap-3 md:grid-cols-5 md:gap-4">
        {stages.map((stage, index) => (
          <li
            key={stage}
            className="relative flex items-center gap-3 bg-blue px-4 py-4 text-ivory md:flex-col md:items-start md:justify-center md:gap-2 md:py-5"
          >
            <span className="font-heading text-[0.78rem] font-semibold tabular-nums text-coral">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="font-heading text-[0.95rem] font-semibold leading-snug">{stage}</span>
            {index < stages.length - 1 ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 10 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="square"
                className="absolute left-1/2 top-[calc(100%+0.375rem)] z-10 h-3 w-2 -translate-x-1/2 -translate-y-1/2 rotate-90 text-coral md:left-[calc(100%+0.5rem)] md:top-1/2 md:h-4 md:w-2.5 md:rotate-0"
              >
                <path d="M1.5 1.5 8 8l-6.5 6.5" />
              </svg>
            ) : null}
          </li>
        ))}
      </ol>
      <figcaption className="mt-6 text-[0.85rem] leading-relaxed text-charcoal/70">
        Figure {number}. {caption}
      </figcaption>
    </figure>
  );
}
