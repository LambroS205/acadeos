import {
  AlertTriangle,
  Award,
  FileCheck2,
  Users,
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

export default async function AdvisorDashboardPage() {
  const session = await requireRole(["ADVISOR"], { currentPath: "/advisor" });
  const orgId = session.organization.id;
  const advisorId = session.profile.id;

  const [
    advisedClassesCount,
    openAlertsCount,
    pendingAchievementsCount,
    advisorProcedures,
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
        <StatCard
          label="Cảnh báo sớm đang mở"
          value={openAlertsCount}
          hint="Theo quy chế cảnh báo của trường"
          icon={<AlertTriangle className="size-5" />}
        />
      </section>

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