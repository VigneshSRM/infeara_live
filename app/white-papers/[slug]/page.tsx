import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs, breadcrumbSchema } from "@/components/site/Breadcrumbs";
import { CtaBand } from "@/components/site/CtaBand";
import { PageFrame } from "@/components/site/PageFrame";
import { SectionHeading } from "@/components/site/SectionHeading";
import { WhitePaperCard } from "@/components/site/WhitePaperCard";
import { getWhitePaper, listWhitePapers } from "@/lib/content";
import type { WhitePaper } from "@/lib/content/white-papers";
import { pageMetadata } from "@/lib/metadata";
import { SITE_URL } from "@/lib/site";

export const revalidate = 300;

export async function generateStaticParams() {
  const papers = await listWhitePapers();
  return papers.map((paper) => ({ slug: paper.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const paper = await getWhitePaper(slug);
  if (!paper) return {};
  return pageMetadata({
    title: paper.seo.title,
    description: paper.seo.description,
    path: `/white-papers/${paper.slug}`,
  });
}

function paperSchema(paper: WhitePaper) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: paper.title,
    description: paper.seo.description,
    ...(paper.publishedAt ? { datePublished: paper.publishedAt } : {}),
    author: { "@type": "Organization", name: "Infeara Technologies", url: SITE_URL },
    publisher: {
      "@type": "Organization",
      name: "Infeara Technologies",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/infeara-logo.png` },
    },
    image: [`${SITE_URL}/white-papers/it-outsourcing-operations.svg`],
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/white-papers/${paper.slug}` },
    inLanguage: "en-IN",
  };
}

function sectionId(heading: string, index: number) {
  return `section-${index + 1}-${heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export default async function WhitePaperPage({ params }: Props) {
  const { slug } = await params;
  const paper = await getWhitePaper(slug);
  if (!paper) notFound();

  const others = (await listWhitePapers()).filter((item) => item.slug !== paper.slug).slice(0, 2);
  const crumbs = [
    { label: "White papers", href: "/white-papers" },
    { label: paper.title, href: `/white-papers/${paper.slug}` },
  ];

  return (
    <>
      <JsonLd data={paperSchema(paper)} />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageFrame>
        <section className="hero-surface border-b border-ivory/10">
          <div className="shell relative z-10 py-14 md:py-20">
            <Breadcrumbs items={crumbs} />
            <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
              <div>
                <p className="eyebrow text-coral">Infeara white paper · 2027 edition</p>
                <h1 className="mt-5 max-w-[19ch] font-display text-[clamp(2.1rem,4.5vw,4rem)] font-medium leading-[1.02] tracking-[-0.035em] text-ivory">
                  {paper.title}
                </h1>
                <p className="mt-6 max-w-[43rem] text-[1.02rem] leading-relaxed text-ivory/75">{paper.summary}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#paper-content" className="btn-solid text-sm">Read the white paper <span aria-hidden="true">↓</span></a>
                  <Link href="/contact" className="btn-outline text-sm">Discuss your IT requirements <span aria-hidden="true">→</span></Link>
                </div>
                <p className="mt-5 font-heading text-xs text-ivory/60">Published by Infeara Technologies · {paper.topic}</p>
              </div>
              <div className="flex min-w-0 items-center justify-center">
                <img
                  src="/white-papers/it-outsourcing-operations.svg"
                  alt="Illustration of connected IT infrastructure, cloud operations, cybersecurity and service support"
                  width="1600"
                  height="900"
                  className="block h-auto max-h-[27rem] w-full max-w-[42rem] object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        <section id="paper-content" className="bg-ivory py-14 md:py-20">
          <div className="shell grid min-w-0 grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
            <article className="min-w-0">
              <div className="mb-10 border-b border-navy/10 pb-8">
                <p className="eyebrow text-blue">Executive summary</p>
                <p className="mt-4 max-w-[52rem] text-lg leading-relaxed text-charcoal/80">{paper.summary}</p>
              </div>
              {paper.body.map((section, index) => (
                <section key={section.heading} id={sectionId(section.heading, index)} className="mb-12 scroll-mt-24">
                  <h2 className="font-display text-[clamp(1.45rem,2.3vw,2rem)] font-semibold leading-tight tracking-[-0.02em] text-navy">
                    {section.heading}
                  </h2>
                  <div className="mt-5 space-y-4 text-[1rem] leading-[1.85] text-charcoal/80">
                    {section.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
                  </div>
                  {section.bullets?.length ? (
                    <ul className="mt-5 list-disc space-y-2 pl-6 text-[0.98rem] leading-relaxed text-charcoal/80 marker:text-coral">
                      {section.bullets.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}
                    </ul>
                  ) : null}
                  {section.heading.toLowerCase().includes("transition") ? (
                    <figure className="my-8 overflow-hidden rounded-[var(--radius-card)] border border-navy/10 bg-white p-3">
                      <img src="/white-papers/it-outsourcing-transition.svg" alt="Five-stage IT outsourcing transition: discover, stabilise, handover, operate and improve" width="1200" height="360" className="h-auto w-full" />
                      <figcaption className="px-3 py-3 text-sm text-charcoal/65">Figure 1. A controlled transition with clear ownership and documented evidence.</figcaption>
                    </figure>
                  ) : null}
                </section>
              ))}
              <div className="mt-14 border-t border-navy/10 pt-8">
                <h2 className="font-display text-2xl font-semibold text-navy">About Infeara Technologies</h2>
                <p className="mt-4 leading-relaxed text-charcoal/80">
                  Infeara Technologies delivers IT infrastructure, managed IT, cybersecurity, cloud and datacentre-related services. Its service approach follows Assess, Stabilise, Operate and Improve, with agreed scope, documented responsibilities, controlled changes and service reporting.
                </p>
                <p className="mt-4 leading-relaxed text-charcoal/80">
                  Explore <Link href="/services/managed-it" className="font-semibold text-blue underline underline-offset-4">managed IT services</Link>, <Link href="/services/cybersecurity" className="font-semibold text-blue underline underline-offset-4">cybersecurity</Link>, and <Link href="/services/cloud-datacenter" className="font-semibold text-blue underline underline-offset-4">cloud and datacentre services</Link>, or <Link href="/contact" className="font-semibold text-blue underline underline-offset-4">contact Infeara</Link> to discuss your requirements.
                </p>
                <p className="mt-6 text-sm leading-relaxed text-charcoal/60">
                  Editorial note: This white paper is for general business and technology education. Service scope, regulatory obligations, commercial terms and security requirements should be assessed against each organisation’s circumstances. SLA response targets and performance outcomes must be agreed and evidenced for each engagement.
                </p>
              </div>
            </article>

            <aside className="box-border h-fit w-full min-w-0 max-w-full overflow-hidden border-t border-navy/15 bg-white px-5 py-6 sm:px-6 lg:sticky lg:top-28">
              <p className="eyebrow text-blue">In this paper</p>
              <nav aria-label="White paper contents" className="mt-5 grid min-w-0 gap-3">
                {paper.body.map((section, index) => (
                  <a key={section.heading} href={`#${sectionId(section.heading, index)}`} className="block min-w-0 max-w-full break-words text-sm leading-relaxed text-charcoal/75 [overflow-wrap:anywhere] transition-colors hover:text-blue">
                    <span className="mr-2 font-semibold tabular-nums text-blue/70">{String(index + 1).padStart(2, "0")}</span>{section.heading.replace(/^\d+\.\s*/, "")}
                  </a>
                ))}
              </nav>
              <div className="mt-7 min-w-0 border-t border-navy/10 pt-6">
                <p className="text-sm leading-relaxed text-charcoal/70">Need help evaluating an outsourcing model or service scope?</p>
                <Link href="/contact" className="mt-4 inline-flex font-heading text-sm font-semibold text-blue hover:text-navy">Talk to Infeara <span aria-hidden="true">→</span></Link>
              </div>
            </aside>
          </div>
        </section>

        {others.length > 0 ? (
          <section className="border-t border-navy/10 bg-ivory py-20 md:py-24">
            <div className="shell">
              <SectionHeading eyebrow="Keep reading" title="More white papers." />
              <div className="mt-10 grid gap-5 md:grid-cols-2">
                {others.map((item) => <WhitePaperCard key={item.slug} paper={item} />)}
              </div>
            </div>
          </section>
        ) : null}
        <CtaBand
          title="Want to talk it through?"
          body="If the paper describes something you are dealing with, a short conversation will establish what is actually happening where you work."
          primary={{ label: "Talk to an expert", href: "/contact" }}
          secondary={{ label: "All white papers", href: "/white-papers" }}
        />
      </PageFrame>
    </>
  );
}
