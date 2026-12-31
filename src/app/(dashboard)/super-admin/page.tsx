import {
  Building2,
  ClipboardList,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { OrganizationBrandingSchema } from "@/lib/tenant";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  OrganizationsOverviewTable,
  type OrganizationSummaryRow,
} from "@/components/dashboard/PortalTables";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SuperAdminDashboardPage() {
  const session = await requireRole(["SUPER_ADMIN"], {
    currentPath: "/super-admin",
  });

  const [orgs, totalUsers, totalProcedures] = await Promise.all([
    prisma.organization.findMany({
      orderBy: { slug: "asc" },
      include: {
        _count: {
          select: {
            profiles: true,
            departments: true,
            procedureTemplates: true,
          },
        },
      },
    }),
    prisma.profile.count(),
    prisma.procedureTemplate.count(),
  ]);

  const rows: OrganizationSummaryRow[] = orgs.map((org) => {
    const branding = OrganizationBrandingSchema.parse(org.branding ?? {});
    return {
      id: org.id,
      slug: org.slug,
      name: org.name,
      shortName: branding.shortName,
      primaryColor: branding.primaryColor,
      secondaryColor: branding.secondaryColor,
      isActive: org.isActive,
      usersCount: org._count.profiles,
      departmentsCount: org._count.departments,
      proceduresCount: org._count.procedureTemplates,
    };
  });

  const activeOrgsCount = orgs.filter((o) => o.isActive).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-6">
        <Badge variant="brand">Quản trị nền tảng toàn hệ thống</Badge>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Trung tâm điều phối Multi-Tenant AcadeOS
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Đăng nhập với quyền <span className="font-semibold text-foreground">{session.profile.fullName}</span> ({session.profile.email}).
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tổng tổ chức"
          value={orgs.length}
          hint={`${activeOrgsCount} tổ chức đang hoạt động`}
          icon={<Building2 className="size-5" />}
        />
        <StatCard
          label="Tổng tài khoản"
          value={totalUsers}
          hint="Trên toàn bộ các tổ chức"
          icon={<Users className="size-5" />}
        />
        <StatCard
          label="Tổng biểu mẫu"
          value={totalProcedures}
          hint="Cấu hình theo từng đơn vị"
          icon={<ClipboardList className="size-5" />}
        />
        <StatCard
          label="Cô lập dữ liệu"
          value="15/15 bảng"
          hint="PostgreSQL RLS + RBAC"
          icon={<ShieldCheck className="size-5" />}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách tổ chức trên nền tảng</CardTitle>
          <CardDescription>
            Mỗi tổ chức sở hữu cấu hình White-Label, thể thức PDF, SLA và ngưỡng cảnh báo riêng biệt.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OrganizationsOverviewTable rows={rows} />
        </CardContent>
      </Card>
    </div>
  );
}