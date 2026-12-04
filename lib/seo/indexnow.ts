// IndexNow: a short message to Bing, and to every other search engine that shares IndexNow, saying
// that a page was added, changed or removed, so it is looked at within minutes and not whenever a
// crawler next comes by. Bing's guidelines ask for exactly this (tell Bing when content is added,
// updated or removed) and the protocol is described at https://www.indexnow.org/documentation.
//
// Hosting the key file is only half of it: it proves the site is ours, and nothing is announced until
// something sends the message. This file builds and sends it. lib/seo/indexnow-notify.ts is the part
// that knows about Next.js and the deployment, and the admin save and delete actions call that.
//
// This file deliberately has no imports, so tests/indexnow.test.mjs can load it as it is.

/**
 * The site's IndexNow key. It is not a secret: the protocol proves ownership by asking the site to
 * serve the key at https://www.infeara.com/<key>.txt, so anyone can read it. That file is
 * public/<key>.txt, and tests/indexnow.test.mjs fails if the file and this value ever disagree,
 * which is the case a search engine answers with 403.
 */
export const INDEXNOW_KEY = "d85c0aea66494d8e9684c361aa21d01f";

/** One address for every engine that takes part: what is sent here is shared with the others. */
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

/** The most addresses one request may carry. */
export const INDEXNOW_MAX_URLS = 10_000;

/** What the protocol allows a key to be: 8 to 128 letters, digits and dashes. */
export const INDEXNOW_KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/;

/** What an admin save did to a row, as far as the public site is concerned. */
export type ContentChange = {
  /** True when the row did not exist before this save. */
  isNew?: boolean;
  /** The publish state the save sets: "published", "draft" or "archived". Not set by an SEO-only edit. */
  status?: unknown;
  /** The publish time the save sets, as an ISO string. */
  publishedAt?: unknown;
};

/**
 * Whether a save changed anything a visitor can see. A brand-new row that is a draft, is archived or
 * is dated for a later day has no public page yet, so announcing it would only send a crawler to a
 * 404. Every other save counts, an edit included: a published page that is turned back into a draft
 * has just been removed, and removal is something to announce too.
 */
export function isPublicChange(change: ContentChange = {}, now: Date = new Date()): boolean {
  if (!change.isNew) return true;
  if (change.status !== undefined && change.status !== "published") return false;
  if (typeof change.publishedAt === "string") {
    const at = Date.parse(change.publishedAt);
    if (Number.isFinite(at) && at > now.getTime()) return false;
  }
  return true;
}

/**
 * The pages to announce, as absolute addresses on the site's own host, each one once and in order.
 * Left out: anything that is not a page (the sitemap and other files) and the private areas, which
 * are marked noindex and which a search engine would only be sent away from.
 */
export function indexNowUrls(siteUrl: string, paths: readonly string[]): string[] {
  const site = new URL(siteUrl);
  const urls: string[] = [];
  for (const path of paths) {
    if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) continue;
    const pathname = path.split(/[?#]/)[0];
    if (/\.(xml|txt)$/i.test(pathname)) continue;
    if (/^\/(admin|api)(\/|$)/.test(pathname)) continue;
    const url = new URL(pathname, site);
    if (url.host !== site.host) continue;
    if (!urls.includes(url.href)) urls.push(url.href);
  }
  return urls;
}

/** The request body the protocol asks for. */
export function indexNowBody(siteUrl: string, urls: readonly string[], key: string = INDEXNOW_KEY) {
  const site = new URL(siteUrl);
  return {
    host: site.host,
    key,
    keyLocation: `${site.origin}/${key}.txt`,
    urlList: urls.slice(0, INDEXNOW_MAX_URLS),
  };
}

/** What each answer from a search engine means, in a sentence for the log. */
export function describeIndexNowStatus(status: number | null): string {
  switch (status) {
    case null:
      return "No answer came back from the search engine.";
    case 200:
      return "Accepted.";
    case 202:
      return "Received. The search engine checks the key file before it acts on this, which is normal for the first messages.";
    case 400:
      return "Refused: the request was not in the format IndexNow expects.";
    case 403:
      return "Refused: the search engine could not read the key file, or the key in it does not match the key that was sent.";
    case 422:
      return "Refused: an address is not on this site's host, or the key is not in the format the protocol allows.";
    case 429:
      return "Refused: too many messages. Announce only the pages that really changed.";
    default:
      return `Unexpected answer (HTTP ${status}).`;
  }
}

/**
 * A refused message often says why in its body ("SiteVerificationNotCompleted", say). This keeps a little of
 * it for the log: one line, no control characters, at most 200 characters. A page of markup is a proxy's
 * error page and says nothing, so it is dropped.
 */
export function replyExcerpt(body: string): string {
  const text = body.replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim();
  if (text === "" || text.startsWith("<")) return "";
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
}

async function readReply(response: Response): Promise<string> {
  try {
    return replyExcerpt(await response.text());
  } catch {
    return "";
  }
}

export type IndexNowResult = {
  /** A request was made. False when there was nothing to announce. */
  sent: boolean;
  /** True for 200 and 202, the two answers that mean the message was received. */
  ok: boolean;
  /** The HTTP status, or null when no answer came back. */
  status: number | null;
  /** How many addresses were in the request. */
  count: number;
  /** One sentence for the log. */
  message: string;
};

/**
 * Sends the addresses to IndexNow. It never throws, because a failed announcement must never fail
 * the save that caused it: the answer, good or bad, is in the returned result.
 */
export async function submitToIndexNow(
  siteUrl: string,
  urls: readonly string[],
  options: { fetch?: typeof fetch; timeoutMs?: number; key?: string; endpoint?: string } = {},
): Promise<IndexNowResult> {
  const list = urls.slice(0, INDEXNOW_MAX_URLS);
  if (list.length === 0) {
    return { sent: false, ok: true, status: null, count: 0, message: "Nothing to announce." };
  }

  const send = options.fetch ?? fetch;
  try {
    const response = await send(options.endpoint ?? INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(indexNowBody(siteUrl, list, options.key)),
      signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
      cache: "no-store",
    });
    const status = response.status;
    const ok = status === 200 || status === 202;
    let message = describeIndexNowStatus(status);
    if (!ok) {
      const reply = await readReply(response);
      if (reply) message += ` Reply: ${reply}`;
    }
    return { sent: true, ok, status, count: list.length, message };
  } catch (error) {
    const reason = error instanceof Error ? error.name : "error";
    return {
      sent: true,
      ok: false,
      status: null,
      count: list.length,
      message: `Could not reach the search engine (${reason}).`,
    };
  }
}

export type Announcement = { urls: string[] } | { skip: "not-live" | "not-public" | "no-pages" };

/**
 * Whether, and what, to announce after a save. Only the live site speaks: a closed site has asked not
 * to be indexed, and a preview deployment or a developer's machine would be announcing the real
 * site's addresses for pages that are not there yet.
 */
export function planAnnouncement(input: {
  /** SITE_IS_LIVE in lib/site.ts: open to search engines, and the production deployment. */
  live: boolean;
  siteUrl: string;
  paths: readonly string[];
  change?: ContentChange;
  now?: Date;
}): Announcement {
  if (!input.live) return { skip: "not-live" };
  if (!isPublicChange(input.change, input.now)) return { skip: "not-public" };
  const urls = indexNowUrls(input.siteUrl, input.paths);
  return urls.length ? { urls } : { skip: "no-pages" };
}
