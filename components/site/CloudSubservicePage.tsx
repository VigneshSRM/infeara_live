import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema, Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CtaBand } from "@/components/site/CtaBand";
import { FaqList, faqSchema } from "@/components/site/FaqList";
import { Figure } from "@/components/site/Figure";
import { PageFrame } from "@/components/site/PageFrame";
import { SectionHeading } from "@/components/site/SectionHeading";
import { SubserviceCard } from "@/components/site/SubserviceCard";
import { SubserviceDiagram } from "@/components/site/SubserviceDiagram";
import { subservicePath, type SubService } from "@/lib/content/subservice-model";
import { lowerName } from "@/lib/content/names";
import { SITE_URL } from "@/lib/site";
import { serviceArea } from "@/lib/seo/service-area";

/** `related` is a short row of the other published sub-services under Cloud & Datacenter. */
export function CloudSubservicePage({ service, related }: { service: SubService; related: SubService[] }) {
  const path = subservicePath(service.parentSlug, service.slug);
  const crumbs = [
    { label: "Services", href: "/services" },
    { label: "Cloud & Datacenter", href: "/services/cloud-datacenter" },
    { label: service.name, href: path },
  ];
  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.name,
    description: service.seo.description,
    url: `${SITE_URL}${path}`,
    provider: { "@type": "Organization", name: "Infeara Technologies", url: SITE_URL },
    areaServed: serviceArea,
    isPartOf: { "@type": "Service", name: "Cloud & Datacenter", url: `${SITE_URL}/services/cloud-datacenter` },
  };

  return (
    <>
      <JsonLd data={schema} />
      <JsonLd data={faqSchema(service.faqs)} />
      <JsonLd data={breadcrumbSchema(crumbs)} />
      <PageFrame>
        <section className="hero-surface border-b border-ivory/10">
          <div className="shell relative z-10 py-10 md:py-16">
            <Breadcrumbs items={crumbs} />
            <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1fr_0.82fr] lg:gap-14">
              <div className="order-1 lg:order-2">
                <Figure seed={service.figure.seed} layout="wide" label={service.figure.label} caption={service.figure.caption} preload />
              </div>
              <div className="order-2 lg:order-1">
                <p className="eyebrow text-ivory/80">{service.tagline}</p>
                <h1 className="mt-4 max-w-[20ch] font-display text-[clamp(2.1rem,4.2vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-ivory">{service.name}</h1>
                <p className="mt-6 max-w-[42rem] text-[1.02rem] leading-relaxed text-ivory/75">{service.summary}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/contact" className="btn-primary text-sm">Discuss this service <span aria-hidden="true">→</span></Link>
                  <Link href="/services/cloud-datacenter" className="btn-ghost text-sm">Cloud & Datacenter overview</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-ivory py-20 md:py-28">
          <div className="shell grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
            <div>
              <SectionHeading eyebrow="Overview" title={`${service.name}, in practice.`} intro={service.intro} />
              <div className="mt-10 border-t border-navy/10">
                {service.deliverables.map((item, index) => (
                  <div key={`${index}-${item.title}`} className="grid gap-3 border-b border-navy/10 py-6 sm:grid-cols-[2rem_1fr] sm:gap-5">
                    <span className="font-display text-sm text-blue">{String(index + 1).padStart(2, "0")}</span>
                    <div><h2 className="font-heading text-[1rem] font-semibold text-navy">{item.title}</h2><p className="mt-2 text-[0.92rem] leading-relaxed text-charcoal/70">{item.body}</p></div>
                  </div>
                ))}
              </div>
            </div>
              <div className="lg:sticky lg:top-28">
                <div className="rounded-[var(--radius-card)] border border-navy/10 bg-ivory p-6 md:p-8">
                  <p className="eyebrow text-blue">Expected outcomes</p>
                  <ul className="mt-5 space-y-3">{service.outcomes.map((outcome, index) => <li key={`${index}-${outcome}`} className="flex items-start gap-3 text-[0.9rem] leading-relaxed text-charcoal/75"><span aria-hidden="true" className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-blue/60" />{outcome}</li>)}</ul>
                </div>
              </div>
          </div>
        </section>

        <SubserviceDiagram
          service={service}
          intro="A practical lifecycle with clear ownership and review at each stage."
          imageCaption={`A four-stage service infographic for ${service.name}, from initial planning through operational review.`}
        />

        <section className="border-y border-navy/10 bg-ivory py-20 md:py-28">
          <div className="shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <SectionHeading eyebrow="Questions" title="What teams ask before we start." intro="Scope, access, responsibilities and expected outputs are agreed before an engagement begins." />
            <FaqList items={service.faqs} idPrefix={`${service.slug}-faq`} />
          </div>
        </section>

        {related.length > 0 ? (
        <section className="bg-ivory py-16 md:py-24">
          <div className="shell">
            <SectionHeading eyebrow="Related cloud services" title="Connected capabilities, one cloud plan." intro="Explore adjacent areas that can be combined where your environment needs a joined-up approach." />
            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item, index) => <SubserviceCard key={item.slug} href={subservicePath(item.parentSlug, item.slug)} title={item.name} summary={item.summary} index={index} />)}
            </div>
          </div>
        </section>
        ) : null}

        <CtaBand title={`Plan your ${lowerName(service.name)} engagement.`} body="Share your cloud environment, operating priorities and the outcome you want. We will agree a practical scope and next step." primary={{ label: "Talk to a cloud expert", href: "/contact" }} secondary={{ label: "Back to Cloud & Datacenter", href: "/services/cloud-datacenter" }} />
      </PageFrame>
    </>
  );
}
