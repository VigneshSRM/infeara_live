// Wording that changed after the daily SEO/AEO report of 13 December 2026 (checked on 14 December 2026).
// Import-free, so the migration generator and the unit tests can load it as it is.
//
// What changed, and why:
//
//   * The two guides published on 29 November (the IFSCA circular and CERT-In advisory CIAD-2026-0062) ended with
//     "Contact Infeara Technologies: https://www.infeara.com/contact" as plain text. A guide's text was shown
//     exactly as typed, so the address could not be clicked. Guides are now read with the same text conventions
//     as a blog post (components/site/BlogBody.tsx), and that line is a link.
//   * Both guides now end with the primary documents they summarise, each opened on 14 December 2026. The IFSCA
//     guide also says what paragraph 5 of the circular limits (it applies paragraphs 4(b) to 4(e) to advisories
//     issued on or after 25 November 2026). That sentence was read in the text of the circular as published by
//     TaxGuru; the PDF itself could not be opened with the tools available, so the owner should check it against
//     https://ifsca.gov.in before the migration is applied.
//   * The IFSCA guide's search title and description are rewritten (196 impressions and one click in the report).
//   * The three older guides gain one contextual link each to the service page that does what the guide describes,
//     and the backup guide names the two figures a restore test is compared with (RTO and RPO) with NIST's
//     definitions. None of this adds a figure, a client or a promise.
//   * The managed IT page gains one question, "What is the difference between IT support and managed IT
//     services?", answered only with what the page and the SLA already say. The page did not use the words
//     "IT support" at all, which is how many people search for it.
//
// Nothing here changes a page by itself. The database is the source of the live site: the migration made from
// this file (scripts/generate-seo-followups-migration.mjs) changes a row only while it still reads as it did on
// 14 December 2026, and the code fallback (used only while the database cannot answer) shows the same wording
// through withInsightFollowups() and withSupportFaq() below.

export type Paragraphs = readonly string[];
export type SectionChange = { heading: string; from: Paragraphs; to: Paragraphs };
export type NewSection = { heading: string; paragraphs: Paragraphs };

const IFSCA_CIRCULAR = "https://ifsca.gov.in/Legal/Index?MId=DFLOIsPqR10=";
const CERT_IN_ADVISORIES = "https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADVLIST";
const CERT_IN_CIAD_2026_0062 = "https://www.cert-in.org.in/s2cMainServlet?pageid=PUBVLNOTES02&VLCODE=CIAD-2026-0062";
const CERT_IN_DIRECTIONS = "https://www.cert-in.org.in/Directions70B.jsp";
const NIST_SP_800_34 = "https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final";

export const seoFollowups = {
  ifsca: {
    slug: "ifsca-cert-in-advisory-compliance-requirements-2026",
    seoTitle: {
      from: "IFSCA CERT-In Compliance: Dec 2026 Requirements",
      to: "IFSCA CERT-In Circular: 25 December 2026 Deadline",
    },
    seoDescription: {
      from: "Understand IFSCA's November 2026 circular, CERT-In advisory tracking, vulnerability remediation, audit evidence and the 25 December compliance deadline.",
      to: "IFSCA's 25 November 2026 circular gives IFSC regulated entities 30 days to set up CERT-In advisory tracking. What it requires, and the records to keep.",
    },
    changes: [
      {
        heading: "1. What has changed?",
        from: [
          "The circular requires IFSC regulated entities to ensure compliance with applicable CERT-In advisories and vulnerability notes. This responsibility extends beyond systems directly owned by an organisation.",
          "Relevant systems include business applications and enterprise platforms, network infrastructure and security devices, cloud-hosted environments, servers and operating systems, infrastructure operated by external service providers, and systems managed by parent or group entities.",
          "The regulated entity retains responsibility for ensuring compliance, irrespective of ownership, hosting or operational management arrangements.",
        ],
        to: [
          "The circular requires IFSC regulated entities to ensure compliance with applicable CERT-In advisories and vulnerability notes. This responsibility extends beyond systems directly owned by an organisation.",
          "Relevant systems include business applications and enterprise platforms, network infrastructure and security devices, cloud-hosted environments, servers and operating systems, infrastructure operated by external service providers, and systems managed by parent or group entities.",
          "The regulated entity retains responsibility for ensuring compliance, irrespective of ownership, hosting or operational management arrangements.",
          "Paragraph 5 limits the duties in paragraphs 4(b) to 4(e) (assessing each advisory, applying countermeasures, documenting delays and keeping records) to advisories and vulnerability notes that CERT-In issues on or after the date of the circular, 25 November 2026. The mechanism in paragraph 4(a) is what has to be in place within 30 days.",
        ],
      },
      {
        heading: "How Infeara Technologies can help",
        from: [
          "Infeara Technologies provides cybersecurity and IT infrastructure services covering vulnerability assessment, penetration testing, network security audits, firewall audits, infrastructure security reviews and managed IT operations.",
          "Organisations looking to strengthen their vulnerability management and infrastructure security processes can discuss their requirements with our team. Contact Infeara Technologies: https://www.infeara.com/contact",
        ],
        to: [
          "Infeara Technologies provides cybersecurity and IT infrastructure services covering [vulnerability assessment](/services/cybersecurity/vulnerability-assessment), [penetration testing](/services/cybersecurity/penetration-testing), network security audits, firewall audits, infrastructure security reviews and [managed IT operations](/services/managed-it).",
          "Organisations looking to strengthen their vulnerability management and infrastructure security processes can discuss their requirements with our team through the [contact page](/contact).",
        ],
      },
    ] satisfies SectionChange[],
    append: {
      heading: "Sources",
      paragraphs: [
        "The documents this guide summarises, opened on 14 December 2026:",
        `- [IFSCA circular IFSCA-CSD/MSC/05/2026-DCS, 25 November 2026: adherence to CERT-In advisories and vulnerability notes](${IFSCA_CIRCULAR})`,
        `- [CERT-In advisories and vulnerability notes](${CERT_IN_ADVISORIES})`,
        `- [CERT-In directions under Section 70B of the Information Technology Act, 2000](${CERT_IN_DIRECTIONS})`,
        "This guide is a summary for planning, not legal advice. Read the circular itself, and take advice where needed, before relying on it for a compliance decision.",
      ],
    } satisfies NewSection,
  },

  aiAttacks: {
    slug: "ai-driven-agentic-attacks-business-payment-security",
    changes: [
      {
        heading: "How Infeara Technologies can help",
        from: [
          "Infeara Technologies provides cybersecurity and IT infrastructure services to help organisations identify security weaknesses, strengthen access controls and improve infrastructure resilience.",
          "Our relevant service areas include Vulnerability Assessment and Penetration Testing, Network Security Audits, Application Security Audits, Firewall and Infrastructure Security Audits, Cloud Security Audits, and Managed IT and security operations.",
          "Contact Infeara Technologies: https://www.infeara.com/contact",
        ],
        to: [
          "Infeara Technologies provides cybersecurity and IT infrastructure services to help organisations identify security weaknesses, strengthen access controls and improve infrastructure resilience.",
          "Our relevant service areas include [Vulnerability Assessment](/services/cybersecurity/vulnerability-assessment) and [Penetration Testing](/services/cybersecurity/penetration-testing), Network Security Audits, Application Security Audits, Firewall and Infrastructure Security Audits, Cloud Security Audits, and [Managed IT](/services/managed-it) and security operations.",
          "To discuss your requirements, use the [contact page](/contact).",
        ],
      },
    ] satisfies SectionChange[],
    append: {
      heading: "Sources",
      paragraphs: [
        "The documents this guide summarises, opened on 14 December 2026:",
        `- [CERT-In Advisory CIAD-2026-0062, 20 November 2026: abuse of business payment workflows and AI-driven agentic offensive frameworks](${CERT_IN_CIAD_2026_0062})`,
        `- [CERT-In directions under Section 70B of the Information Technology Act, 2000](${CERT_IN_DIRECTIONS})`,
      ],
    } satisfies NewSection,
  },

  /** The three guides that shipped with the site: one contextual link each (the database holds the seeded text). */
  guides: [
    {
      slug: "what-managed-it-actually-covers",
      changes: [
        {
          heading: "What should be written down",
          from: [
            "A managed IT agreement should name the systems covered, the monitoring in place, the response time per severity, the escalation path, the reporting cadence and the exclusions. If any of those are left to interpretation, the relationship will be managed by expectation rather than by contract.",
          ],
          to: [
            "A managed IT agreement should name the systems covered, the monitoring in place, the response time per severity, the escalation path, the reporting cadence and the exclusions. If any of those are left to interpretation, the relationship will be managed by expectation rather than by contract.",
            "Infeara's [managed IT services](/services/managed-it) page sets out what that service covers, what it leaves out and how support is run.",
          ],
        },
      ] satisfies SectionChange[],
    },
    {
      slug: "three-questions-before-a-cloud-migration",
      changes: [
        {
          heading: "How you get back",
          from: [
            "Each phase needs a rollback position: the previous environment kept intact, the data state recorded, and a tested way to return. Without it, the first unexpected failure turns a planned migration into an incident.",
          ],
          to: [
            "Each phase needs a rollback position: the previous environment kept intact, the data state recorded, and a tested way to return. Without it, the first unexpected failure turns a planned migration into an incident.",
            "Infeara's [cloud and datacenter services](/services/cloud-datacenter) cover hosting, monitoring, disaster recovery and cost optimisation.",
          ],
        },
      ] satisfies SectionChange[],
    },
    {
      slug: "a-backup-is-not-a-recovery-plan",
      changes: [
        {
          heading: "The only useful test",
          from: [
            "Restore into an isolated environment and record how long it takes and what is missing. That produces two numbers a business can act on: the recovery point, meaning how much data is lost, and the recovery time, meaning how long the system is unavailable.",
          ],
          to: [
            "Restore into an isolated environment and record how long it takes and what is missing. That produces two numbers a business can act on: the recovery point, meaning how much data is lost, and the recovery time, meaning how long the system is unavailable.",
            `The targets those two numbers are compared with are the recovery point objective (RPO) and the recovery time objective (RTO). [NIST's contingency planning guide](${NIST_SP_800_34}) defines the RTO as the longest a system resource can stay unavailable before the impact becomes unacceptable, and the RPO as the point in time, before the outage, to which data must be recovered. A restore test shows whether the real figures meet them.`,
          ],
        },
        {
          heading: "What to fix first",
          from: [
            "Start with the systems whose loss would stop the business, verify an off-site copy exists, and put a date on the calendar for the next restore test. A plan that has never been executed is a document, not a capability.",
          ],
          to: [
            "Start with the systems whose loss would stop the business, verify an off-site copy exists, and put a date on the calendar for the next restore test. A plan that has never been executed is a document, not a capability.",
            "Backup checks and restore tests are part of [managed IT](/services/managed-it), and recovery design for cloud and datacenter workloads is covered under [cloud disaster recovery and business continuity](/services/cloud-datacenter/cloud-disaster-recovery-business-continuity).",
          ],
        },
      ] satisfies SectionChange[],
    },
  ],

  /** One question for /services/managed-it, added after the nine it already has. */
  supportFaq: {
    service: "managed-it",
    question: "What is the difference between IT support and managed IT services?",
    answer:
      "IT support responds when something is reported. Managed IT services also cover the work that happens before anything is reported: monitoring, patching, backup checks and restore tests, with a named owner, an escalation path and a monthly report. Requests and incidents are handled within the same agreement, to the response targets set per client in the service schedule.",
  },
};

type GuideShape = { slug: string; body: { heading: string; paragraphs: string[] }[] };

/** The guides that shipped with the site, with the contextual links added where they still read as seeded. */
export function withInsightFollowups<T extends GuideShape>(list: readonly T[]): T[] {
  return list.map((guide) => {
    const entry = seoFollowups.guides.find((item) => item.slug === guide.slug);
    if (!entry) return guide;
    return {
      ...guide,
      body: guide.body.map((section) => {
        const change = entry.changes.find(
          (item) =>
            item.heading === section.heading &&
            item.from.length === section.paragraphs.length &&
            item.from.every((line, index) => line === section.paragraphs[index]),
        );
        return change ? { ...section, paragraphs: [...change.to] } : section;
      }),
    };
  });
}

/** The managed IT page with the added question, unless it already has it. */
export function withSupportFaq<T extends { slug: string; faqs: { question: string; answer: string }[] }>(item: T): T {
  const { service, question, answer } = seoFollowups.supportFaq;
  if (item.slug !== service || item.faqs.some((faq) => faq.question === question)) return item;
  return { ...item, faqs: [...item.faqs, { question, answer }] };
}
