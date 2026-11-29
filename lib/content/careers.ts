// Open roles are managed in the admin (Admin → Careers) and live in the database: the job_openings
// table, see supabase/migrations/20261129120000_careers.sql. This file is the shape, a few pure helpers,
// and the fallback list: the site shows `openRoles` only while that table does not exist yet.
//
// The fallback is empty on purpose. Nothing is invented: an empty list renders the honest
// "no open roles" page, and a role appears on the site only when someone adds it in the admin.
//
// This file deliberately has no imports, so tests and scripts can load it as it is.

export type EmploymentType = "full_time" | "part_time" | "contract" | "internship";

export const employmentTypes: readonly EmploymentType[] = ["full_time", "part_time", "contract", "internship"];

export const employmentTypeLabel: Record<EmploymentType, string> = {
  full_time: "Full time",
  part_time: "Part time",
  contract: "Contract",
  internship: "Internship",
};

export function isEmploymentType(value: unknown): value is EmploymentType {
  return typeof value === "string" && (employmentTypes as readonly string[]).includes(value);
}

export type Role = {
  slug: string;
  title: string;
  team: string;
  /** Free text for people to read: "Chennai, with visits to client sites". */
  location: string;
  /** True when the work can be done entirely remotely. Search engines are told so. */
  remote: boolean;
  type: EmploymentType;
  experience: string;
  /** The line shown in the list of roles. */
  summary: string;
  /** The full description. A blank line starts a new paragraph. */
  description: string;
  responsibilities: string[];
  requirements: string[];
  /** The day it was posted, in India (YYYY-MM-DD), or null when not known. */
  postedOn: string | null;
  /** The last day to apply, in India (YYYY-MM-DD). Null means open until it is taken down. */
  closesOn: string | null;
  seo: { title: string; description: string };
};

/** What the site shows while the job_openings table does not exist yet. Empty: see the top of this file. */
export const openRoles: Role[] = [];

/**
 * Longest title an editor can save. The application form sends "Careers — <title>" as the topic of the lead,
 * and /api/contact keeps the first 120 characters of a topic, so a longer title would be cut in Leads.
 */
export const MAX_ROLE_TITLE = 100;

/** The page of one role. */
export const rolePath = (slug: string) => `/careers/opportunities/${slug}`;

/** The topic the application form gives a lead for a role: what shows in Leads. */
export const applicationTopic = (title: string) => `Careers — ${title}`;

/** The description as paragraphs: a blank line starts a new one. A single line break stays inside its paragraph. */
export function descriptionParagraphs(description: string): string[] {
  return description
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/** The location as shown, with "remote" added when the role is remote and the text does not say so. */
export function locationLabel(role: Pick<Role, "location" | "remote">): string {
  return role.remote && !/remote/i.test(role.location) ? `${role.location} (remote)` : role.location;
}

/** Text cut to a length, at a word, with an ellipsis when something was left out. */
export function trimToWords(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  const kept = at > max / 2 ? cut.slice(0, at) : cut;
  return `${kept.replace(/[\s,;:.\-–—]+$/, "")}…`;
}

/** What a search result shows when the SEO description is left empty: the summary, kept inside the budget. */
export const SEARCH_DESCRIPTION_FALLBACK = 155;

/** "2026-12-15" as "15 Dec 2026". The day is the India day and is never shifted by the reader's time zone. */
export function dayLabel(day: string): string {
  const at = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return day;
  return at.toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

export const disciplines = [
  {
    title: "Service operations",
    body: "Monitoring, triage, endpoint and server administration, and the monthly reporting that keeps an agreement honest.",
  },
  {
    title: "Infrastructure & network",
    body: "Windows and Linux systems, virtualisation, storage, routing, switching, firewalls and the documentation around them.",
  },
  {
    title: "Security & automation",
    body: "Assessment, hardening, vulnerability management, monitoring and the integrations that remove repetitive work.",
  },
];
