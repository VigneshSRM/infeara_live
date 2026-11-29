"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CONSENT_GRANTED, CONSENT_KEY, prepareAnalyticsEvent } from "@/lib/analytics/vercel-events";

/**
 * Vercel Web Analytics, loaded only after the visitor presses "Allow analytics": the same choice that gates
 * Google Analytics, so the banner's "Nothing is loaded before you choose" stays true. Nothing is rendered, and
 * so nothing is fetched, until then. Page views are tracked on every App Router navigation by the package.
 *
 * The CMS is staff-only and loads no analytics (the Google component follows the same rule), so nothing is
 * rendered under /admin either, even for a staff member who allowed analytics on the public site.
 *
 * `beforeSend` is the second lock (see lib/analytics/vercel-events.ts): it refuses events once the choice has
 * been withdrawn, drops the CMS, and strips the address down to the page and its campaign tags. It is defined
 * here, outside the component, so it keeps one identity and the package does not register it again.
 */
function beforeSend<Event extends { url: string }>(event: Event): Event | null {
  return prepareAnalyticsEvent(event, window.localStorage.getItem(CONSENT_KEY), window.location.origin);
}

export function VercelAnalytics() {
  const pathname = usePathname();
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    const sync = () => setGranted(window.localStorage.getItem(CONSENT_KEY) === CONSENT_GRANTED);
    sync();
    window.addEventListener("infeara-consent-change", sync);
    return () => window.removeEventListener("infeara-consent-change", sync);
  }, []);

  if (!granted || pathname.startsWith("/admin")) return null;
  return <Analytics beforeSend={beforeSend} />;
}
