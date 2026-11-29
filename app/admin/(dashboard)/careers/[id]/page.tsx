import Link from "next/link";
import { notFound } from "next/navigation";
import { CareersSchemaNotice } from "@/components/admin/CareersSchemaNotice";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { EntityForm } from "@/components/admin/EntityForm";
import { Panel, PublishFields, ReadOnlyField, SelectField, TextField, TextareaField } from "@/components/admin/Field";
import { PageHeader } from "@/components/admin/PageHeader";
import { SeoPanel } from "@/components/admin/SeoPanel";
import { LIMITS, roleIsClosed } from "@/lib/admin/career-validation";
import { deleteRole, saveRole } from "@/lib/admin/career-actions";
import { isMissingSchema } from "@/lib/admin/errors";
import { toIstInput } from "@/lib/admin/forms";
import { tableIsMissing } from "@/lib/admin/list-query";
import { canEdit, requireStaff } from "@/lib/auth/dal";
import { dayLabel, employmentTypeLabel, employmentTypes, rolePath, type EmploymentType } from "@/lib/content/careers";
import { istDate } from "@/lib/content/dates";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const COLUMNS =
  "id,slug,title,team,location,remote,employment_type,experience,summary,description,responsibilities,requirements,closes_on,sort_order,seo_title,seo_description,status,published_at";

type Row = {
  id: string;
  slug: string;
  title: string;
  team: string;
  location: string;
  remote: boolean;
  employment_type: EmploymentType;
  experience: string;
  summary: string;
  description: string;
  responsibilities: string[] | null;
  requirements: string[] | null;
  closes_on: string | null;
  sort_order: number;
  seo_title: string;
  seo_description: string;
  status: "draft" | "published" | "archived";
  published_at: string | null;
};

const blank: Row = {
  id: "",
  slug: "",
  title: "",
  team: "",
  location: "",
  remote: false,
  employment_type: "full_time",
  experience: "",
  summary: "",
  description: "",
  responsibilities: [],
  requirements: [],
  closes_on: null,
  sort_order: 0,
  seo_title: "",
  seo_description: "",
  status: "draft",
  published_at: null,
};

export default async function RoleEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireStaff();
  const { id } = await params;
  const { error: actionError } = await searchParams;
  const isNew = id === "new";
  const supabase = await createClient();

  let row = blank;
  if (isNew) {
    if (await tableIsMissing("job_openings")) return <CareersSchemaNotice />;
  } else {
    const { data, error } = await supabase.from("job_openings").select(COLUMNS).eq("id", id).maybeSingle();

    if (isMissingSchema(error)) return <CareersSchemaNotice />;
    if (!data) notFound();
    row = data as Row;
  }

  const editable = canEdit(user);
  const today = istDate(new Date().toISOString()) ?? "";
  const closedButPublished = row.status === "published" && roleIsClosed(row.closes_on, today);
  const visibleOnSite = row.status === "published" && !closedButPublished;

  return (
    <>
      <PageHeader
        eyebrow="Careers"
        title={isNew ? "New role" : row.title}
        description={
          isNew
            ? "Describe an open role. Its address will be /careers/opportunities/slug, where people read it and apply."
            : `Editing ${rolePath(row.slug)}`
        }
        actions={
          <>
            <Link href="/admin/careers" className="admin-btn admin-btn-ghost">
              All roles
            </Link>
            {!isNew && visibleOnSite ? (
              <Link href={rolePath(row.slug)} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost">
                View page ↗
              </Link>
            ) : null}
          </>
        }
      />

      {actionError ? (
        <p role="alert" className="mt-4 rounded-md border border-coral-ink/30 bg-coral/10 px-4 py-3 text-[0.85rem] text-coral-ink">
          {actionError}
        </p>
      ) : null}

      {closedButPublished && row.closes_on ? (
        <p className="mt-4 rounded-md border border-navy/15 bg-navy/5 px-4 py-3 text-[0.85rem] text-charcoal/80">
          This role closed on {dayLabel(row.closes_on)}, so it is no longer shown on the website. To open it again, give it a
          later closing date or clear the date.
        </p>
      ) : null}

      <div className="mt-6">
        <EntityForm action={saveRole} submitLabel={isNew ? "Create role" : "Save changes"}>
          <input type="hidden" name="id" value={isNew ? "" : row.id} />
          {!isNew ? <input type="hidden" name="slug" value={row.slug} /> : null}

          {editable ? (
            <>
              <Panel title="Role details" columns={2}>
                <TextField name="title" label="Title" defaultValue={row.title} required className="sm:col-span-2" />
                {isNew ? (
                  <TextField
                    name="slug"
                    label="Slug"
                    defaultValue={row.slug}
                    hint="Lowercase words separated by hyphens. Locked after creation."
                    required
                  />
                ) : (
                  <ReadOnlyField label="Slug" value={rolePath(row.slug)} hint="Locked after creation." />
                )}
                <TextField name="team" label="Team" defaultValue={row.team} required hint="For example Service operations." />
                <TextField
                  name="location"
                  label="Location"
                  defaultValue={row.location}
                  required
                  hint="Where it is based or how it is done, for example “Chennai and client sites”. Unless the role is remote, search engines are told it is based in Chennai, Tamil Nadu."
                />
                <div className="flex items-end pb-2">
                  <label className="flex items-start gap-3 text-[0.88rem] leading-relaxed text-charcoal/80">
                    <input type="checkbox" name="remote" defaultChecked={row.remote} className="mt-1" />
                    <span>Can be done entirely remotely. Tick only if that is true: search engines are told so.</span>
                  </label>
                </div>
                <SelectField
                  name="employment_type"
                  label="Type"
                  defaultValue={row.employment_type}
                  options={employmentTypes.map((value) => ({ value, label: employmentTypeLabel[value] }))}
                />
                <TextField name="experience" label="Experience" defaultValue={row.experience} hint="For example 3 to 5 years. Optional." />
                <TextField
                  name="closes_on"
                  type="date"
                  label="Last day to apply"
                  defaultValue={row.closes_on}
                  hint="Optional. The role leaves the website by itself after this day (India time)."
                />
                <TextField
                  name="sort_order"
                  type="number"
                  label="Order"
                  defaultValue={row.sort_order}
                  hint="Lower numbers come first in the list of roles."
                />
              </Panel>

              <Panel
                title="The role"
                description="Plain text. State the real scope: no salary, benefit or perk that has not been agreed."
              >
                <TextareaField
                  name="summary"
                  label="Summary"
                  defaultValue={row.summary}
                  rows={3}
                  required
                  hint={`Shown in the list of roles. Up to ${LIMITS.summary} characters.`}
                />
                <TextareaField
                  name="description"
                  label="Full description"
                  defaultValue={row.description}
                  rows={12}
                  hint="Shown on the role's own page. Leave a blank line between paragraphs. Needed before the role can be published."
                />
                <TextareaField
                  name="responsibilities"
                  label="What the person will do"
                  defaultValue={(row.responsibilities ?? []).join("\n")}
                  rows={6}
                  hint="One item per line."
                />
                <TextareaField
                  name="requirements"
                  label="What we are looking for"
                  defaultValue={(row.requirements ?? []).join("\n")}
                  rows={6}
                  hint="One item per line."
                />
              </Panel>
            </>
          ) : null}

          <SeoPanel
            seoTitle={row.seo_title}
            seoDescription={row.seo_description}
            editable={editable}
            fallbackNote="the role's title and the start of its summary"
          />

          {editable ? (
            <Panel
              title="Publishing"
              description="A role is shown on the website only when it is published, its publish time has come and its last day to apply has not passed."
            >
              <PublishFields status={row.status} publishedAt={toIstInput(row.published_at)} />
            </Panel>
          ) : null}
        </EntityForm>

        {!isNew && editable ? (
          <form action={deleteRole} className="mt-6 border-t border-navy/10 pt-5">
            <input type="hidden" name="id" value={row.id} />
            <input type="hidden" name="slug" value={row.slug} />
            <ConfirmButton message={`Delete “${row.title}”? This removes the role and cannot be undone. Applications already received stay in Leads.`}>
              Delete role
            </ConfirmButton>
          </form>
        ) : null}
      </div>
    </>
  );
}
