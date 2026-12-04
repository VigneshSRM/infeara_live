import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArticleByline } from "@/components/site/ArticleByline";
import { Breadcrumbs, breadcrumbSchema } from "@/components/site/Breadcrumbs";
import { CtaBand } from "@/components/site/CtaBand";
import { PageFrame } from "@/components/site/PageFrame";
import { PaperContentsAside, PaperContentsDisclosure } from "@/components/site/PaperContents";
import { ProcessFigure } from "@/components/site/ProcessFigure";
import { SectionHeading } from "@/components/site/SectionHeading";
import { WhitePaperCard } from "@/components/site/WhitePaperCard";
import { getWhitePaper, listWhitePapers } from "@/lib/content";
import {
  figureSectionIndex,
  isFaqHeading,
  paperArt,
  paperReadingMinutes,
  sectionId,
  splitQuestion,
  type PaperArt,
} from "@/lib/content/white-paper-presentation";
import { formatFileSize, type WhitePaper } from "@/lib/content/white-papers";
import { pageMetadata } from "@/lib/metadata";
import { SITE_URL } from "@/lib/site";

// One page per white paper, with its own address and SEO fields, managed in the admin (Admin → Resources → White
// papers). A paper is written out on this page (its sections) and may also have a PDF; a paper that is only a PDF
// opens the file from here. Pages that exist at build time are built ahead; one published later is rendered on its
// first visit; anything else is a 404.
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

function paperSchema(paper: WhitePaper, art: PaperArt | null) {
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
    // Only a paper that has its own picture names one: another paper must not claim this one's.
    ...(art ? { image: [`${SITE_URL}${art.cover.src}`] } : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/white-papers/${paper.slug}` },
    inLanguage: "en-IN",
  };
}

const linkClass = "font-semibold text-blue underline underline-offset-4 hover:text-navy";

export default async function WhitePaperPage({ params }: Props) {
  const { slug } = await params;
  const paper = await getWhitePaper(slug);
  if (!paper) notFound();

  const art = paperArt(paper.slug);
  const hasArticle = paper.body.length > 0;
  const figureAt = figureSectionIndex(art?.figure, paper.body);
  const pdfSize = formatFileSize(paper.fileSizeBytes);
  const others = (await listWhitePapers()).filter((item) => item.slug !== paper.slug).slice(0, 2);
  const crumbs = [
    { label: "White papers", href: "/white-papers" },
    { label: paper.title, href: `/white-papers/${paper.slug}` },
  ];

  return (
    <>
      <JsonLd data={paperSchema(paper, art)} />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageFrame>
        <section className="hero-surface border-b border-ivory/10">
          {/* With a picture the band has no bottom padding: the people in it are cut at the waist and stand on the
              bottom edge of the band (the picture's backdrop is the band's own colour). The text keeps its own. */}
          <div className={`shell relative z-10 pt-14 md:pt-20 ${art ? "" : "pb-14 md:pb-20"}`}>
            <Breadcrumbs items={crumbs} />
            <div className={`mt-8 grid gap-10 ${art ? "lg:grid-cols-[1.15fr_.85fr] lg:items-end lg:gap-14" : ""}`}>
              <div className={`min-w-0 ${art ? "lg:pb-20" : ""}`}>
                <p className="inline-flex rounded-sm border border-ivory/20 bg-ivory/5 px-3 py-1 font-heading text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/80">
                  {paper.topic ? `${paper.topic} white paper` : "White paper"}
                </p>
                <h1 className="mt-5 max-w-[30ch] font-display text-[clamp(1.85rem,3.3vw,2.9rem)] font-medium leading-[1.06] tracking-[-0.03em] text-ivory">
                  {paper.title}
                </h1>
                <p className="mt-6 max-w-[44rem] text-[1.02rem] leading-relaxed text-ivory/75">{paper.summary}</p>

                {/* The two buttons for a dark band: the solid and outline ones are for light pages and vanish here. */}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {hasArticle ? (
                    <a href="#paper-content" className="btn-primary text-sm">
                      Read the white paper
                      <span aria-hidden="true">↓</span>
                    </a>
                  ) : paper.fileUrl ? (
                    <a href={paper.fileUrl} target="_blank" rel="noopener noreferrer" className="btn-primary text-sm">
                      Open the paper
                      <span className="sr-only"> (opens in a new tab)</span>
                      <span aria-hidden="true">→</span>
                    </a>
                  ) : null}
                  <Link href="/contact" className="btn-ghost text-sm">
                    Discuss your IT requirements
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>

                <ArticleByline publishedAt={paper.publishedAt} minutes={hasArticle ? paperReadingMinutes(paper) : null} />
              </div>

              {art ? (
                <figure className="min-w-0 md:max-w-[36rem] lg:max-w-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.cover.src}
                    alt={art.cover.alt}
                    width={art.cover.width}
                    height={art.cover.height}
                    className="block h-auto w-full"
                  />
                </figure>
              ) : null}
            </div>
          </div>
        </section>

        <section id="paper-content" className="scroll-mt-20 bg-ivory py-14 md:py-20">
          <div
            className={`shell grid items-start gap-x-12 gap-y-8 ${
              hasArticle ? "lg:grid-cols-[minmax(0,46rem)_17rem] lg:justify-between" : ""
            }`}
          >
            {hasArticle ? <PaperContentsDisclosure sections={paper.body} /> : null}

            <article className="min-w-0">
              {hasArticle ? (
                <>
                  {paper.fileUrl ? (
                    <p className="mb-10 border-b border-navy/10 pb-6 text-[0.92rem] leading-relaxed text-charcoal/75">
                      Prefer to read it offline?{" "}
                      <a href={paper.fileUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        Open the PDF{pdfSize ? ` (${pdfSize})` : ""}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </p>
                  ) : null}

                  {paper.body.map((section, index) => {
                    const questions = isFaqHeading(section.heading);
                    return (
                      <section
                        key={`${index}-${section.heading}`}
                        id={sectionId(section.heading, index)}
                        className="mt-12 scroll-mt-36 border-t border-navy/10 pt-9 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0 md:scroll-mt-28"
                      >
                        <h2 className="font-display text-[clamp(1.4rem,2.2vw,1.85rem)] font-semibold leading-tight tracking-[-0.02em] text-navy">
                          {section.heading}
                        </h2>
                        <div className="mt-5 space-y-4 text-[1.02rem] leading-[1.8] text-charcoal/80">
                          {section.paragraphs.map((paragraph, paragraphIndex) => {
                            const split = questions ? splitQuestion(paragraph) : null;
                            return split ? (
                              <p key={paragraphIndex}>
                                <strong className="font-semibold text-navy">{split.question}</strong> {split.answer}
                              </p>
                            ) : (
                              <p key={paragraphIndex}>{paragraph}</p>
                            );
                          })}
                        </div>
                        {section.bullets?.length ? (
                          <ul className="mt-5 list-disc space-y-2 pl-6 text-[1rem] leading-[1.75] text-charcoal/80 marker:text-coral">
                            {section.bullets.map((bullet, bulletIndex) => (
                              <li key={bulletIndex}>{bullet}</li>
                            ))}
                          </ul>
                        ) : null}
                        {art?.figure && index === figureAt ? (
                          <ProcessFigure
                            label={art.figure.label}
                            stages={art.figure.stages}
                            caption={art.figure.caption}
                            number={1}
                          />
                        ) : null}
                      </section>
                    );
                  })}
                </>
              ) : (
                <div className="max-w-[42rem]">
                  <p className="eyebrow text-blue">The paper</p>
                  {paper.fileUrl ? (
                    <>
                      <p className="mt-4 text-[0.96rem] leading-relaxed text-charcoal/75">
                        Open it straight from here. There is no form to fill in first.
                      </p>
                      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <a href={paper.fileUrl} target="_blank" rel="noopener noreferrer" className="btn-solid text-sm">
                          Open the paper
                          <span className="sr-only"> (opens in a new tab)</span>
                          <span aria-hidden="true">→</span>
                        </a>
                        {paper.fileName || pdfSize ? (
                          <p className="font-heading text-[0.78rem] text-charcoal/70">
                            {paper.fileName ?? ""}
                            {paper.fileName && pdfSize ? <span aria-hidden="true"> · </span> : null}
                            {pdfSize}
                          </p>
                        ) : null}
                      </div>
                    </>
                  ) : (
                    <p className="mt-4 text-[0.96rem] leading-relaxed text-charcoal/75">
                      The file for this paper is not available right now. Please{" "}
                      <Link href="/contact" className="underline underline-offset-4 hover:text-blue">
                        get in touch
                      </Link>{" "}
                      and we will send it to you.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-14 border-t border-navy/10 pt-8">
                <h2 className="font-display text-2xl font-semibold text-navy">About Infeara Technologies</h2>
                <p className="mt-4 leading-relaxed text-charcoal/80">
                  Infeara Technologies delivers IT infrastructure, managed IT, cybersecurity, cloud and datacentre-related services. Its service approach follows Assess, Stabilise, Operate and Improve, with agreed scope, documented responsibilities, controlled changes and service reporting.
                </p>
                <p className="mt-4 leading-relaxed text-charcoal/80">
                  Explore{" "}
                  <Link href="/services/managed-it" className={linkClass}>managed IT services</Link>,{" "}
                  <Link href="/services/cybersecurity" className={linkClass}>cybersecurity</Link>, and{" "}
                  <Link href="/services/cloud-datacenter" className={linkClass}>cloud and datacentre services</Link>, or{" "}
                  <Link href="/contact" className={linkClass}>contact Infeara</Link> to discuss your requirements.
                </p>
                <p className="mt-6 text-sm leading-relaxed text-charcoal/70">
                  Editorial note: This white paper is for general business and technology education. Service scope, regulatory obligations, commercial terms and security requirements should be assessed against each organisation’s circumstances. SLA response targets and performance outcomes must be agreed and evidenced for each engagement.
                </p>
              </div>
            </article>

            {hasArticle ? <PaperContentsAside sections={paper.body} /> : null}
          </div>
        </section>

        {others.length > 0 ? (
          <section className="border-t border-navy/10 bg-ivory py-20 md:py-24">
            <div className="shell">
              <SectionHeading eyebrow="Keep reading" title="More white papers." />
              <div className="mt-10 grid gap-5 md:grid-cols-2">
                {others.map((item) => (
                  <WhitePaperCard key={item.slug} paper={item} />
                ))}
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
