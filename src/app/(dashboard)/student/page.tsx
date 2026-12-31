import {
  Briefcase,
  FileCheck2,
  GraduationCap,
  Radar,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProceduresOverviewTable } from "@/components/dashboard/PortalTables";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const session = await requireRole(["STUDENT"], { currentPath: "/student" });
  const orgId = session.organization.id;
  const studentId = session.profile.id;

  const [
    myRequestsCount,
    myEnrollmentsCount,
    activeOpportunitiesCount,
    procedures,
    currentTerm,
  ] = await Promise.all([
    prisma.serviceRequest.count({
      where: { organizationId: orgId, studentId },
    }),
    prisma.enrollment.count({
      where: { organizationId: orgId, studentId },
    }),
    prisma.careerOpportunity.count({
      where: { organizationId: orgId, isActive: true },
    }),
    prisma.procedureTemplate.findMany({
      where: { organizationId: orgId, isActive: true },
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
    prisma.academicTerm.findFirst({
      where: { organizationId: orgId, isCurrent: true },
      select: { name: true, code: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="brand">{session.organization.branding.shortName}</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Xin chào, {session.profile.fullName}
            </h2>
            <p className="text-sm text-muted-foreground">
              MSSV: <span className="font-mono font-semibold text-foreground">{session.profile.userCode}</span>
              {session.profile.departmentName ? ` · ${session.profile.departmentName}` : ""}
              {session.profile.classCode ? ` · Lớp ${session.profile.classCode}` : ""}
            </p>
          </div>
          {currentTerm ? (
            <div className="rounded-lg border border-border bg-card px-4 py-2 text-right shadow-xs">
              <p className="text-xs text-muted-foreground">Học kỳ hiện tại</p>
              <p className="text-sm font-semibold text-foreground">{currentTerm.name}</p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Hồ sơ một cửa"
          value={myRequestsCount}
          hint={`${procedures.length} thủ tục đang mở`}
          icon={<FileCheck2 className="size-5" />}
        />
        <StatCard
          label="Học phần ghi nhận"
          value={myEnrollmentsCount}
          hint="Đồng bộ bảng điểm học kỳ"
          icon={<GraduationCap className="size-5" />}
        />
        <StatCard
          label="Biểu đồ năng lực"
          value="5 trục"
          hint="Thang điểm 0 – 100"
          icon={<Radar className="size-5" />}
        />
        <StatCard
          label="Cơ hội nghề nghiệp"
          value={activeOpportunitiesCount}
          hint="Tin thực tập/việc làm mở"
          icon={<Briefcase className="size-5" />}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Danh mục thủ tục một cửa hiện hành</CardTitle>
          <CardDescription>
            Áp dụng riêng cho {session.organization.name} (SLA mặc định {session.organization.settings.defaultSlaHours} giờ).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProceduresOverviewTable rows={procedures.map((p) => ({ ...p, feeAmount: Number(p.feeAmount) }))} />
        </CardContent>
      </Card>
    </div>
  );
}