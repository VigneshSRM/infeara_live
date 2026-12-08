// What the managed IT page says beyond the service's own record (summary, deliverables, questions),
// which lives in the database and is edited in the admin. This is the part that is built, not
// edited: where the service stops, where and how it is delivered, which sectors it is used for and
// how support is run. Import-free, so the unit tests can load it as it is.
//
// Voice (kept by tests/managed-it-landing.test.mjs): every line below restates something the site
// already says in the service's questions, on /about, /contact or /sla. There is no figure, no
// response time, no client, no certification and no claim of an office. Where a number would be
// needed (minutes to acknowledge, hours to resolve) the page says it is set per client and why.

/** Text with links inside it: plain strings and `{ text, href }` parts, in reading order. */
export type Rich = readonly (string | { text: string; href: string })[];

export const managedItScope = {
  eyebrow: "Scope",
  title: "What is covered, and what is not.",
  intro: [
    "The scope is written into the service schedule before anything is operated: the systems covered, the supported hours and the exclusions, so that neither side is guessing at the boundary. Every engagement begins with an assessment of the existing estate; the steps are on our ",
    { text: "approach page", href: "/approach" },
    ".",
  ] as Rich,
  covered: {
    heading: "Systems we manage",
    items: [
      "Servers, virtualisation and storage",
      "Directory and identity services, with user accounts and access",
      "Endpoints",
      "Network devices",
      "Backup jobs, with restore tests",
    ],
    note: "The assessment establishes what is in your estate and whether we can support it reliably. Where a component is outside our competence, we say so and work with the vendor or adviser who owns it.",
  },
  excluded: {
    heading: "Outside the standard scope",
    items: [
      "Systems not named in the service schedule",
      "Software development and new project work, which are scoped and approved separately",
      "Hardware and licence purchases, unless procurement is agreed",
      "Work outside the supported hours, unless extended cover is included",
      "Third-party application support owned by another vendor",
      "Statutory audit, legal or regulatory advice",
    ],
    note: "A system that cannot be supported to the standard, for example because it is out of vendor support, is recorded as a risk with a remediation plan, not quietly left out.",
  },
} as const;

export const managedItDelivery = {
  eyebrow: "Delivery from Chennai",
  factsHeading: "At a glance",
  title: "Remote first. Onsite when a task needs physical access.",
  intro:
    "Infeara works from Chennai, Tamil Nadu, for organisations in Chennai and across India. It is a virtual company with no public office address, so discussions take place online or at your site, and onsite work is arranged around your location and the agreed scope.",
  remote: {
    heading: "Remote, by default",
    body: "Monitoring, administration and support are carried out remotely, against the service levels in your schedule.",
  },
  onsite: {
    heading: "Onsite, by arrangement",
    body: "When a task needs physical access, such as hardware replacement or cabling, we come to your site. Visits are planned with you and recorded against the relevant asset.",
  },
} as const;

/** The facts about where the company is and when it works. `hours` is company.hours, passed in so this file imports nothing. */
export function managedItFacts(hours: string): readonly { term: string; detail: string }[] {
  return [
    { term: "Based in", detail: "Chennai, Tamil Nadu" },
    { term: "Serves", detail: "Organisations in Chennai and across India" },
    { term: "Office", detail: "None. We are a virtual company, so we meet online or at your site." },
    { term: "Working hours", detail: hours },
    { term: "Supported hours", detail: "Set per client in the service schedule. Cover outside them is stated explicitly, not assumed." },
  ];
}

/**
 * The one piece of local planning on the page. Every fact in it was read from the source named
 * beside it: the monsoon season and the December 2015 floods from World Weather Attribution, and
 * what December 2023 did to Chennai (airport closed, factories shut, power outages) from BBC News.
 * What it asks of a recovery plan is what the service's own backup and recovery item already does
 * (restores tested, time recorded).
 */
export const chennaiPlanning = {
  eyebrow: "Chennai planning",
  heading: "Plan recovery for the monsoon",
  body: "The north-east monsoon, from October to December, is the main rainy season around Chennai. The city flooded badly in December 2015, and in December 2023 Cyclone Michaung closed its airport, shut factories in and around it and caused power outages. For a Chennai estate, a recovery plan has to work on a day when the office cannot be reached and power or network links are down: where the verified copy of the backups is kept, who can restore from it remotely, and how long a restore really takes. Restore times are measured in our restore tests, not assumed.",
  sourcesLabel: "Sources",
  sources: [
    { label: "World Weather Attribution, Chennai floods, December 2015", href: "https://www.worldweatherattribution.org/chennai-floods-december-2015/" },
    { label: "BBC News, Cyclone Michaung: heavy rains in southern India, 5 December 2023", href: "https://www.bbc.com/news/world-asia-67617727" },
  ],
} as const;

export const managedItIndustries = {
  eyebrow: "Industries",
  title: "Industries we support.",
  intro:
    "The operating model is the same in every sector; the schedule changes with the sector's constraints. Each page describes what we look at first, and which services usually carry the work. We do not claim every sector.",
  all: { label: "All industries", href: "/industries" },
} as const;

/** The sectors whose page lists managed IT among its services, in the order the database gives them. */
export function industriesForManagedIt<T extends { services: readonly string[] }>(industries: readonly T[]): T[] {
  return industries.filter((industry) => industry.services.includes("managed-it"));
}

export const managedItSupport = {
  eyebrow: "Support",
  title: "How support works.",
  intro:
    "Every incident is given a severity at triage, an owner, a communication path and a closure note. Severity is set against impact and urgency, not against how the request was phrased, and the client can escalate a classification.",
  severityHeading: "Severity",
  escalationHeading: "Escalation",
  reportHeading: "Monthly report",
  reportNote: "A quarterly service review covers trends, risks and the improvement plan.",
  numbersNote:
    "The numbers behind each response, such as minutes to acknowledge and hours to resolve, are set in the signed service schedule. They are not published here because they differ by contract.",
  more: { label: "Read the full support model", href: "/sla" },
} as const;

/** The one invitation, after the detail: what the first step is, and that it costs the reader nothing to keep. */
export const managedItStart = {
  eyebrow: "Where to start",
  body: "Every engagement begins with an assessment of the existing estate, and nothing is changed during it. You keep the estate record and the risk list even if the engagement goes no further.",
  cta: { label: "Ask about an assessment", href: "/contact" },
} as const;
