import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { RealtimeRequestsListener } from "@/components/onestop/RealtimeRequestsListener";
import {
  ReviewerQueuePortal,
  type ReviewerRequestItem,
} from "@/components/onestop/ReviewerQueuePortal";

export const dynamic = "force-dynamic";

export default async function StaffRequestsPage() {
  const session = await requireRole(["STAFF"], {
    currentPath: "/staff/requests",
  });
  const orgId = session.organization.id;

  const requests = await prisma.serviceRequest.findMany({
    where: {
      organizationId: orgId,
      status: { not: "DRAFT" },
    },
    orderBy: [{ slaDueAt: "asc" }, { createdAt: "desc" }],
    include: {
      template: { select: { code: true, name: true, requiresAdvisor: true } },
      student: { select: { fullName: true, userCode: true } },
      issuedDocument: { select: { documentCode: true } },
      auditLogs: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { fullName: true } } },
      },
    },
  });

  const items: ReviewerRequestItem[] = requests.map((r) => {
    const payloadObj =
      r.payload && typeof r.payload === "object"
        ? (r.payload as Record<string, unknown>)
        : {};
    return {
      id: r.id,
      requestCode: r.requestCode,
      status: r.status,
      procedureCode: r.template.code,
      procedureName: r.template.name,
      requiresAdvisor: r.template.requiresAdvisor,
      studentName: r.student.fullName,
      studentCode: r.student.userCode,
      dueAt: (r.slaDueAt ?? r.createdAt).toISOString(),
      createdAt: r.createdAt.toISOString(),
      formEntries: Object.entries(payloadObj)
        .filter(([k, v]) => !k.startsWith("_") && String(v ?? "").trim())
        .map(([key, value]) => ({ key, value: String(value) })),
      attachments: Array.isArray(payloadObj._attachments)
        ? (payloadObj._attachments as Array<{ name: string; path: string }>)
        : [],
      issuedDocumentCode: r.issuedDocument?.documentCode ?? null,
      auditLogs: r.auditLogs.map((l) => ({
        id: l.id,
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
            Hàng đợi Hành chính một cửa & Cấp phát PDF/QR
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ưu tiên theo bộ đếm ngược SLA — thẩm định, yêu cầu bổ sung, phê duyệt và phát hành văn bản PDF tiếng Việt gắn mã QR.
          </p>
        </div>
        <RealtimeRequestsListener organizationId={orgId} />
      </div>

      <ReviewerQueuePortal requests={items} reviewerRole={session.profile.role} />
    </div>
  );
}