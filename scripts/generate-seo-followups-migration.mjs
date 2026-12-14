// Generates the additive migration for the follow-ups to the SEO/AEO report of 13 December 2026
// (lib/content/seo-followups.ts), and the rollback that puts every place back:
//
//   node scripts/generate-seo-followups-migration.mjs          writes both files
//   node scripts/generate-seo-followups-migration.mjs --check  exits 1 if either file on disk is out of date
//
// What it changes, and why it is a new migration rather than an edit of an earlier one:
//
//   The live pages read their text from the database, which the earlier migrations filled and changed; those
//   files have run and stay as they are. Each change below is an UPDATE that still holds only while the row
//   reads as it did on 14 December 2026:
//
//     * insights / the IFSCA guide: its search title, its search description, two sections, and a new last
//       section, "Sources";
//     * insights / the CERT-In payment-workflow guide: one section, and a new last section, "Sources";
//     * insights / the three guides that shipped with the site: one or two sections each (a contextual link);
//     * services / managed-it: one more question, added after the ones it has.
//
//   A section or row an editor has changed in the admin no longer matches its guard and is left exactly as the
//   editor wrote it. Running the SQL twice changes nothing the second time. The audit trigger is switched off
//   while the rows change, as the earlier content migrations do, and back on before the block ends, and only if
//   it was on when the block began.
//
//   Deploy the code first. The guides now read [text](address), "- " bullets and **bold** in their paragraphs
//   (app/insights/[slug]/page.tsx); before that change the new links would show as typed.
//
// Exports `buildSeoFollowupsMigration()` so tests/seo-aeo-report.test.mjs can check the files on disk still match
// the content.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { json, load, q } from "./generate-resource-seed.mjs";

const root = new URL("../", import.meta.url);

export const MIGRATION = "supabase/migrations/20261214120000_seo_aeo_followups.sql";
export const ROLLBACK = "supabase/rollback/12-seo-aeo-followups-rollback.sql";

const triggerCheck = (table) => `to_regclass('public.${table}') is not null and exists (
  select 1 from pg_trigger
  where tgrelid = 'public.${table}'::regclass and tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'
)`;

/** One section of a guide: while its paragraphs still read as `a`, they become `b`. */
function sectionUpdate(slug, change, a, b) {
  const heading = q(change.heading);
  const oldParagraphs = json(change[a]);
  const newParagraphs = json(change[b]);
  return `  -- /insights/${slug}: section "${change.heading}"
  update public.insights
    set body = (
      select jsonb_agg(
        case when item.section ->> 'heading' = ${heading} and item.section -> 'paragraphs' = ${oldParagraphs}
          then jsonb_set(item.section, '{paragraphs}', ${newParagraphs})
          else item.section end
        order by item.ordinal)
      from jsonb_array_elements(body) with ordinality as item(section, ordinal)
    )
    where slug = ${q(slug)} and status = 'published'
      and exists (
        select 1 from jsonb_array_elements(body) as one(section)
        where one.section ->> 'heading' = ${heading} and one.section -> 'paragraphs' = ${oldParagraphs}
      );
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/insights/${slug} (section ${change.heading.replaceAll("'", "''")})'); end if;`;
}

/** A search title or description: while it still reads as `a`, it becomes `b`. */
function columnUpdate(slug, column, value, a, b, label) {
  return `  -- /insights/${slug}: ${label}
  update public.insights
    set ${column} = ${q(value[b])}
    where slug = ${q(slug)} and status = 'published'
      and ${column} = ${q(value[a])};
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/insights/${slug} (${label})'); end if;`;
}

/** A guide's last section: added when no section has that heading yet; taken away again only while it is exactly as added. */
function appendSection(slug, section, forward) {
  const heading = q(section.heading);
  const paragraphs = json(section.paragraphs);
  if (forward) {
    return `  -- /insights/${slug}: a last section, "${section.heading}"
  update public.insights
    set body = body || jsonb_build_array(jsonb_build_object('heading', ${heading}, 'paragraphs', ${paragraphs}))
    where slug = ${q(slug)} and status = 'published'
      and not exists (select 1 from jsonb_array_elements(body) as one(section) where one.section ->> 'heading' = ${heading});
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/insights/${slug} (section ${section.heading})'); end if;`;
  }
  return `  -- /insights/${slug}: take the last section, "${section.heading}", away again
  update public.insights
    set body = (
      select coalesce(jsonb_agg(item.section order by item.ordinal), '[]'::jsonb)
      from jsonb_array_elements(body) with ordinality as item(section, ordinal)
      where not (item.section ->> 'heading' = ${heading} and item.section -> 'paragraphs' = ${paragraphs})
    )
    where slug = ${q(slug)}
      and exists (
        select 1 from jsonb_array_elements(body) as one(section)
        where one.section ->> 'heading' = ${heading} and one.section -> 'paragraphs' = ${paragraphs}
      );
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/insights/${slug} (section ${section.heading})'); end if;`;
}

/** The added question on the managed IT page: appended when absent, removed again only while it is exactly as added. */
function faqUpdate(faq, forward) {
  const entry = json({ question: faq.question, answer: faq.answer });
  const question = q(faq.question);
  if (forward) {
    return `  -- /services/${faq.service}: one more question, "${faq.question}"
  update public.services
    set faqs = faqs || jsonb_build_array(${entry})
    where slug = ${q(faq.service)} and status = 'published'
      and not exists (select 1 from jsonb_array_elements(faqs) as one(faq) where one.faq ->> 'question' = ${question});
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/${faq.service} (one more question)'); end if;`;
  }
  return `  -- /services/${faq.service}: take the added question away again
  update public.services
    set faqs = (
      select coalesce(jsonb_agg(item.faq order by item.ordinal), '[]'::jsonb)
      from jsonb_array_elements(faqs) with ordinality as item(faq, ordinal)
      where item.faq <> ${entry}
    )
    where slug = ${q(faq.service)}
      and exists (select 1 from jsonb_array_elements(faqs) as one(faq) where one.faq = ${entry});
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/${faq.service} (one more question)'); end if;`;
}

function updates(followups, forward) {
  const [a, b] = forward ? ["from", "to"] : ["to", "from"];
  const { ifsca, aiAttacks, guides, supportFaq } = followups;
  const parts = [];

  parts.push(columnUpdate(ifsca.slug, "seo_title", ifsca.seoTitle, a, b, "search title"));
  parts.push(columnUpdate(ifsca.slug, "seo_description", ifsca.seoDescription, a, b, "search description"));
  for (const change of ifsca.changes) parts.push(sectionUpdate(ifsca.slug, change, a, b));
  parts.push(appendSection(ifsca.slug, ifsca.append, forward));

  for (const change of aiAttacks.changes) parts.push(sectionUpdate(aiAttacks.slug, change, a, b));
  parts.push(appendSection(aiAttacks.slug, aiAttacks.append, forward));

  for (const guide of guides) for (const change of guide.changes) parts.push(sectionUpdate(guide.slug, change, a, b));

  parts.push(faqUpdate(supportFaq, forward));
  return parts.join("\n\n");
}

function script(followups, { header, forward }) {
  return `${header}

do $$
declare
  audit_insights boolean;
  audit_services boolean;
  changed integer;
  skipped text[] := '{}';
begin
  if to_regclass('public.insights') is null or to_regclass('public.services') is null then
    raise exception 'Run the CMS schema migration before this content migration.';
  end if;

  audit_insights := ${triggerCheck("insights")};
  audit_services := ${triggerCheck("services")};

  if audit_insights then alter table public.insights disable trigger c_audit; end if;
  if audit_services then alter table public.services disable trigger c_audit; end if;

${updates(followups, forward)}

  if audit_insights then alter table public.insights enable trigger c_audit; end if;
  if audit_services then alter table public.services enable trigger c_audit; end if;

  if cardinality(skipped) > 0 then
    raise notice 'Left unchanged (edited in the admin, or already changed): %', array_to_string(skipped, ', ');
  end if;
end $$;
`;
}

export async function buildSeoFollowupsMigration() {
  const { seoFollowups } = await load("lib/content/seo-followups.ts");

  const migration = script(seoFollowups, {
    forward: true,
    header: `-- Generated by scripts/generate-seo-followups-migration.mjs - do not edit by hand.
-- Follow-ups to the SEO/AEO report of 13 December 2026 (lib/content/seo-followups.ts), written on 14 December 2026.
-- Guarded updates: the IFSCA guide (search title and description, two sections, a "Sources" section), the CERT-In
-- payment-workflow guide (one section, a "Sources" section), one contextual link in each of the three older guides,
-- and one more question on /services/managed-it. A section or row changed in the admin is left as the editor wrote it.
-- Safe to run again. Deploy the code that reads links in a guide's paragraphs first (app/insights/[slug]/page.tsx).
-- supabase/rollback/12-seo-aeo-followups-rollback.sql puts everything back.`,
  });

  const rollback = script(seoFollowups, {
    forward: false,
    header: `-- Generated by scripts/generate-seo-followups-migration.mjs - do not edit by hand.
-- Puts back what ${MIGRATION} changed: the guides' wording, the two "Sources" sections and the added question.
-- Each update holds only while the row still reads as the migration left it, so an edit made in the admin since is kept.`,
  });

  return { migration, rollback };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { migration, rollback } = await buildSeoFollowupsMigration();
  const files = [
    [MIGRATION, migration],
    [ROLLBACK, rollback],
  ];

  if (process.argv.includes("--check")) {
    let stale = false;
    for (const [path, sql] of files) {
      let current = "";
      try {
        current = readFileSync(new URL(path, root), "utf8");
      } catch {}
      if (current !== sql) {
        console.error(`${path} is out of date. Run: node scripts/generate-seo-followups-migration.mjs`);
        stale = true;
      } else {
        console.log(`${path} is up to date.`);
      }
    }
    if (stale) process.exit(1);
  } else {
    for (const [path, sql] of files) {
      writeFileSync(new URL(path, root), sql);
      console.log(`Wrote ${path}`);
    }
  }
}
