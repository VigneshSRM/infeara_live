/**
 * What may be sent to Vercel Web Analytics, decided in one place.
 *
 * Vercel's script asks this before it sends a page view or an event (its `beforeSend` hook). It is a plain
 * function with no imports so a test can run it. It does three things:
 *
 *  1. Nothing is sent unless the visitor has allowed analytics. The component only loads the script after
 *     "Allow analytics", but the choice can be withdrawn while the page is still open and a script cannot be
 *     unloaded, so the choice is checked again each time.
 *  2. Nothing is sent from the CMS. It is staff-only and loads no analytics, the same rule the Google
 *     Analytics component follows.
 *  3. The address that is sent is the page's, without a hash and with only campaign tags (utm_*) from the
 *     query. A page address can carry what a visitor typed: the contact and application forms are sent by a
 *     script, so one submitted before the page has finished loading falls back to the browser's plain GET and
 *     puts the fields in the address. Analytics must never receive that.
 */

/** The same key and value the cookie banner writes. */
export const CONSENT_KEY = "infeara-consent";
export const CONSENT_GRANTED = "granted";

/** The only query parameters that are kept: the standard campaign tags, which say where a visit came from. */
export const CAMPAIGN_PARAMETERS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

/**
 * The page address without its hash and with only the campaign tags left in its query, or null for the CMS
 * and for anything that is not an address. `origin` resolves an address that is not absolute.
 */
export function cleanAnalyticsUrl(url: string, origin: string): string | null {
  let address: URL;
  try {
    address = new URL(url, origin);
  } catch {
    return null;
  }
  if (address.pathname === "/admin" || address.pathname.startsWith("/admin/")) return null;

  const kept = new URLSearchParams();
  for (const name of CAMPAIGN_PARAMETERS) {
    const value = address.searchParams.get(name);
    if (value) kept.set(name, value.slice(0, 120));
  }
  address.search = kept.toString();
  address.hash = "";
  return address.toString();
}

/**
 * The event as it may be sent, or null to send nothing. `consent` is what the visitor's choice reads in
 * local storage (null when there is none).
 */
export function prepareAnalyticsEvent<Event extends { url: string }>(
  event: Event,
  consent: string | null,
  origin: string,
): Event | null {
  if (consent !== CONSENT_GRANTED) return null;
  const url = cleanAnalyticsUrl(event.url, origin);
  return url ? { ...event, url } : null;
}
