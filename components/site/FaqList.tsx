import type { Faq } from "@/lib/content/types";

// The questions are shown as text on the page, which is what search engines and answer engines read. They
// are not repeated as FAQPage structured data: Google stopped showing FAQ rich results on 7 May 2026 and
// removed that documentation on 15 June 2026 (Search Central changelog), so no page of this site is eligible
// for one. tests/seo-aeo-report.test.mjs keeps the markup out.

export function FaqList({ items, idPrefix = "faq" }: { items: Faq[]; idPrefix?: string }) {
  return (
    <div className="divide-y divide-navy/10 border-y border-navy/10">
      {items.map((item, index) => (
        <details key={`${index}-${item.question}`} className="group py-5">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6">
            <h3 className="font-heading text-[1rem] font-medium leading-snug text-navy">
              {item.question}
            </h3>
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 font-display text-lg leading-none text-blue "
            >
              +
            </span>
          </summary>
          <p id={`${idPrefix}-${index}`} className="mt-3 max-w-[46rem] text-[0.94rem] leading-relaxed text-charcoal/75">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
