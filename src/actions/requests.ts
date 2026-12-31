"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type RequestStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import {
  canTransitionStatus,
  generateRequestCode,
  isTerminalStatus,
  parseProcedureFormSchema,
  ReviewActionSchema,
} from "@/lib/one-stop";
import { sendOneStopNotificationEmail } from "@/lib/email";

export interface RequestActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
  requestId?: string;
}

interface AttachmentMeta {
  name: string;
  path: string;
  mimeType: string;
  size: number;
}

function handleRequestError(err: unknown, fallback: string): RequestActionResult {
  if (err instanceof AuthorizationError) {
    return { ok: false, error: err.message };
  }
  console.error("requests action error:", err);
  return { ok: false, error: fallback };
}

function parseAttachmentsField(raw: string): AttachmentMeta[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.name === "string" &&
          typeof item.path === "string"
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

export async function createServiceRequestAction(
  _prev: RequestActionResult,
  formData: FormData
): Promise<RequestActionResult> {
  try {
    const session = await requireActionRole(["STUDENT"]);
    const orgId = session.organization.id;
    const studentId = session.profile.id;

    const templateId = String(formData.get("templateId") ?? "");
    const intent = String(formData.get("intent") ?? "SUBMITTED");
    const targetStatus: RequestStatus = intent === "DRAFT" ? "DRAFT" : "SUBMITTED";
    const feeConfirmed = formData.get("feeConfirmed") === "true";

    if (!/^[0-9a-f-]{36}$/i.test(templateId)) {
      return { ok: false, error: "Vui lòng chọn loại thủ tục hợp lệ." };
    }

    const template = await prisma.procedureTemplate.findFirst({
      where: { id: templateId, organizationId: orgId, isActive: true },
    });

    if (!template) {
      return { ok: false, error: "Thủ tục không tồn tại hoặc đã tạm ngưng." };
    }

    const fields = parseProcedureFormSchema(template.formSchema);
    const payload: Record<string, unknown> = {};
    for (const field of fields) {
      const val = String(formData.get(`field_${field.name}`) ?? "").trim();
      if (targetStatus === "SUBMITTED" && field.required && !val) {
        return {
          ok: false,
          error: `Vui lòng điền thông tin bắt buộc: "${field.label}".`,
        };
      }
      payload[field.name] = val;
    }

    const feeNum = Number(template.feeAmount);
    if (targetStatus === "SUBMITTED" && feeNum > 0 && !feeConfirmed) {
      return {
        ok: false,
        error: "Vui lòng xác nhận đã hoàn tất thanh toán lệ phí VietQR trước khi nộp hồ sơ.",
      };
    }

    if (feeNum > 0) {
      payload._paymentStatus = feeConfirmed ? "SIMULATED_PAID" : "UNPAID";
      payload._feeAmount = String(feeNum);
    }

    const attachments = parseAttachmentsField(String(formData.get("attachmentsJson") ?? ""));
    const expectedPrefix = `${orgId}/${studentId}/`;
    for (const att of attachments) {
      if (!att.path.startsWith(expectedPrefix)) {
        return { ok: false, error: "Đường dẫn tệp minh chứng không hợp lệ." };
      }
    }
    if (attachments.length > 0) {
      payload._attachments = attachments;
    }

    const requestCode = generateRequestCode(session.organization.branding.shortName);
    const now = new Date();
    const slaDueAt = new Date(now.getTime() + template.slaHours * 60 * 60 * 1000);

    const created = await prisma.$transaction(async (tx) => {
      const req = await tx.serviceRequest.create({
        data: {
          organizationId: orgId,
          templateId: template.id,
          studentId,
          requestCode,
          status: targetStatus,
          payload: payload as Prisma.InputJsonValue,
          attachmentUrl: attachments[0]?.path ?? null,
          submittedAt: targetStatus === "SUBMITTED" ? now : null,
          slaDueAt,
        },
      });

      await tx.requestAuditLog.create({
        data: {
          organizationId: orgId,
          requestId: req.id,
          actorId: studentId,
          fromStatus: null,
          toStatus: targetStatus,
          note:
            targetStatus === "DRAFT"
              ? "Sinh viên lưu bản nháp hồ sơ."
              : "Sinh viên nộp hồ sơ trực tuyến.",
        },
      });

      return req;
    });

    revalidatePath("/student");
    revalidatePath("/student/requests");
    revalidatePath("/staff");
    revalidatePath("/staff/requests");
    revalidatePath("/advisor");
    revalidatePath("/advisor/requests");

    return {
      ok: true,
      requestId: created.id,
      message:
        targetStatus === "DRAFT"
          ? `Đã lưu bản nháp hồ sơ ${created.requestCode}.`
          : `Đã nộp hồ sơ ${created.requestCode} thành công!`,
    };
  } catch (err) {
    return handleRequestError(err, "Không thể tạo hồ sơ hành chính một cửa.");
  }
}

export async function submitDraftRequestAction(
  requestId: string
): Promise<RequestActionResult> {
  try {
    const session = await requireActionRole(["STUDENT"]);
    const orgId = session.organization.id;
    const studentId = session.profile.id;

    const existing = await prisma.serviceRequest.findFirst({
      where: { id: requestId, organizationId: orgId, studentId },
      include: { template: { select: { slaHours: true } } },
    });

    if (!existing) {
      return { ok: false, error: "Không tìm thấy hồ sơ thuộc quyền sở hữu của bạn." };
    }

    const check = canTransitionStatus({
      from: existing.status,
      to: "SUBMITTED",
      role: session.profile.role,
    });
    if (!check.ok) {
      return { ok: false, error: check.reason };
    }

    const now = new Date();
    const slaDueAt = new Date(now.getTime() + existing.template.slaHours * 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.serviceRequest.update({
        where: { id: existing.id },
        data: { status: "SUBMITTED", submittedAt: now, slaDueAt },
      }),
      prisma.requestAuditLog.create({
        data: {
          organizationId: orgId,
          requestId: existing.id,
          actorId: studentId,
          fromStatus: existing.status,
          toStatus: "SUBMITTED",
          note: "Sinh viên nộp chính thức từ bản nháp.",
        },
      }),
    ]);

    revalidatePath("/student/requests");
    revalidatePath("/staff/requests");
    revalidatePath("/advisor/requests");
    return { ok: true, message: `Đã nộp chính thức hồ sơ ${existing.requestCode}.` };
  } catch (err) {
    return handleRequestError(err, "Không thể nộp hồ sơ từ bản nháp.");
  }
}

export async function resubmitRevisionAction(
  _prev: RequestActionResult,
  formData: FormData
): Promise<RequestActionResult> {
  try {
    const session = await requireActionRole(["STUDENT"]);
    const orgId = session.organization.id;
    const studentId = session.profile.id;

    const requestId = String(formData.get("requestId") ?? "");
    const revisionNote = String(formData.get("revisionNote") ?? "").trim();
    const newAttachments = parseAttachmentsField(
      String(formData.get("attachmentsJson") ?? "")
    );

    const existing = await prisma.serviceRequest.findFirst({
      where: { id: requestId, organizationId: orgId, studentId },
    });

    if (!existing) {
      return { ok: false, error: "Không tìm thấy hồ sơ thuộc quyền sở hữu của bạn." };
    }

    if (isTerminalStatus(existing.status)) {
      return { ok: false, error: "Hồ sơ đã hoàn tất, không thể chỉnh sửa." };
    }

    const check = canTransitionStatus({
      from: existing.status,
      to: "SUBMITTED",
      role: session.profile.role,
    });
    if (!check.ok) {
      return { ok: false, error: check.reason };
    }

    const expectedPrefix = `${orgId}/${studentId}/`;
    for (const att of newAttachments) {
      if (!att.path.startsWith(expectedPrefix)) {
        return { ok: false, error: "Đường dẫn tệp minh chứng bổ sung không hợp lệ." };
      }
    }

    const prevPayload =
      existing.payload && typeof existing.payload === "object"
        ? (existing.payload as Record<string, unknown>)
        : {};
    const prevAttachments = Array.isArray(prevPayload._attachments)
      ? (prevPayload._attachments as AttachmentMeta[])
      : [];
    const mergedAttachments = [...prevAttachments, ...newAttachments].slice(0, 8);

    await prisma.$transaction([
      prisma.serviceRequest.update({
        where: { id: existing.id },
        data: {
          status: "SUBMITTED",
          attachmentUrl: mergedAttachments[0]?.path ?? existing.attachmentUrl,
          payload: {
            ...prevPayload,
            _attachments: mergedAttachments,
            ...(revisionNote ? { latestRevisionNote: revisionNote } : {}),
          } as unknown as Prisma.InputJsonValue,
        },
      }),
      prisma.requestAuditLog.create({
        data: {
          organizationId: orgId,
          requestId: existing.id,
          actorId: studentId,
          fromStatus: existing.status,
          toStatus: "SUBMITTED",
          note: revisionNote
            ? `Sinh viên đã bổ sung hồ sơ: ${revisionNote}`
            : "Sinh viên đã bổ sung minh chứng và gửi lại hồ sơ.",
        },
      }),
    ]);

    revalidatePath("/student/requests");
    revalidatePath("/staff/requests");
    revalidatePath("/advisor/requests");
    return {
      ok: true,
      message: `Đã gửi bổ sung cho hồ sơ ${existing.requestCode}.`,
    };
  } catch (err) {
    return handleRequestError(err, "Không thể gửi bổ sung hồ sơ.");
  }
}

export async function reviewServiceRequestAction(
  _prev: RequestActionResult,
  formData: FormData
): Promise<RequestActionResult> {
  try {
    const session = await requireActionRole(["ADVISOR", "STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;
    const actorId = session.profile.id;
    const role = session.profile.role;

    const advisorApproveFlag = formData.get("advisorRecommend") === "true";
    const parsed = ReviewActionSchema.safeParse({
      requestId: String(formData.get("requestId") ?? ""),
      nextStatus: String(formData.get("nextStatus") ?? ""),
      note: String(formData.get("note") ?? ""),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu xử lý hồ sơ không hợp lệ.",
      };
    }

    const { requestId, nextStatus, note } = parsed.data;
    const existing = await prisma.serviceRequest.findFirst({
      where: { id: requestId, organizationId: orgId },
      include: {
        template: { select: { name: true, requiresAdvisor: true } },
        student: { select: { email: true, fullName: true } },
      },
    });

    if (!existing) {
      return { ok: false, error: "Không tìm thấy hồ sơ trong phạm vi tổ chức." };
    }

    if (role === "ADVISOR" && !existing.template.requiresAdvisor) {
      return {
        ok: false,
        error: "Thủ tục này không thuộc diện sơ duyệt của Cố vấn học tập.",
      };
    }

    if (role === "ADVISOR" && advisorApproveFlag && existing.status === "IN_REVIEW") {
      await prisma.requestAuditLog.create({
        data: {
          organizationId: orgId,
          requestId: existing.id,
          actorId,
          fromStatus: "IN_REVIEW",
          toStatus: "IN_REVIEW",
          note: note
            ? `[CVHT Sơ duyệt ĐẠT] ${note}`
            : "[CVHT Sơ duyệt ĐẠT] Cố vấn học tập xác nhận đủ điều kiện, chuyển Chuyên viên phê duyệt.",
        },
      });
      revalidatePath("/advisor/requests");
      revalidatePath("/staff/requests");
      revalidatePath("/student/requests");
      return {
        ok: true,
        message: `Đã ghi nhận sơ duyệt đạt cho hồ sơ ${existing.requestCode}.`,
      };
    }

    const check = canTransitionStatus({
      from: existing.status,
      to: nextStatus,
      role,
      note,
    });
    if (!check.ok) {
      return { ok: false, error: check.reason };
    }

    await prisma.$transaction([
      prisma.serviceRequest.update({
        where: { id: existing.id },
        data: { status: nextStatus },
      }),
      prisma.requestAuditLog.create({
        data: {
          organizationId: orgId,
          requestId: existing.id,
          actorId,
          fromStatus: existing.status,
          toStatus: nextStatus,
          note:
            note ||
            (nextStatus === "IN_REVIEW"
              ? "Cán bộ tiếp nhận thẩm định hồ sơ."
              : nextStatus === "APPROVED"
              ? "Phê duyệt hồ sơ, sẵn sàng cấp phát văn bản PDF."
              : ""),
        },
      }),
    ]);

    if (nextStatus === "NEED_REVISION" || nextStatus === "REJECTED") {
      await sendOneStopNotificationEmail({
        to: existing.student.email,
        studentName: existing.student.fullName,
        orgName: session.organization.name,
        requestCode: existing.requestCode,
        procedureName: existing.template.name,
        status: nextStatus,
        note: note || undefined,
      });
    }

    revalidatePath("/student/requests");
    revalidatePath("/advisor/requests");
    revalidatePath("/staff/requests");
    revalidatePath("/staff");
    revalidatePath("/advisor");

    return {
      ok: true,
      message: `Đã cập nhật hồ sơ ${existing.requestCode} sang trạng thái ${nextStatus}.`,
    };
  } catch (err) {
    return handleRequestError(err, "Không thể cập nhật trạng thái hồ sơ.");
  }
}