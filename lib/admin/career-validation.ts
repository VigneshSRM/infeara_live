// The rules the Careers form enforces before anything reaches the database. Each returns a plain-English
// problem (or null), so the admin can say what to fix instead of showing a database error. The database repeats
// the important ones as constraints (see supabase/migrations/20261129120000_careers.sql); these exist so the
// message is kind and arrives first. tests/careers.test.mjs checks that the two sets of numbers agree.
//
// No imports, so tests can load this file as it is.

export type Problem = string | null;

/** The same limits as the table's check constraints. */
export const LIMITS = {
  titleMin: 3,
  title: 100,
  team: 60,
  location: 120,
  experience: 80,
  summary: 400,
  description: 12000,
  listItems: 30,
  /** For one line of a list. The table limits a whole list; this keeps each line readable. */
  listItem: 300,
} as const;

const TYPES = ["full_time", "part_time", "contract", "internship"] as const;

/** Empty means "no closing day"; otherwise a real calendar day, written YYYY-MM-DD. */
export function parseClosingDate(raw: string): { ok: true; value: string | null } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: true, value: null };

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (match) {
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const at = new Date(Date.UTC(year, month - 1, day));
    // A day that does not exist (31 February) rolls over into the next month, so it no longer matches.
    if (at.getUTCFullYear() === year && at.getUTCMonth() === month - 1 && at.getUTCDate() === day) {
      return { ok: true, value: text };
    }
  }
  return { ok: false, error: "The closing date is not a real date. Pick it from the calendar, or clear it." };
}

export function cleanEmploymentType(raw: string): string | null {
  return (TYPES as readonly string[]).includes(raw) ? raw : null;
}

function listProblem(label: string, items: readonly string[]): Problem {
  if (items.length > LIMITS.listItems) return `${label}: at most ${LIMITS.listItems} lines.`;
  const long = items.find((item) => item.length > LIMITS.listItem);
  if (long) return `${label}: each line can be up to ${LIMITS.listItem} characters. Split “${long.slice(0, 40)}…” into two lines.`;
  return null;
}

export type RoleDraft = {
  title: string;
  team: string;
  location: string;
  experience: string;
  summary: string;
  description: string;
  responsibilities: readonly string[];
  requirements: readonly string[];
  type: string;
  status: string;
};

/** What stops a role from being saved. Checked in the order the form shows its fields. */
export function roleProblem(draft: RoleDraft): Problem {
  if (draft.title.length < LIMITS.titleMin) return `Give the role a title of at least ${LIMITS.titleMin} characters.`;
  if (draft.title.length > LIMITS.title) {
    return `The title can be up to ${LIMITS.title} characters (it also appears in Leads, next to “Careers — ”).`;
  }
  if (!draft.team) return "Say which team the role is in.";
  if (draft.team.length > LIMITS.team) return `The team can be up to ${LIMITS.team} characters.`;
  if (!draft.location) return "Say where the role is based, or how it is done (for example Remote, or Chennai and client sites).";
  if (draft.location.length > LIMITS.location) return `The location can be up to ${LIMITS.location} characters.`;
  if (!cleanEmploymentType(draft.type)) return "Choose the type of employment.";
  if (draft.experience.length > LIMITS.experience) return `Experience can be up to ${LIMITS.experience} characters.`;
  if (!draft.summary) return "Write the short summary shown in the list of roles.";
  if (draft.summary.length > LIMITS.summary) {
    return `The summary can be up to ${LIMITS.summary} characters. Put the rest in the full description.`;
  }
  if (draft.description.length > LIMITS.description) {
    return `The full description can be up to ${LIMITS.description} characters.`;
  }
  // A draft can be saved half-written; a role people can see cannot.
  if (draft.status === "published" && !draft.description.trim()) {
    return "Add the full description before publishing this role.";
  }
  return listProblem("Responsibilities", draft.responsibilities) ?? listProblem("Requirements", draft.requirements);
}

/** True when the closing day (YYYY-MM-DD, India) is before today (YYYY-MM-DD, India). */
export function roleIsClosed(closesOn: string | null, today: string): boolean {
  return closesOn !== null && closesOn < today;
}
