import { isIndexable } from "@/lib/seo/indexing";

export const SITE_URL = process.env.SITE_URL ?? "https://www.infeara.com";

/**
 * Open to search engines unless SITE_INDEXABLE closes it (and closed on Vercel previews). The
 * rule, and why, are in lib/seo/indexing.ts. robots.txt, the sitemap and every page's robots tag
 * all read this one value, so they always agree.
 */
export const SITE_INDEXABLE = isIndexable({
  SITE_INDEXABLE: process.env.SITE_INDEXABLE,
  VERCEL_ENV: process.env.VERCEL_ENV,
});

/**
 * The live site itself: open to search engines and the production deployment. A preview deployment or a
 * developer's machine would be announcing the real site's addresses for pages that are not there yet, so
 * IndexNow (lib/seo/indexnow-notify.ts) speaks only when this is true. It lives here, beside the rule it
 * extends, because this is the one file that reads VERCEL_ENV (tests/indexing.test.mjs holds it to that).
 */
export const SITE_IS_LIVE = SITE_INDEXABLE && process.env.VERCEL_ENV === "production";

export const site = {
  name: "Infeara Technologies",
  tagline: "The Way to Lead",
  description:
    "Managed IT, cybersecurity and infrastructure support for organisations across India, from Chennai. Infeara helps teams run critical systems and plan recovery.",
  locale: "en_IN",
  city: "Chennai",
  country: "India",
} as const;
