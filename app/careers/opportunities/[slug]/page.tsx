import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ApplicationForm } from "@/components/site/ApplicationForm";
import { Breadcrumbs, breadcrumbSchema } from "@/components/site/Breadcrumbs";
import { CtaBand } from "@/components/site/CtaBand";
import { PageFrame } from "@/components/site/PageFrame";
import { SectionHeading } from "@/components/site/SectionHeading";
import { getOpenRole, listOpenRoles } from "@/lib/content";
import {
  dayLabel,
  descriptionParagraphs,
  employmentTypeLabel,
  locationLabel,
  rolePath,
} from "@/lib/content/careers";
import { company } from "@/lib/content/site";
import { pageMetadata } from "@/lib/metadata";
import { jobPostingSchema } from "@/lib/seo/schema";
import { SITE_URL } from "@/lib/site";

// One page for each open role, so a role has its own address, its own search listing and its own
// JobPosting data. Roles are managed in the admin (Admin → Careers). Pages that exist at build time are
// built ahead; a role published later is rendered on its first visit; anything else, including a role that
// has closed or been taken down, is a 404. The database stops returning a role once its closing day has
// passed, so a closed role leaves within five minutes without anyone touching the site.
export const revalidate = 300;

export async function generateStaticParams() {
  const roles = await listOpenRoles();
  return roles.map((role) => ({ slug: role.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const role = await getOpenRole(slug);
  if (!role) return {};

  return pageMetadata({
    title: role.seo.title,
    description: role.seo.description,
    path: rolePath(role.slug),
  });
}

const heading = "font-heading text-[10px] font-semibold uppercase tracking-[0.18em] text-charcoal/75";

export default async function RolePage({ params }: Props) {
  const { slug } = await params;
  const role = await getOpenRole(slug);
  if (!role) notFound();

  const roles = await listOpenRoles();
  // The form's menu lists every open role; this one is always in it, even if the two reads disagree.
  const formRoles = roles.some((item) => item.slug === role.slug) ? roles : [role, ...roles];

  const crumbs = [
    { label: "Careers", href: "/careers" },
    { label: "Opportunities", href: "/careers/opportunities" },
    { label: role.title, href: rolePath(role.slug) },
  ];

  const paragraphs = descriptionParagraphs(role.description);
  const facts = [
    { label: "Team", value: role.team },
    { label: "Location", value: locationLabel(role) },
    { label: "Type", value: employmentTypeLabel[role.type] },
    ...(role.experience ? [{ label: "Experience", value: role.experience }] : []),
    ...(role.closesOn ? [{ label: "Apply by", value: dayLabel(role.closesOn) }] : []),
  ];

  return (
    <>
      <JsonLd
        data={jobPostingSchema({
          siteUrl: SITE_URL,
          path: rolePath(role.slug),
          title: role.title,
          summary: role.summary,
          paragraphs,
          responsibilities: role.responsibilities,
          requirements: role.requirements,
          type: role.type,
          remote: role.remote,
          postedOn: role.postedOn,
          closesOn: role.closesOn,
          organization: { name: company.name, city: company.city, region: company.region },
        })}
      />
      <JsonLd data={breadcrumbSchema(crumbs)} />

      <PageFrame>
        <section className="hero-surface border-b border-ivory/10">
          <div className="shell relative z-10 py-16 md:py-24">
            <Breadcrumbs items={crumbs} />

            <p className="mt-8 inline-flex rounded-sm border border-ivory/20 bg-ivory/5 px-3 py-1 font-heading text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory/80">
              Open role · {role.team}
            </p>

            <h1 className="mt-5 max-w-[26ch] font-display text-[clamp(2rem,4.2vw,3.5rem)] font-medium leading-[1.03] tracking-[-0.03em] text-ivory">
              {role.title}
            </h1>

            <p className="mt-6 max-w-[44rem] text-[1rem] leading-relaxed text-ivory/80">{role.summary}</p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="#apply" className="btn-primary text-sm">
                Apply for this role
                <span aria-hidden="true">→</span>
              </Link>
              <Link href="/careers/opportunities" className="btn-ghost text-sm">
                All open roles
              </Link>
            </div>
          </div>
        </section>

        <article className="bg-ivory py-16 md:py-24">
          <div className="shell grid gap-12 lg:grid-cols-[minmax(0,42rem)_1fr] lg:gap-20">
            <div>
              {paragraphs.length > 0 ? (
                <section className="border-t border-navy/10 pt-6">
                  <h2 className={heading}>About the role</h2>
                  <div className="mt-4 space-y-4">
                    {paragraphs.map((paragraph, index) => (
                      <p key={`${index}-${paragraph.slice(0, 24)}`} className="whitespace-pre-line text-[1rem] leading-[1.75] text-charcoal/80">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </section>
              ) : null}

              {role.responsibilities.length > 0 ? (
                <section className="mt-10 border-t border-navy/10 pt-6">
                  <h2 className={heading}>What you will do</h2>
                  <ul className="mt-4 space-y-3">
                    {role.responsibilities.map((item, index) => (
                      <li key={`${index}-${item}`} className="flex items-start gap-3 text-[1rem] leading-[1.7] text-charcoal/80">
                        <span aria-hidden="true" className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-blue/60" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {role.requirements.length > 0 ? (
                <section className="mt-10 border-t border-navy/10 pt-6">
                  <h2 className={heading}>What we are looking for</h2>
                  <ul className="mt-4 space-y-3">
                    {role.requirements.map((item, index) => (
                      <li key={`${index}-${item}`} className="flex items-start gap-3 text-[1rem] leading-[1.7] text-charcoal/80">
                        <span aria-hidden="true" className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-blue/60" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>

            <aside className="space-y-6">
              <div className="rounded-[var(--radius-card)] border border-blue/20 bg-ivory p-7">
                <p className="eyebrow text-blue">The role at a glance</p>
                <dl className="mt-5 space-y-4">
                  {facts.map((fact) => (
                    <div key={fact.label} className="border-t border-navy/10 pt-3">
                      <dt className="font-heading text-[10px] uppercase tracking-[0.16em] text-charcoal/55">{fact.label}</dt>
                      <dd className="mt-1 text-[0.94rem] leading-relaxed text-charcoal/85">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
                <Link href="#apply" className="btn-solid mt-7 w-full justify-center text-sm">
                  Apply for this role
                  <span aria-hidden="true">→</span>
                </Link>
              </div>

              <div className="rounded-[var(--radius-card)] border border-navy/10 bg-ivory p-7">
                <p className="eyebrow text-blue">How we hire</p>
                <p className="mt-4 text-[0.92rem] leading-relaxed text-charcoal/75">
                  Application review, a technical conversation, a practical discussion and a written offer, with
                  feedback at each stage. A person reads every application.
                </p>
                <Link href="/careers" className="link-arrow mt-6">
                  About careers at Infeara <span aria-hidden="true">→</span>
                </Link>
              </div>
            </aside>
          </div>
        </article>

        <section id="apply" className="scroll-mt-28 border-t border-navy/10 bg-ivory py-20 md:py-24">
          <div className="shell grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <SectionHeading
                eyebrow="Apply"
                title={`Apply for ${role.title}.`}
                intro="Tell us what you have operated and one thing you changed that stayed changed. The engineering team reads every application."
              />

              <div className="mt-9 space-y-4 border-t border-navy/10 pt-6 text-[0.9rem] leading-relaxed text-charcoal/75">
                <p>
                  We do not accept attachments through this form. Share a hosted CV, a LinkedIn profile or a portfolio
                  URL instead.
                </p>
                <p>
                  Your details are used to assess this application and are not added to a marketing list. The{" "}
                  <Link href="/legal/privacy-policy" className="text-blue underline decoration-blue/30 underline-offset-4">
                    privacy policy
                  </Link>{" "}
                  sets out retention and your rights.
                </p>
              </div>
            </div>

            <div>
              <ApplicationForm roles={formRoles} defaultRole={role.title} />
            </div>
          </div>
        </section>

        <CtaBand
          title="Not the right role?"
          body="See every open role, or read how the teams are organised and how we hire."
          primary={{ label: "All open roles", href: "/careers/opportunities" }}
          secondary={{ label: "Careers at Infeara", href: "/careers" }}
        />
      </PageFrame>
    </>
  );
}
