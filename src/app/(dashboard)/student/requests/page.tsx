import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { parseProcedureFormSchema } from "@/lib/one-stop";
import { RealtimeRequestsListener } from "@/components/onestop/RealtimeRequestsListener";
import {
  StudentRequestsPortal,
  type StudentProcedureOption,
  type StudentRequestItem,
  type UploadedAttachment,
} from "@/components/onestop/StudentRequestsPortal";

export const dynamic = "force-dynamic";

export default async function StudentRequestsPage() {
  const session = await requireRole(["STUDENT"], {
    currentPath: "/student/requests",
  });
  const orgId = session.organization.id;
  const studentId = session.profile.id;

  const [templates, requests] = await Promise.all([
    prisma.procedureTemplate.findMany({
      where: { organizationId: orgId, isActive: true },
      orderBy: { code: "asc" },
    }),
    prisma.serviceRequest.findMany({
      where: { organizationId: orgId, studentId },
      orderBy: { createdAt: "desc" },
      include: {
        template: {
          select: { code: true, name: true, requiresAdvisor: true, feeAmount: true },
        },
        issuedDocument: { select: { documentCode: true } },
        auditLogs: {
          orderBy: { createdAt: "desc" },
          include: { actor: { select: { fullName: true } } },
        },
      },
    }),
  ]);

  const procedureOptions: StudentProcedureOption[] = templates.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    description: t.description,
    slaHours: t.slaHours,
    requiresAdvisor: t.requiresAdvisor,
    feeAmount: Number(t.feeAmount),
    fields: parseProcedureFormSchema(t.formSchema),
  }));

  const requestItems: StudentRequestItem[] = requests.map((r) => {
    const payloadObj =
      r.payload && typeof r.payload === "object"
        ? (r.payload as Record<string, unknown>)
        : {};
    const attachments = Array.isArray(payloadObj._attachments)
      ? (payloadObj._attachments as UploadedAttachment[])
      : [];

    return {
      id: r.id,
      requestCode: r.requestCode,
      status: r.status,
      procedureCode: r.template.code,
      procedureName: r.template.name,
      requiresAdvisor: r.template.requiresAdvisor,
      feeAmount: Number(r.template.feeAmount),
      dueAt: (r.slaDueAt ?? r.createdAt).toISOString(),
      createdAt: r.createdAt.toISOString(),
      attachments,
      issuedDocumentCode: r.issuedDocument?.documentCode ?? null,
      auditLogs: r.auditLogs.map((l) => ({
        id: l.id,
        fromStatus: l.fromStatus,
        toStatus: l.toStatus,
        note: l.note,
        actorName: l.actor.fullName,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Hành chính một cửa số
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Nộp đơn trực tuyến, theo dõi SLA thời gian thực và tải văn bản PDF gắn mã QR.
          </p>
        </div>
        <RealtimeRequestsListener organizationId={orgId} studentId={studentId} />
      </div>

      <StudentRequestsPortal
        procedures={procedureOptions}
        requests={requestItems}
        orgShortName={session.organization.branding.shortName}
        studentCode={session.profile.userCode}
        maxUploadMb={session.organization.settings.maxUploadMb}
      />
    </div>
  );
}