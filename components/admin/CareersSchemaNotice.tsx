import { Card, PageHeader } from "./PageHeader";

/**
 * Shown on the Careers screens while the job_openings table does not exist yet. The fix is one script, so
 * the notice names it and says how to run it. It never repeats a database message.
 */
export function CareersSchemaNotice() {
  return (
    <>
      <PageHeader
        eyebrow="Setup"
        title="Careers needs one setup step"
        description="This screen reads a table that has not been created in the database yet."
      />
      <Card className="mt-6 space-y-3 text-[0.9rem] leading-relaxed text-charcoal/80">
        <p>
          Open roles are managed from one script. It creates the table they are kept in and the rules about who may
          see and change them. It adds no roles: the website keeps saying there are none until you add one here.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Open <code className="rounded bg-navy/5 px-1.5 py-0.5">supabase/apply/08-careers.sql</code> in the repository
            on GitHub and copy all of it.
          </li>
          <li>
            In Supabase, open the SQL Editor, paste it into a new query, check that <strong>Role</strong> is{" "}
            <code className="rounded bg-navy/5 px-1.5 py-0.5">postgres</code>, and run it.
          </li>
          <li>Reload this page.</li>
        </ol>
        <p className="text-[0.84rem] text-charcoal/65">
          Safe to run twice: it never overwrites anything already there. Missing table:{" "}
          <code className="rounded bg-navy/5 px-1.5 py-0.5">job_openings</code>
        </p>
      </Card>
    </>
  );
}
