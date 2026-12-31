import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { resolvePostLoginRedirect } from "@/lib/auth-constants";
import {
  OrganizationBrandingSchema,
  parseOrganizationContext,
  resolveOrganizationByHost,
  type OrganizationContext,
} from "@/lib/tenant";
import {
  AuthShowcaseShell,
  type TenantSwitcherItem,
} from "@/components/auth/AuthShowcaseShell";

export const dynamic = "force-dynamic";

const FALLBACK_ORG: OrganizationContext = parseOrganizationContext({
  id: "00000000-0000-0000-0000-000000000000",
  slug: "apag",
  name: "AcadeOS Multi-Tenant",
  branding: {
    primaryColor: "#1d4ed8",
    secondaryColor: "#0f172a",
    governingBody: "HỆ SINH THÁI QUẢN TRỊ ĐẠI HỌC SỐ",
    institutionName: "ACADEOS MULTI-TENANT",
    shortName: "ACADEOS",
  },
  settings: {},
});

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [params, session, reqHeaders, orgRows] = await Promise.all([
    searchParams,
    getCurrentSession(),
    headers(),
    prisma.organization.findMany({
      where: { isActive: true },
      orderBy: { slug: "asc" },
      select: { slug: true, name: true, branding: true },
    }),
  ]);

  if (session) {
    redirect(resolvePostLoginRedirect(session.profile.role, params.next));
  }

  const host = reqHeaders.get("host") ?? "";
  const resolvedOrg = (await resolveOrganizationByHost(host)) ?? FALLBACK_ORG;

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
      organization={resolvedOrg}
      availableOrgs={availableOrgs}
      isTenantScoped={false}
      nextPath={params.next}
    />
  );
}