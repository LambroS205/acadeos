"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import { computeAcademicSummary } from "@/lib/academics";
import {
  ALERT_SEVERITY_LABELS,
  ALERT_STATUS_LABELS,
  appendAdvisorNote,
  buildAlertIdempotencyKey,
  canTransitionAlertStatus,
  evaluateStudentTermRisk,
  filterNewAlertsToCreate,
  formatAlertReasons,
  ScanEarlyWarningsSchema,
  shouldSendAlertEmail,
  UpdateAlertStatusSchema,
} from "@/lib/alerts";
import { sendEarlyWarningEmail } from "@/lib/email";

export interface AlertActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
  details?: string[];
}

function handleAlertErr(err: unknown, fallback: string): AlertActionResult {
  if (err instanceof AuthorizationError) {
    return { ok: false, error: err.message };
  }
  console.error("alerts action error:", err);
  return { ok: false, error: fallback };
}

function resolveAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://acadeos.vercel.app")
  );
}

/**
 * Scan all students in the caller's organization for early warning risks in the selected/current term.
 * Strictly tenant-isolated and idempotent on (studentId, termId, severity).
 */
export async function scanEarlyWarningsAction(
  _prev: AlertActionResult,
  formData: FormData
): Promise<AlertActionResult> {
  try {
    const session = await requireActionRole(["ADVISOR", "STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;
    const settings = session.organization.settings;

    const parsed = ScanEarlyWarningsSchema.safeParse({
      termId: String(formData.get("termId") ?? ""),
    });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Tham số quét cảnh báo không hợp lệ.",
      };
    }

    const requestedTermId = parsed.data.termId || "";
    const targetTerm = requestedTermId
      ? await prisma.academicTerm.findFirst({
          where: { id: requestedTermId, organizationId: orgId },
          select: { id: true, code: true, name: true, startDate: true },
        })
      : (await prisma.academicTerm.findFirst({
          where: { organizationId: orgId, isCurrent: true },
          select: { id: true, code: true, name: true, startDate: true },
        })) ??
        (await prisma.academicTerm.findFirst({
          where: { organizationId: orgId },
          orderBy: { startDate: "desc" },
          select: { id: true, code: true, name: true, startDate: true },
        }));

    if (!targetTerm) {
      return {
        ok: false,
        error: "Tổ chức chưa có học kỳ nào để quét cảnh báo sớm học vụ.",
      };
    }

    const previousTerm = await prisma.academicTerm.findFirst({
      where: {
        organizationId: orgId,
        startDate: { lt: targetTerm.startDate },
      },
      orderBy: { startDate: "desc" },
      select: { id: true },
    });

    const [students, enrollments, existingAlerts] = await Promise.all([
      prisma.profile.findMany({
        where: { organizationId: orgId, role: "STUDENT" },
        select: {
          id: true,
          userCode: true,
          fullName: true,
          email: true,
          academicClass: {
            select: {
              code: true,
              advisor: { select: { email: true, fullName: true } },
            },
          },
        },
      }),
      prisma.enrollment.findMany({
        where: { organizationId: orgId },
        select: {
          studentId: true,
          termId: true,
          score10: true,
          absencePct: true,
          isPassed: true,
          course: { select: { credits: true } },
        },
      }),
      prisma.earlyWarningAlert.findMany({
        where: { organizationId: orgId, termId: targetTerm.id },
        select: {
          studentId: true,
          termId: true,
          severity: true,
          emailSent: true,
        },
      }),
    ]);

    // Group enrollments by studentId
    const byStudent = new Map<
      string,
      Array<{
        termId: string;
        credits: number;
        score10: number | null;
        absencePct: number;
        isPassed: boolean;
      }>
    >();

    for (const row of enrollments) {
      const list = byStudent.get(row.studentId) ?? [];
      list.push({
        termId: row.termId,
        credits: row.course.credits,
        score10: row.score10 === null ? null : Number(row.score10),
        absencePct: Number(row.absencePct),
        isPassed: row.isPassed,
      });
      byStudent.set(row.studentId, list);
    }

    const candidates: Array<{
      studentId: string;
      studentCode: string;
      studentName: string;
      studentEmail: string;
      advisorEmail: string | null;
      termId: string;
      severity: "LOW" | "MEDIUM" | "CRITICAL";
      reasons: string[];
    }> = [];

    for (const student of students) {
      const list = byStudent.get(student.id) ?? [];
      const cumulative = computeAcademicSummary(list);
      const currentRows = list.filter((e) => e.termId === targetTerm.id);
      const current = computeAcademicSummary(currentRows);
      const prevRows = previousTerm
        ? list.filter((e) => e.termId === previousTerm.id)
        : [];
      const prev = previousTerm ? computeAcademicSummary(prevRows) : null;

      const evalResult = evaluateStudentTermRisk(
        {
          cumulativeGpa4: cumulative.gpa4,
          cumulativeGradedCount: cumulative.gradedCount,
          currentGpa4: current.gpa4,
          currentGradedCount: current.gradedCount,
          previousGpa4: prev && prev.gradedCount > 0 ? prev.gpa4 : null,
          failedCredits: cumulative.failedCredits,
          maxAbsencePct: currentRows.length > 0 ? current.maxAbsencePct : cumulative.maxAbsencePct,
        },
        settings
      );

      if (evalResult.severity && evalResult.reasons.length > 0) {
        candidates.push({
          studentId: student.id,
          studentCode: student.userCode,
          studentName: student.fullName,
          studentEmail: student.email,
          advisorEmail: student.academicClass?.advisor?.email ?? null,
          termId: targetTerm.id,
          severity: evalResult.severity,
          reasons: evalResult.reasons,
        });
      }
    }

    const existingKeys = new Set(
      existingAlerts.map((a) =>
        buildAlertIdempotencyKey(a.studentId, a.termId, a.severity)
      )
    );
    const { toCreate, skippedCount } = filterNewAlertsToCreate(
      candidates,
      existingKeys
    );

    let createdCount = 0;
    let emailedCount = 0;
    let skippedEmailCount = 0;
    const baseUrl = resolveAppBaseUrl();
    const details: string[] = [];

    for (const item of toCreate) {
      const created = await prisma.earlyWarningAlert.create({
        data: {
          organizationId: orgId,
          studentId: item.studentId,
          termId: item.termId,
          severity: item.severity,
          status: "OPEN",
          reason: formatAlertReasons(item.reasons),
          emailSent: false,
        },
        select: { id: true, emailSent: true },
      });
      createdCount++;

      if (shouldSendAlertEmail(item.severity, created.emailSent)) {
        const emailRes = await sendEarlyWarningEmail({
          to: item.studentEmail,
          cc: item.advisorEmail ? [item.advisorEmail] : [],
          studentName: item.studentName,
          studentCode: item.studentCode,
          orgName: session.organization.name,
          termName: targetTerm.name,
          severity: item.severity as "MEDIUM" | "CRITICAL",
          reasons: item.reasons,
          portalUrl: `${baseUrl}/student/alerts`,
        });

        if (emailRes.sent) {
          await prisma.earlyWarningAlert.update({
            where: { id: created.id },
            data: { emailSent: true },
          });
          emailedCount++;
        } else {
          skippedEmailCount++;
        }
      }

      details.push(
        `${item.studentCode} (${item.studentName}): ${ALERT_SEVERITY_LABELS[item.severity]}`
      );
    }

    revalidatePath("/advisor/alerts");
    revalidatePath("/student/alerts");
    revalidatePath("/advisor");
    revalidatePath("/student");
    revalidatePath("/admin");

    const emailNote =
      emailedCount > 0
        ? ` Đã gửi ${emailedCount} email cảnh báo.`
        : skippedEmailCount > 0
          ? " (Chưa gửi email tự động do chưa cấu hình RESEND_API_KEY hoặc đang ở chế độ sandbox.)"
          : "";

    return {
      ok: true,
      message: `Đã quét ${students.length} sinh viên trong ${targetTerm.name}: tạo mới ${createdCount} cảnh báo, bỏ qua ${skippedCount} cảnh báo trùng lặp.${emailNote}`,
      details: details.slice(0, 10),
    };
  } catch (err) {
    return handleAlertErr(err, "Không thể thực hiện quét cảnh báo sớm học vụ.");
  }
}

/**
 * Transition an early warning alert OPEN -> ACKNOWLEDGED | RESOLVED, or ACKNOWLEDGED -> RESOLVED.
 * Appends structured advisor counseling note inside `reason`.
 */
export async function updateAlertStatusAction(
  _prev: AlertActionResult,
  formData: FormData
): Promise<AlertActionResult> {
  try {
    const session = await requireActionRole(["ADVISOR", "STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = UpdateAlertStatusSchema.safeParse({
      alertId: String(formData.get("alertId") ?? ""),
      nextStatus: String(formData.get("nextStatus") ?? ""),
      note: String(formData.get("note") ?? ""),
    });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật cảnh báo không hợp lệ.",
      };
    }

    const { alertId, nextStatus, note } = parsed.data;
    const alert = await prisma.earlyWarningAlert.findFirst({
      where: { id: alertId, organizationId: orgId },
      select: {
        id: true,
        status: true,
        reason: true,
        resolvedAt: true,
        student: { select: { fullName: true, userCode: true } },
      },
    });

    if (!alert) {
      return {
        ok: false,
        error: "Không tìm thấy cảnh báo học vụ trong phạm vi tổ chức của bạn.",
      };
    }

    const check = canTransitionAlertStatus({
      from: alert.status,
      to: nextStatus,
      role: session.profile.role,
      note,
    });
    if (!check.ok) {
      return { ok: false, error: check.reason };
    }

    const updatedReason =
      note && note.trim().length > 0
        ? appendAdvisorNote(
            alert.reason,
            note,
            session.profile.fullName,
            nextStatus
          )
        : alert.reason;

    await prisma.earlyWarningAlert.update({
      where: { id: alert.id },
      data: {
        status: nextStatus,
        reason: updatedReason,
        resolvedAt: nextStatus === "RESOLVED" ? new Date() : alert.resolvedAt,
      },
    });

    revalidatePath("/advisor/alerts");
    revalidatePath("/student/alerts");
    revalidatePath("/advisor");
    revalidatePath("/student");
    revalidatePath("/admin");

    return {
      ok: true,
      message: `Đã cập nhật cảnh báo của ${alert.student.fullName} (${alert.student.userCode}) sang trạng thái "${ALERT_STATUS_LABELS[nextStatus]}".`,
    };
  } catch (err) {
    return handleAlertErr(err, "Không thể cập nhật trạng thái cảnh báo học vụ.");
  }
}