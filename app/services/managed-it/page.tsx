import { notFound } from "next/navigation";
import { ManagedItSections } from "@/components/site/ManagedItSections";
import { ServiceDetailPage } from "@/components/site/ServiceDetailPage";
import { getService, listIndustries } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 300;

const serviceSlug = "managed-it";

export async function generateMetadata() {
  const service = await getService(serviceSlug);
  if (!service) return {};

  return pageMetadata({
    title: service.seo.title,
    description: service.seo.description,
    path: `/services/${service.slug}`,
  });
}

// The primary commercial page: the service's own text comes from the database, and the scope,
// delivery, industries and support sections are added after the shared delivery model. The sectors
// listed are the ones whose own page lists managed IT, so editing an industry updates this page too.
export default async function ManagedItServicePage() {
  const [service, industries] = await Promise.all([getService(serviceSlug), listIndustries()]);
  if (!service) notFound();

  return <ServiceDetailPage service={service} after={<ManagedItSections industries={industries} />} />;
}
