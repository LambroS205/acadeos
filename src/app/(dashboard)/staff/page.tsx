import {
  Briefcase,
  ClipboardList,
  FileCheck2,
  GraduationCap,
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

export default async function StaffDashboardPage() {
  const session = await requireRole(["STAFF"], { currentPath: "/staff" });
  const orgId = session.organization.id;

  const [
    pendingRequestsCount,
    coursesCount,
    opportunitiesCount,
    procedures,
  ] = await Promise.all([
    prisma.serviceRequest.count({
      where: {
        organizationId: orgId,
        status: { in: ["SUBMITTED", "IN_REVIEW"] },
      },
    }),
    prisma.course.count({
      where: { organizationId: orgId },
    }),
    prisma.careerOpportunity.count({
      where: { organizationId: orgId, isActive: true },
    }),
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
        <Badge variant="brand">Chuyên viên phòng ban · {session.organization.branding.shortName}</Badge>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Bàn làm việc — {session.profile.fullName}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Mã cán bộ: <span className="font-mono font-semibold text-foreground">{session.profile.userCode}</span> · Tổ chức: {session.organization.name}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Hồ sơ chờ xử lý"
          value={pendingRequestsCount}
          hint="Trạng thái Đã nộp / Đang thẩm định"
          icon={<FileCheck2 className="size-5" />}
        />
        <StatCard
          label="Danh mục thủ tục"
          value={procedures.length}
          hint={`SLA mặc định ${session.organization.settings.defaultSlaHours}h`}
          icon={<ClipboardList className="size-5" />}
        />
        <StatCard
          label="Học phần đào tạo"
          value={coursesCount}
          hint="Gắn 5 trục năng lực số"
          icon={<GraduationCap className="size-5" />}
        />
        <StatCard
          label="Tin nghề nghiệp"
          value={opportunitiesCount}
          hint="Đang hiển thị cho sinh viên"
          icon={<Briefcase className="size-5" />}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Biểu mẫu thủ tục hành chính đang vận hành</CardTitle>
          <CardDescription>
            Dữ liệu được cô lập hoàn toàn theo tổ chức {session.organization.branding.shortName}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProceduresOverviewTable rows={procedures.map((p) => ({ ...p, feeAmount: Number(p.feeAmount) }))} />
        </CardContent>
      </Card>
    </div>
  );
}