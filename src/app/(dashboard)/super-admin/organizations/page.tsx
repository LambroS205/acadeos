import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { OrganizationBrandingSchema } from "@/lib/tenant";
import {
  OrganizationsManager,
  type ManagedOrganizationRow,
} from "@/components/admin/OrganizationsManager";

export const dynamic = "force-dynamic";

export default async function SuperAdminOrganizationsPage() {
  await requireRole(["SUPER_ADMIN"], {
    currentPath: "/super-admin/organizations",
  });

  const orgs = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          profiles: true,
          departments: true,
          procedureTemplates: true,
        },
      },
    },
  });

  const rows: ManagedOrganizationRow[] = orgs.map((org) => {
    const branding = OrganizationBrandingSchema.parse(org.branding ?? {});
    return {
      id: org.id,
      slug: org.slug,
      name: org.name,
      customDomain: org.customDomain,
      shortName: branding.shortName,
      primaryColor: branding.primaryColor,
      secondaryColor: branding.secondaryColor,
      isActive: org.isActive,
      usersCount: org._count.profiles,
      departmentsCount: org._count.departments,
      proceduresCount: org._count.procedureTemplates,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Tổ chức Multi-Tenant
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Khởi tạo trường/học viện mới, bật/tắt trạng thái và cấp tài khoản quản trị tổ chức đầu tiên.
        </p>
      </div>

      <OrganizationsManager organizations={rows} />
    </div>
  );
}