import {
  BookOpen,
  Building2,
  ClipboardList,
  Palette,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProceduresOverviewTable } from "@/components/dashboard/PortalTables";
import { TenantLogo } from "@/components/shared/TenantLogo";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function OrgAdminDashboardPage() {
  const session = await requireRole(["ORG_ADMIN"], { currentPath: "/admin" });
  const orgId = session.organization.id;
  const { branding, settings } = session.organization;

  const [
    departmentsCount,
    usersCount,
    coursesCount,
    procedures,
  ] = await Promise.all([
    prisma.department.count({ where: { organizationId: orgId } }),
    prisma.profile.count({ where: { organizationId: orgId } }),
    prisma.course.count({ where: { organizationId: orgId } }),
    prisma.procedureTemplate.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        slaHours: true,
        requiresAdvisor: true,
        feeAmount: true,
        isActive: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <TenantLogo
              logoUrl={branding.logoUrl}
              shortName={branding.shortName}
              institutionName={branding.institutionName}
              size="lg"
            />
            <div>
              <Badge variant="brand">Quản trị tổ chức · /{session.organization.slug}</Badge>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
                {session.organization.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                {branding.governingBody}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs shadow-xs">
            <Palette className="size-4 text-primary" aria-hidden="true" />
            <span
              className="size-4 rounded border border-slate-200"
              style={{ backgroundColor: branding.primaryColor }}
            />
            <span className="font-mono">{branding.primaryColor}</span>
            <span
              className="size-4 rounded border border-slate-200"
              style={{ backgroundColor: branding.secondaryColor }}
            />
            <span className="font-mono">{branding.secondaryColor}</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Khoa / Đơn vị"
          value={departmentsCount}
          hint="Cơ cấu tổ chức"
          icon={<Building2 className="size-5" />}
        />
        <StatCard
          label="Tài khoản đơn vị"
          value={usersCount}
          hint="Cô lập theo organization_id"
          icon={<Users className="size-5" />}
        />
        <StatCard
          label="Học phần"
          value={coursesCount}
          hint="Phân bổ theo 5 trục năng lực"
          icon={<BookOpen className="size-5" />}
        />
        <StatCard
          label="Thủ tục một cửa"
          value={procedures.length}
          hint={`SLA mặc định ${settings.defaultSlaHours}h · Tệp ≤ ${settings.maxUploadMb}MB`}
          icon={<ClipboardList className="size-5" />}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Danh mục thủ tục của tổ chức</CardTitle>
          <CardDescription>
            Cấu hình White-Label và quy chế quản trị sẽ mở rộng đầy đủ tại Giai đoạn 2.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProceduresOverviewTable rows={procedures.map((p) => ({ ...p, feeAmount: Number(p.feeAmount) }))} />
        </CardContent>
      </Card>
    </div>
  );
}