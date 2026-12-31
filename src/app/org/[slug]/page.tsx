import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import {
  OrganizationBrandingSchema,
  resolveOrganizationBySlug,
} from "@/lib/tenant";
import {
  AuthShowcaseShell,
  type TenantSwitcherItem,
} from "@/components/auth/AuthShowcaseShell";

export const dynamic = "force-dynamic";

interface OrgLoginPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ next?: string }>;
}

export default async function OrgLoginPage({
  params,
  searchParams,
}: OrgLoginPageProps) {
  const [{ slug }, query, session, orgRows] = await Promise.all([
    params,
    searchParams,
    getCurrentSession(),
    prisma.organization.findMany({
      where: { isActive: true },
      orderBy: { slug: "asc" },
      select: { slug: true, name: true, branding: true },
    }),
  ]);

  const organization = await resolveOrganizationBySlug(slug);
  if (!organization) {
    notFound();
  }

  const availableOrgs: TenantSwitcherItem[] = orgRows.map((row) => {
    const branding = OrganizationBrandingSchema.parse(row.branding ?? {});
    return {
      slug: row.slug,
      name: row.name,
      shortName: branding.shortName,
      primaryColor: branding.primaryColor,
    };
  });

  return (
    <AuthShowcaseShell
      organization={organization}
      availableOrgs={availableOrgs}
      isTenantScoped={true}
      nextPath={query.next}
      existingSession={session}
    />
  );
}