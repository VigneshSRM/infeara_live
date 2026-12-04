"use server";

// Server actions for the Careers module: save and delete an open role. Same shape as resource-actions.ts
// (authenticate, authorize, validate, write, refresh the pages, redirect) and the same division of labour:
// Row Level Security in the database has the last word on who may change what, and these checks exist so the
// person gets a clear message first. A file of its own, because a "use server" file can export async
// functions only and the resource modules' file is pinned to its nine.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEditor, requireStaff } from "@/lib/auth/dal";
import { rolePath } from "@/lib/content/careers";
import type { ContentChange } from "@/lib/seo/indexnow";
import { announceChange } from "@/lib/seo/indexnow-notify";
import { createClient } from "@/lib/supabase/server";
import { cleanEmploymentType, parseClosingDate, roleProblem } from "./career-validation";
import { SAVE_FAILED, knownError } from "./errors";
import { SLUG_PATTERN, linesField, num, optional, publishState, str } from "./forms";
import { cleanSortOrder } from "./resource-validation";
import type { ActionState } from "./types";

/**
 * What an editor is told when a write fails: plain wording for the cases they can fix, and for anything
 * else a fixed sentence, with the database's own message kept in the server log.
 */
function saveError(error: { code?: string; message?: string }): string {
  const known = knownError(error);
  if (known) return known;
  console.error("[admin] job_openings change failed:", error.code ?? "no code", error.message);
  return SAVE_FAILED;
}

/** Every page a role shows on: the careers page (its count), the list, the role's own page and the sitemap. */
const rolePaths = (slug: string) => ["/careers", "/careers/opportunities", ...(slug ? [rolePath(slug)] : []), "/sitemap.xml"];

function refresh(paths: string[], change?: ContentChange) {
  for (const path of paths) revalidatePath(path);
  // A page that was just purged is a page that changed or went away: tell the search engines (IndexNow).
  announceChange(paths, change);
}

async function commit(id: string | null, payload: Record<string, unknown>, paths: string[]): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("job_openings").update(payload).eq("id", id)
    : await supabase.from("job_openings").insert(payload);

  if (error) return { error: saveError(error) };

  refresh(paths, { isNew: id === null, status: payload.status, publishedAt: payload.published_at });
  return { ok: true };
}

const isSeo = (role: string) => role === "seo_manager";

const seoFields = (formData: FormData) => ({
  seo_title: str(formData, "seo_title"),
  seo_description: str(formData, "seo_description"),
});

export async function saveRole(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireStaff();
  const id = optional(formData, "id");
  const seoOnly = isSeo(user.role);
  const slug = str(formData, "slug");

  if (!id && seoOnly) return { error: "Your role cannot create roles." };

  if (seoOnly) {
    const result = await commit(id, seoFields(formData), rolePaths(slug));
    if (result?.error) return result;
    redirect("/admin/careers?saved=updated");
  }

  await requireEditor();

  if (!slug || !SLUG_PATTERN.test(slug)) return { error: "Slug must be lowercase words separated by hyphens." };

  const closing = parseClosingDate(str(formData, "closes_on"));
  if (!closing.ok) return { error: closing.error };

  // A role published without a date is dated now, so the day it was posted does not move afterwards.
  const state = publishState(formData);
  const published = state.status === "published" && !state.published_at ? { ...state, published_at: new Date().toISOString() } : state;

  const draft = {
    title: str(formData, "title"),
    team: str(formData, "team"),
    location: str(formData, "location"),
    experience: str(formData, "experience"),
    summary: str(formData, "summary"),
    description: str(formData, "description").replace(/\r\n?/g, "\n"),
    responsibilities: linesField(formData, "responsibilities"),
    requirements: linesField(formData, "requirements"),
    type: str(formData, "employment_type"),
    status: published.status,
  };

  const problem = roleProblem(draft);
  if (problem) return { error: problem };

  const payload = {
    title: draft.title,
    team: draft.team,
    location: draft.location,
    remote: formData.get("remote") === "on",
    employment_type: cleanEmploymentType(draft.type),
    experience: draft.experience,
    summary: draft.summary,
    description: draft.description,
    responsibilities: draft.responsibilities,
    requirements: draft.requirements,
    closes_on: closing.value,
    sort_order: cleanSortOrder(num(formData, "sort_order")),
    ...seoFields(formData),
    ...published,
  };

  const result = await commit(id, id ? payload : { ...payload, slug }, rolePaths(slug));
  if (result?.error) return result;
  redirect(`/admin/careers?saved=${id ? "updated" : "created"}`);
}

export async function deleteRole(formData: FormData): Promise<void> {
  await requireEditor();
  const id = str(formData, "id");
  if (!id) redirect(`/admin/careers?error=${encodeURIComponent("Missing record id.")}`);

  const supabase = await createClient();
  const { error } = await supabase.from("job_openings").delete().eq("id", id);
  if (error) redirect(`/admin/careers?error=${encodeURIComponent(saveError(error))}`);

  refresh(rolePaths(str(formData, "slug")));
  redirect("/admin/careers?deleted=1");
}
