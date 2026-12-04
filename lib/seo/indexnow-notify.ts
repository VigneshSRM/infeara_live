import "server-only";

import { after } from "next/server";
import { SITE_IS_LIVE, SITE_URL } from "@/lib/site";
import { planAnnouncement, submitToIndexNow, type ContentChange } from "./indexnow";

/**
 * Tells the search engines which pages an admin save just changed or removed, once the save has been
 * answered: the editor never waits for it, and a failure is a line in the log, never an error on the
 * save. What is announced and when is decided by planAnnouncement (lib/seo/indexnow.ts), which the
 * tests exercise; this is the part that needs Next.js.
 *
 * The addresses are the ones the action has just revalidated, because a page that was purged is a page
 * that changed. Call it after the write has succeeded, and only from a Server Function.
 */
export function announceChange(paths: readonly string[], change?: ContentChange): void {
  const plan = planAnnouncement({
    live: SITE_IS_LIVE,
    siteUrl: SITE_URL,
    paths,
    change,
  });
  if (!("urls" in plan)) return;

  try {
    after(async () => {
      const result = await submitToIndexNow(SITE_URL, plan.urls);
      const line = `[indexnow] ${result.status ?? "no answer"}, ${result.count} page(s): ${result.message}`;
      if (result.ok) console.info(line);
      else console.error(line);
    });
  } catch (error) {
    // after() works only inside a request. A save that cannot schedule the message is still saved.
    console.error("[indexnow] could not schedule the message:", error instanceof Error ? error.message : error);
  }
}
