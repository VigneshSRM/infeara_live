import Link from "next/link";
import { CareersSchemaNotice } from "@/components/admin/CareersSchemaNotice";
import { Flash } from "@/components/admin/Flash";
import { ListToolbar } from "@/components/admin/ListToolbar";
import { PageHeader } from "@/components/admin/PageHeader";
import { Pager } from "@/components/admin/Pager";
import { ListError, ResourceTable, type Column } from "@/components/admin/ResourceTable";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { roleIsClosed } from "@/lib/admin/career-validation";
import { isMissingSchema } from "@/lib/admin/errors";
import { istLabel } from "@/lib/admin/forms";
import { fetchListPage } from "@/lib/admin/list-query";
import { isFiltered, parseListParams, type ExtraFilterSpec, type RawParams } from "@/lib/admin/list-params";
import { canEdit, requireStaff } from "@/lib/auth/dal";
import { dayLabel, employmentTypeLabel, employmentTypes, locationLabel, type EmploymentType } from "@/lib/content/careers";
import { istDate } from "@/lib/content/dates";

export const dynamic = "force-dynamic";

const PATH = "/admin/careers";

const EXTRAS: ExtraFilterSpec[] = [
  {
    name: "type",
    label: "Type",
    options: employmentTypes.map((value) => ({ value, label: employmentTypeLabel[value] })),
  },
];

type Row = {
  id: string;
  slug: string;
  title: string;
  team: string;
  location: string;
  remote: boolean;
  employment_type: EmploymentType;
  closes_on: string | null;
  sort_order: number;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  updated_at: string;
};

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function CareersListPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const user = await requireStaff();
  const raw = await searchParams;
  const params = parseListParams(raw, EXTRAS);

  const { rows, window, error } = await fetchListPage<Row>({
    table: "job_openings",
    columns: "id,slug,title,team,location,remote,employment_type,closes_on,sort_order,status,published_at,updated_at",
    params,
    searchColumns: ["title", "slug", "team", "location"],
    extraColumns: { type: "employment_type" },
    order: [{ column: "sort_order" }, { column: "created_at", ascending: false }],
  });

  if (isMissingSchema(error)) return <CareersSchemaNotice />;

  const now = Date.now();
  const today = istDate(new Date(now).toISOString()) ?? "";
  const columns: Column<Row>[] = [
    { header: "Order", cell: (row) => row.sort_order },
    {
      header: "Role",
      className: "",
      cell: (row) => (
        <>
          <Link href={`${PATH}/${row.id}`} className="font-heading text-navy underline-offset-4 hover:underline">
            {row.title}
          </Link>
          <span className="block font-mono text-[0.74rem] text-charcoal/60">{row.slug}</span>
        </>
      ),
    },
    { header: "Team", cell: (row) => row.team },
    {
      header: "Location and type",
      cell: (row) => (
        <>
          {locationLabel(row)}
          <span className="block text-[0.76rem] text-charcoal/60">
            {employmentTypeLabel[row.employment_type] ?? row.employment_type}
          </span>
        </>
      ),
    },
    {
      header: "Closes",
      cell: (row) =>
        row.closes_on ? (
          <>
            <span className="whitespace-nowrap">{dayLabel(row.closes_on)}</span>
            {row.status === "published" && roleIsClosed(row.closes_on, today) ? (
              <span className="block text-[0.74rem] text-coral-ink">Closed: not shown on the site</span>
            ) : null}
          </>
        ) : (
          "—"
        ),
    },
    {
      header: "Status",
      className: "",
      cell: (row) => (
        <StatusBadge
          status={row.status}
          scheduled={row.status === "published" && Boolean(row.published_at && new Date(row.published_at).getTime() > now)}
        />
      ),
    },
    { header: "Updated", className: "whitespace-nowrap text-charcoal/70", cell: (row) => istLabel(row.updated_at) },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Careers"
        title="Open roles"
        description="Shown at /careers/opportunities, each with a page of its own where people read the description and apply. A role is shown once it is published, and it leaves the site by itself after its closing day."
        actions={
          <>
            <Link href="/admin/leads?q=Careers" className="admin-btn admin-btn-ghost">
              Applications
            </Link>
            {canEdit(user) ? (
              <Link href={`${PATH}/new`} className="admin-btn admin-btn-primary">
                New role
              </Link>
            ) : null}
          </>
        }
      />

      <Flash saved={one(raw.saved)} deleted={one(raw.deleted)} error={one(raw.error)} />

      <ListToolbar
        action={PATH}
        params={params}
        label="Search roles"
        placeholder="Title, slug, team or location"
        extras={EXTRAS}
      />

      {error ? <ListError /> : null}

      <ResourceTable
        caption="Open roles"
        rows={rows}
        columns={columns}
        filtered={isFiltered(params)}
        clearHref={PATH}
        emptyMessage="No roles yet. The website says there are no open roles until you add one."
      />

      <Pager basePath={PATH} params={params} window={window} noun="roles" />
    </>
  );
}
