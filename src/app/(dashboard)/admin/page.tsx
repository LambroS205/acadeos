import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Palette,
  Radar,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  computeAlertDistribution,
  computeDepartmentCompetencyAnalytics,
  computeSlaAnalytics,
} from "@/lib/alerts";
import { AdminExecutiveCharts } from "@/components/charts/AdminExecutiveCharts";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProceduresOverviewTable } from "@/components/dashboard/PortalTables";
import { TenantLogo } from "@/components/shared/TenantLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
    requests,
    alerts,
    studentsWithSnapshot,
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
    prisma.serviceRequest.findMany({
      where: { organizationId: orgId },
      select: {
        status: true,
        slaDueAt: true,
        updatedAt: true,
        template: {
          select: { code: true, name: true },
        },
      },
    }),
    prisma.earlyWarningAlert.findMany({
      where: { organizationId: orgId },
      select: { severity: true, status: true },
    }),
    prisma.profile.findMany({
      where: { organizationId: orgId, role: "STUDENT" },
      select: {
        department: { select: { code: true, name: true } },
        competencySnapshots: {
          orderBy: { computedAt: "desc" },
          take: 1,
          select: {
            foundationScore: true,
            majorScore: true,
            publicAdminScore: true,
            digitalSkillScore: true,
            researchScore: true,
            overallScore: true,
          },
        },
      },
    }),
  ]);

  const slaAnalytics = computeSlaAnalytics(
    requests.map((r) => ({
      status: r.status,
      dueAt: r.slaDueAt,
      updatedAt: r.updatedAt,
      procedureCode: r.template.code,
      procedureName: r.template.name,
    }))
  );

  const competencyAnalytics = computeDepartmentCompetencyAnalytics(
    studentsWithSnapshot.flatMap((st) => {
      const snap = st.competencySnapshots[0];
      if (!snap) return [];
      return [
        {
          departmentCode: st.department?.code ?? "UNASSIGNED",
          departmentName: st.department?.name ?? "Chưa phân khoa",
          foundationScore: Number(snap.foundationScore),
          majorScore: Number(snap.majorScore),
          publicAdminScore: Number(snap.publicAdminScore),
          digitalSkillScore: Number(snap.digitalSkillScore),
          researchScore: Number(snap.researchScore),
          overallScore: Number(snap.overallScore),
        },
      ];
    })
  );

  const alertDistribution = computeAlertDistribution(alerts);
  const openAlertsCount = alerts.filter((a) => a.status !== "RESOLVED").length;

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

          <div className="flex flex-wrap items-center gap-2">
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
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/settings">
                <Palette className="size-4" aria-hidden="true" />
                Cấu hình quy chế & ngưỡng
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Khoa / Đơn vị"
          value={departmentsCount}
          hint={`${usersCount} tài khoản · ${coursesCount} học phần`}
          icon={<Building2 className="size-5" />}
        />
        <StatCard
          label="Tỷ lệ SLA đúng hạn"
          value={`${slaAnalytics.onTimeRatePct}%`}
          hint={`${slaAnalytics.onTime}/${slaAnalytics.total} hồ sơ đúng hạn · ${slaAnalytics.overdue} quá hạn`}
          icon={<ClipboardCheck className="size-5" />}
        />
        <StatCard
          label="Điểm năng lực số TB"
          value={
            competencyAnalytics.totalStudents > 0
              ? `${competencyAnalytics.avgScores.overallScore}/100`
              : "—"
          }
          hint={`Trên ${competencyAnalytics.totalStudents} SV có snapshot`}
          icon={<Radar className="size-5" />}
        />
        <StatCard
          label="Cảnh báo sớm chưa đóng"
          value={openAlertsCount}
          hint={`Tổng ${alertDistribution.total} cảnh báo học vụ`}
          icon={<AlertTriangle className="size-5" />}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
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

      <AdminExecutiveCharts
        sla={slaAnalytics}
        competency={competencyAnalytics}
        alerts={alertDistribution}
        primaryColor={branding.primaryColor}
        orgName={session.organization.name}
      />

      <Card>
        <CardHeader>
          <CardTitle>Danh mục thủ tục của tổ chức</CardTitle>
          <CardDescription>
            Cấu hình thủ tục hành chính một cửa, SLA và lệ phí áp dụng riêng cho {session.organization.name}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProceduresOverviewTable
            rows={procedures.map((p) => ({ ...p, feeAmount: Number(p.feeAmount) }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}