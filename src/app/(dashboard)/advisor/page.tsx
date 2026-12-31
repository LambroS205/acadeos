import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  FileCheck2,
  Radar,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProceduresOverviewTable } from "@/components/dashboard/PortalTables";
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

export default async function AdvisorDashboardPage() {
  const session = await requireRole(["ADVISOR"], { currentPath: "/advisor" });
  const orgId = session.organization.id;
  const advisorId = session.profile.id;

  const [
    advisedClassesCount,
    openAlertsCount,
    pendingAchievementsCount,
    advisorProcedures,
    orgStudents,
  ] = await Promise.all([
    prisma.academicClass.count({
      where: { organizationId: orgId, advisorId },
    }),
    prisma.earlyWarningAlert.count({
      where: { organizationId: orgId, status: "OPEN" },
    }),
    prisma.researchAchievement.count({
      where: { organizationId: orgId, isVerified: false },
    }),
    prisma.procedureTemplate.findMany({
      where: { organizationId: orgId, requiresAdvisor: true },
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
    prisma.profile.findMany({
      where: { organizationId: orgId, role: "STUDENT" },
      orderBy: { userCode: "asc" },
      take: 20,
      select: {
        id: true,
        userCode: true,
        fullName: true,
        academicClass: { select: { code: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-6">
        <Badge variant="brand">Cố vấn học tập · {session.organization.branding.shortName}</Badge>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Xin chào, {session.profile.fullName}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Mã cán bộ: <span className="font-mono font-semibold text-foreground">{session.profile.userCode}</span>
          {session.profile.departmentName ? ` · ${session.profile.departmentName}` : ""}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Lớp đang cố vấn"
          value={advisedClassesCount}
          hint="Phạm vi trong tổ chức"
          icon={<Users className="size-5" />}
        />
        <StatCard
          label="Thủ tục cần sơ duyệt"
          value={advisorProcedures.length}
          hint="Biểu mẫu yêu cầu ý kiến CVHT"
          icon={<FileCheck2 className="size-5" />}
        />
        <StatCard
          label="NCKH chờ xác minh"
          value={pendingAchievementsCount}
          hint="Minh chứng chưa duyệt"
          icon={<Award className="size-5" />}
        />
        <Link href="/advisor/alerts" className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <StatCard
            label="Cảnh báo sớm đang mở"
            value={openAlertsCount}
            hint="Nhấn để quét & xử lý cảnh báo"
            icon={<AlertTriangle className="size-5" />}
          />
        </Link>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Radar className="size-4 text-primary" />
            Theo dõi Biểu đồ năng lực số sinh viên ({orgStudents.length})
          </CardTitle>
          <CardDescription>
            Chọn sinh viên để xem chi tiết Radar 5 trục, GPA tích lũy và thành tích NCKH.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {orgStudents.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có sinh viên nào trong tổ chức.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {orgStudents.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-slate-50/70 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{st.fullName}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {st.userCode} {st.academicClass ? `· ${st.academicClass.code}` : ""}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/advisor/students/${st.id}`}>
                      Hồ sơ
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thủ tục một cửa thuộc diện sơ duyệt của Cố vấn</CardTitle>
          <CardDescription>
            Các thủ tục được cấu hình <code>requiresAdvisor = true</code> tại {session.organization.name}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProceduresOverviewTable
            rows={advisorProcedures.map((p) => ({ ...p, feeAmount: Number(p.feeAmount) }))}
            caption="Thủ tục yêu cầu sơ duyệt của cố vấn học tập"
          />
        </CardContent>
      </Card>
    </div>
  );
}