import Link from "next/link";
import { IndustryCard } from "@/components/site/IndustryCard";
import { SectionHeading } from "@/components/site/SectionHeading";
import {
  chennaiPlanning,
  industriesForManagedIt,
  managedItDelivery,
  managedItFacts,
  managedItIndustries,
  managedItScope,
  managedItStart,
  managedItSupport,
  type Rich,
} from "@/lib/content/managed-it";
import { company } from "@/lib/content/site";
import { escalationSteps, monthlyReport, severities } from "@/lib/content/support-model";
import type { Industry } from "@/lib/content/types";

// The theme maps navy, charcoal and blue to one colour, so a link cannot be told from the text
// around it by colour. The underline is what marks it, and it must stay.
const inlineLink =
  "font-medium text-blue underline decoration-blue/50 underline-offset-[3px] hover:decoration-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue";

const dot = "mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full";
const smallHeading = "font-heading text-[10px] font-semibold uppercase tracking-[0.18em] text-charcoal/75";

function RichText({ parts }: { parts: Rich }) {
  return (
    <>
      {parts.map((part, index) =>
        typeof part === "string" ? (
          part
        ) : (
          <Link key={index} href={part.href} className={inlineLink}>
            {part.text}
          </Link>
        ),
      )}
    </>
  );
}

/**
 * The part of the managed IT page that is built rather than edited: scope, delivery from Chennai,
 * industries and support. The service's own text (deliverables, outcomes, questions) is the database's
 * and is rendered by ServiceDetailPage around this. The words are in lib/content/managed-it.ts; the
 * severity levels, escalation and report come from lib/content/support-model.ts, which the SLA page
 * reads too.
 */
export function ManagedItSections({ industries }: { industries: Industry[] }) {
  const sectors = industriesForManagedIt(industries);

  return (
    <>
      <section id="scope" className="border-t border-navy/10 bg-ivory py-20 md:py-28">
        <div className="shell">
          <SectionHeading eyebrow={managedItScope.eyebrow} title={managedItScope.title} />
          <p className="mt-5 max-w-[44rem] text-[1rem] leading-relaxed text-charcoal/75">
            <RichText parts={managedItScope.intro} />
          </p>

          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <h3 className="font-heading text-[1rem] font-semibold text-navy">{managedItScope.covered.heading}</h3>
              <ul className="mt-6 space-y-3">
                {managedItScope.covered.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 border-t border-navy/10 pt-3 text-[0.9rem] leading-relaxed text-charcoal/75"
                  >
                    <span aria-hidden="true" className={`${dot} bg-blue/60`} />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[0.86rem] leading-relaxed text-charcoal/75">{managedItScope.covered.note}</p>
            </div>

            <div>
              <h3 className="font-heading text-[1rem] font-semibold text-navy">{managedItScope.excluded.heading}</h3>
              <ul className="mt-6 space-y-3">
                {managedItScope.excluded.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 border-t border-navy/10 pt-3 text-[0.9rem] leading-relaxed text-charcoal/75"
                  >
                    <span aria-hidden="true" className={`${dot} bg-charcoal/25`} />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[0.86rem] leading-relaxed text-charcoal/75">{managedItScope.excluded.note}</p>
            </div>
          </div>
        </div>
      </section>

      <section id="delivery" className="border-y border-navy/10 bg-ivory py-20 md:py-28">
        <div className="shell">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <SectionHeading
                eyebrow={managedItDelivery.eyebrow}
                title={managedItDelivery.title}
                intro={managedItDelivery.intro}
              />

              <div className="mt-10 space-y-8">
                {[managedItDelivery.remote, managedItDelivery.onsite].map((mode, index) => (
                  <div key={mode.heading} className="flex gap-4 border-t border-navy/20 pt-5">
                    <span className="w-7 shrink-0 font-display text-sm text-blue">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3 className="font-heading text-[1.02rem] font-semibold text-navy">{mode.heading}</h3>
                      <p className="mt-2 max-w-[34rem] text-[0.92rem] leading-relaxed text-charcoal/75">{mode.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:pt-3">
              <h3 className={smallHeading}>{managedItDelivery.factsHeading}</h3>
              <dl className="mt-5 divide-y divide-navy/10 border-y border-navy/10">
                {managedItFacts(company.hours).map((item) => (
                  <div key={item.term} className="grid gap-2 py-4 sm:grid-cols-[0.55fr_1.45fr] sm:gap-6">
                    <dt className="font-heading text-[10px] uppercase tracking-[0.18em] text-charcoal/75">{item.term}</dt>
                    <dd className="text-[0.9rem] leading-relaxed text-charcoal/75">{item.detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="mt-16 grid gap-8 border-t border-navy/10 pt-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="eyebrow text-blue">{chennaiPlanning.eyebrow}</p>
              <h3 className="mt-4 font-display text-[1.45rem] font-medium leading-[1.12] tracking-[-0.02em] text-navy">
                {chennaiPlanning.heading}
              </h3>
            </div>
            <div>
              <p className="max-w-[44rem] text-[0.95rem] leading-relaxed text-charcoal/80">{chennaiPlanning.body}</p>
              <p className="mt-5 max-w-[44rem] text-[0.8rem] leading-relaxed text-charcoal/75">
                {chennaiPlanning.sourcesLabel}:{" "}
                {chennaiPlanning.sources.map((source, index) => (
                  <span key={source.href}>
                    {index > 0 ? "; " : ""}
                    <a href={source.href} target="_blank" rel="noopener noreferrer" className={inlineLink}>
                      {source.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </span>
                ))}
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {sectors.length > 0 ? (
        <section id="industries" className="bg-ivory py-20 md:py-28">
          <div className="shell">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                eyebrow={managedItIndustries.eyebrow}
                title={managedItIndustries.title}
                intro={managedItIndustries.intro}
              />
              <Link href={managedItIndustries.all.href} className="link-arrow">
                {managedItIndustries.all.label} <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {sectors.map((industry) => (
                <IndustryCard key={industry.slug} industry={industry} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section id="support" className="border-y border-navy/10 bg-ivory py-20 md:py-28">
        <div className="shell">
          <SectionHeading eyebrow={managedItSupport.eyebrow} title={managedItSupport.title} intro={managedItSupport.intro} />

          <h3 className={`mt-12 ${smallHeading}`}>{managedItSupport.severityHeading}</h3>
          <div className="mt-5 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {severities.map((row) => (
              <div key={row.level} className="border-t border-navy/20 pt-5">
                <p className="font-heading text-[0.92rem] font-semibold text-navy">{row.level}</p>
                <p className="mt-1 text-[0.8rem] text-blue">{row.label}</p>
                <p className="mt-3 text-[0.88rem] leading-relaxed text-charcoal/75">{row.definition}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-20">
            <div>
              <h3 className={smallHeading}>{managedItSupport.escalationHeading}</h3>
              <ol className="mt-5 space-y-5">
                {escalationSteps.map((step, index) => (
                  <li key={step.title} className="flex gap-4 border-t border-navy/10 pt-5">
                    <span className="w-7 shrink-0 font-display text-sm text-blue">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <p className="font-heading text-[0.96rem] font-semibold text-navy">{step.title}</p>
                      <p className="mt-1.5 text-[0.9rem] leading-relaxed text-charcoal/70">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className={smallHeading}>{managedItSupport.reportHeading}</h3>
              <ul className="mt-5 grid gap-x-8 sm:grid-cols-2">
                {monthlyReport.map((item) => (
                  <li key={item} className="border-t border-navy/10 py-3 text-[0.88rem] leading-relaxed text-charcoal/75">
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[0.88rem] leading-relaxed text-charcoal/75">{managedItSupport.reportNote}</p>
            </div>
          </div>

          <div className="mt-14 flex flex-col gap-5 border-t border-navy/10 pt-8 md:flex-row md:items-center md:justify-between md:gap-12">
            <p className="max-w-[46rem] text-[0.86rem] leading-relaxed text-charcoal/75">{managedItSupport.numbersNote}</p>
            <Link href={managedItSupport.more.href} className="link-arrow shrink-0">
              {managedItSupport.more.label} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-ivory py-16 md:py-20">
        <div className="shell flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-12">
          <div>
            <p className="eyebrow text-blue">{managedItStart.eyebrow}</p>
            <p className="mt-3 max-w-[40rem] text-[0.95rem] leading-relaxed text-charcoal/75">{managedItStart.body}</p>
          </div>
          <Link href={managedItStart.cta.href} className="btn-solid shrink-0 text-sm">
            {managedItStart.cta.label}
          </Link>
        </div>
      </section>
    </>
  );
}
