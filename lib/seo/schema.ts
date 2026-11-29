// Structured data (JSON-LD) built as plain objects, so tests can read exactly what a search
// engine will read. Nothing here imports anything: tests/blog-directory.test.mjs loads this
// file as it is.
//
// Two rules the pages rely on:
//
//   * Every address is absolute. A relative `item` in a BreadcrumbList, or a relative `image`,
//     is rejected by strict validators (and is ambiguous to anything reading the JSON on its own).
//   * A calendar date goes out as midnight India time, with the offset written down. A bare date
//     leaves the time zone to the reader, and the site's days are India days.

export type Crumb = { label: string; href: string };

/** `siteUrl` plus a path on this site. An address that is already absolute is returned as it is. */
export function absoluteUrl(siteUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = siteUrl.replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Home first, then each crumb in order, numbered from 1. */
export function breadcrumbListSchema(siteUrl: string, items: readonly Crumb[]) {
  const list: Crumb[] = [{ label: "Home", href: "/" }, ...items];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: absoluteUrl(siteUrl, item.href),
    })),
  };
}

/** "2026-11-11" becomes "2026-11-11T00:00:00+05:30": the start of that day in India. */
export function indiaDateTime(isoDate: string): string {
  return `${isoDate}T00:00:00+05:30`;
}

export type ArticleInput = {
  siteUrl: string;
  /** The page's own path on this site, such as /insights/what-managed-it-actually-covers. */
  path: string;
  headline: string;
  description: string;
  category: string;
  /** Calendar date in India, YYYY-MM-DD. */
  publishedAt: string;
  /** A path on this site, such as /site/noc-monitoring.jpg, or an absolute address. */
  imagePath: string;
};

export type BlogPostingInput = Omit<ArticleInput, "path"> & { slug: string };

/** Written by Infeara, which is also the publisher. */
function authoredByInfeara(type: "Article" | "BlogPosting", input: ArticleInput) {
  const url = absoluteUrl(input.siteUrl, input.path);
  const organization = { "@type": "Organization", name: "Infeara Technologies", url: absoluteUrl(input.siteUrl, "/") };

  return {
    "@context": "https://schema.org",
    "@type": type,
    headline: input.headline,
    description: input.description,
    image: [absoluteUrl(input.siteUrl, input.imagePath)],
    articleSection: input.category,
    datePublished: indiaDateTime(input.publishedAt),
    dateModified: indiaDateTime(input.publishedAt),
    author: organization,
    publisher: {
      ...organization,
      logo: { "@type": "ImageObject", url: absoluteUrl(input.siteUrl, "/brand/infeara-logo.png") },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    inLanguage: "en-IN",
  };
}

/**
 * schema.org BlogPosting, which is an Article (Article > SocialMediaPosting > BlogPosting), so
 * anything that understands Article understands it.
 */
export function blogPostingSchema(input: BlogPostingInput) {
  const { slug, ...rest } = input;
  return authoredByInfeara("BlogPosting", { ...rest, path: `/blogs/${slug}` });
}

/** schema.org Article, for the guides under /insights. Same shape and the same dates as a blog post. */
export function articleSchema(input: ArticleInput) {
  return authoredByInfeara("Article", input);
}

export type JobPostingInput = {
  siteUrl: string;
  /** The role's own page on this site, such as /careers/opportunities/network-engineer. */
  path: string;
  title: string;
  /** The line shown in the list of roles. It opens the description. */
  summary: string;
  /** The description, one entry for each paragraph. */
  paragraphs: readonly string[];
  responsibilities: readonly string[];
  requirements: readonly string[];
  type: "full_time" | "part_time" | "contract" | "internship";
  /** True when the work can be done entirely remotely, wherever the person lives in India. */
  remote: boolean;
  /** Calendar days in India, YYYY-MM-DD. */
  postedOn: string | null;
  closesOn: string | null;
  organization: { name: string; city: string; region: string };
};

const JOB_EMPLOYMENT_TYPE = {
  full_time: "FULL_TIME",
  part_time: "PART_TIME",
  contract: "CONTRACTOR",
  internship: "INTERN",
} as const;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function bulletList(heading: string, items: readonly string[]): string {
  if (items.length === 0) return "";
  return `<p><strong>${heading}</strong></p><ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

/**
 * schema.org JobPosting, in the shape Google's job listings read. Only what the page itself shows goes in:
 * no salary, no benefits, nothing the editor did not write. The description is HTML (paragraphs and lists)
 * built from plain text, so every character the editor typed is escaped. A role that can be done entirely
 * remotely says so (TELECOMMUTE) and is open to applicants anywhere in India; any other role names the
 * company's base city and region, with no street address, because the company has no office to name.
 */
export function jobPostingSchema(input: JobPostingInput) {
  const url = absoluteUrl(input.siteUrl, input.path);
  const description = [
    ...[input.summary, ...input.paragraphs].map((text) => `<p>${escapeHtml(text).replace(/\n/g, "<br>")}</p>`),
    bulletList("Responsibilities", input.responsibilities),
    bulletList("Requirements", input.requirements),
  ].join("");

  const where = input.remote
    ? {
        jobLocationType: "TELECOMMUTE",
        applicantLocationRequirements: { "@type": "Country", name: "India" },
      }
    : {
        jobLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: input.organization.city,
            addressRegion: input.organization.region,
            addressCountry: "IN",
          },
        },
      };

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: input.title,
    description,
    ...(input.postedOn ? { datePosted: indiaDateTime(input.postedOn) } : {}),
    // The role can be applied for through the whole of its last day.
    ...(input.closesOn ? { validThrough: `${input.closesOn}T23:59:59+05:30` } : {}),
    employmentType: JOB_EMPLOYMENT_TYPE[input.type],
    hiringOrganization: {
      "@type": "Organization",
      name: input.organization.name,
      url: absoluteUrl(input.siteUrl, "/"),
      logo: absoluteUrl(input.siteUrl, "/brand/infeara-logo.png"),
    },
    ...where,
    // The application form is on the role's own page.
    directApply: true,
    url,
  };
}

/**
 * JSON for a <script type="application/ld+json"> tag. A "<" is written as \u003c, which any JSON
 * reader turns straight back into "<", so a title that contains "</script>" cannot end the tag
 * early and let the rest of the text through as HTML.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
