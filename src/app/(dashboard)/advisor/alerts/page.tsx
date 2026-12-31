import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ALERT_SEVERITY_RANK } from "@/lib/alerts";
import { AdvisorAlertsPortal } from "@/components/alerts/AdvisorAlertsPortal";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdvisorAlertsPage() {
  const session = await requireRole(["ADVISOR", "STAFF", "ORG_ADMIN"], {
    currentPath: "/advisor/alerts",
  });
  const orgId = session.organization.id;

  const [terms, rawAlerts] = await Promise.all([
    prisma.academicTerm.findMany({
      where: { organizationId: orgId },
      orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }],
      select: { id: true, code: true, name: true, isCurrent: true },
    }),
    prisma.earlyWarningAlert.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      include: {
        term: { select: { id: true, name: true } },
        student: {
          select: {
            id: true,
            userCode: true,
            fullName: true,
            email: true,
            academicClass: { select: { code: true } },
          },
        },
      },
    }),
  ]);

  const statusOrder = { OPEN: 0, ACKNOWLEDGED: 1, RESOLVED: 2 } as const;
  const alerts = [...rawAlerts]
    .sort((a, b) => {
      const stDiff = statusOrder[a.status] - statusOrder[b.status];
      if (stDiff !== 0) return stDiff;
      const sevDiff = ALERT_SEVERITY_RANK[b.severity] - ALERT_SEVERITY_RANK[a.severity];
      if (sevDiff !== 0) return sevDiff;
      return b.createdAt.getTime() - a.createdAt.getTime();
    })
    .map((a) => ({
      id: a.id,
      studentId: a.studentId,
      studentCode: a.student.userCode,
      studentName: a.student.fullName,
      studentEmail: a.student.email,
      classCode: a.student.academicClass?.code ?? null,
      termId: a.termId,
      termName: a.term.name,
      severity: a.severity,
      status: a.status,
      reason: a.reason,
      emailSent: a.emailSent,
      resolvedAt: a.resolvedAt ? a.resolvedAt.toISOString() : null,
      createdAt: a.createdAt.toISOString(),
    }));

  const defaultTermId = terms.find((t) => t.isCurrent)?.id ?? terms[0]?.id ?? "";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-6">
        <Badge variant="brand">Cảnh báo sớm học vụ · {session.organization.branding.shortName}</Badge>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Quản lý cảnh báo sớm 3 mức độ
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Phát hiện tự động sinh viên có nguy cơ học vụ theo quy chế của {session.organization.name}, gửi email nhắc nhở và lưu biên bản tư vấn.
        </p>
      </section>

      <AdvisorAlertsPortal
        terms={terms}
        defaultTermId={defaultTermId}
        alerts={alerts}
        thresholds={session.organization.settings.earlyWarning}
        orgName={session.organization.name}
      />
    </div>
  );
}