// Generates the additive migration for the third copy pass (lib/content/copy-refresh.ts, managedItLanding),
// and the rollback that puts the three places back:
//
//   node scripts/generate-managed-it-landing-migration.mjs          writes both files
//   node scripts/generate-managed-it-landing-migration.mjs --check  exits 1 if either file on disk is out of date
//
// What it changes, and why it is a new migration rather than an edit of an earlier one:
//
//   The live pages read their text from the database, which the earlier migrations filled and
//   changed; those files have run and stay as they are. Three small places change now, each as an
//   UPDATE that still holds only while the row reads as it did on 8 December 2026:
//
//     * services / managed-it: the search description;
//     * services / managed-it: the one question "Where is managed IT delivered from?" (the other
//       questions are not touched, so a question an editor added or reworded is kept);
//     * blog_posts / the Chennai guide: its last section, "Talk to Infeara about managed IT" (no other
//       section is touched).
//
//   A row an editor has changed in the admin no longer matches its guard and is left exactly as
//   the editor wrote it. Running the script's SQL twice changes nothing the second time. The audit
//   trigger is switched off while the rows change, as the earlier content migrations do, and back on
//   before the block ends, and only if it was on when the block began.
//
// Exports `buildManagedItLandingMigration()` so tests/managed-it-landing.test.mjs can check the files on disk
// still match the content.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { json, load, q } from "./generate-resource-seed.mjs";

const root = new URL("../", import.meta.url);

export const MIGRATION = "supabase/migrations/20261208150000_managed_it_landing_page.sql";
export const ROLLBACK = "supabase/rollback/11-managed-it-landing-page-rollback.sql";

const triggerCheck = (table) => `to_regclass('public.${table}') is not null and exists (
  select 1 from pg_trigger
  where tgrelid = 'public.${table}'::regclass and tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'
)`;

/** The three guarded updates, turning `a` into `b`. The forward run is from → to; the rollback is to → from. */
function updates(landing, a, b) {
  const { service, blog } = landing;
  const slug = q(service.slug);
  const oldFaq = json(service.faq[a]);
  const newFaq = json(service.faq[b]);
  const oldParagraphs = json(blog[a]);
  const newParagraphs = json(blog[b]);
  const heading = q(blog.heading);

  return `  -- /services/managed-it: the search description
  update public.services
    set seo_description = ${q(service.seoDescription[b])}
    where slug = ${slug} and status = 'published'
      and seo_description = ${q(service.seoDescription[a])};
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/managed-it (search description)'); end if;

  -- /services/managed-it: one question, "${service.faq[a].question}" -> "${service.faq[b].question}"
  update public.services
    set faqs = (
      select jsonb_agg(case when item.faq = ${oldFaq} then ${newFaq} else item.faq end order by item.ordinal)
      from jsonb_array_elements(faqs) with ordinality as item(faq, ordinal)
    )
    where slug = ${slug} and status = 'published'
      and exists (select 1 from jsonb_array_elements(faqs) as one(faq) where one.faq = ${oldFaq});
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/managed-it (one question)'); end if;

  -- /blogs/${blog.slug}: the last section, "${blog.heading}"
  update public.blog_posts
    set body = (
      select jsonb_agg(
        case when item.section ->> 'heading' = ${heading} and item.section -> 'paragraphs' = ${oldParagraphs}
          then jsonb_set(item.section, '{paragraphs}', ${newParagraphs})
          else item.section end
        order by item.ordinal)
      from jsonb_array_elements(body) with ordinality as item(section, ordinal)
    )
    where slug = ${q(blog.slug)} and status = 'published'
      and exists (
        select 1 from jsonb_array_elements(body) as one(section)
        where one.section ->> 'heading' = ${heading} and one.section -> 'paragraphs' = ${oldParagraphs}
      );
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/blogs/${blog.slug} (last section)'); end if;`;
}

function script(landing, { header, a, b }) {
  return `${header}

do $$
declare
  audit_services boolean;
  audit_blog_posts boolean;
  changed integer;
  skipped text[] := '{}';
begin
  if to_regclass('public.services') is null or to_regclass('public.blog_posts') is null then
    raise exception 'Run the service and resource-module schema migrations before this content migration.';
  end if;

  audit_services := ${triggerCheck("services")};
  audit_blog_posts := ${triggerCheck("blog_posts")};

  if audit_services then alter table public.services disable trigger c_audit; end if;
  if audit_blog_posts then alter table public.blog_posts disable trigger c_audit; end if;

${updates(landing, a, b)}

  if audit_services then alter table public.services enable trigger c_audit; end if;
  if audit_blog_posts then alter table public.blog_posts enable trigger c_audit; end if;

  if cardinality(skipped) > 0 then
    raise notice 'Left unchanged (edited in the admin, or already changed): %', array_to_string(skipped, ', ');
  end if;
end $$;
`;
}

export async function buildManagedItLandingMigration() {
  const { managedItLanding } = await load("lib/content/copy-refresh.ts");

  const migration = script(managedItLanding, {
    a: "from",
    b: "to",
    header: `-- Generated by scripts/generate-managed-it-landing-migration.mjs - do not edit by hand.
-- Third copy pass, 8 December 2026: the managed IT page and the Chennai guide (lib/content/copy-refresh.ts, managedItLanding).
-- Three guarded updates: the page's search description, one of its questions, and the last section of the guide.
-- A row changed in the admin is left as the editor wrote it. Safe to run again.
-- supabase/rollback/11-managed-it-landing-page-rollback.sql puts the three places back.`,
  });

  const rollback = script(managedItLanding, {
    a: "to",
    b: "from",
    header: `-- Generated by scripts/generate-managed-it-landing-migration.mjs - do not edit by hand.
-- Puts back what ${MIGRATION} changed: the search description, one question and the guide's last section.
-- Each update holds only while the row still reads as the migration left it, so an edit made in the admin since is kept.`,
  });

  return { migration, rollback };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const { migration, rollback } = await buildManagedItLandingMigration();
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
        console.error(`${path} is out of date. Run: node scripts/generate-managed-it-landing-migration.mjs`);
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
