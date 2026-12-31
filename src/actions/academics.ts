"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import {
  CareerOpportunityInputSchema,
  parseGradesCsv,
  SubmitAchievementSchema,
  UpsertEnrollmentSchema,
  VerifyAchievementSchema,
} from "@/lib/academics";
import { recomputeAndSaveCompetencySnapshot } from "@/actions/competency";

export interface AcademicActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
  details?: string[];
}

function handleAcademicErr(err: unknown, fallback: string): AcademicActionResult {
  if (err instanceof AuthorizationError) {
    return { ok: false, error: err.message };
  }
  console.error("academics action error:", err);
  return { ok: false, error: fallback };
}

// ============================================================
// 1. ENROLLMENTS / GRADES (STAFF / ORG_ADMIN)
// ============================================================

export async function upsertEnrollmentAction(
  _prev: AcademicActionResult,
  formData: FormData
): Promise<AcademicActionResult> {
  try {
    const session = await requireActionRole(["STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = UpsertEnrollmentSchema.safeParse({
      termId: String(formData.get("termId") ?? ""),
      courseId: String(formData.get("courseId") ?? ""),
      studentId: String(formData.get("studentId") ?? ""),
      score10: formData.get("score10"),
      absencePct: formData.get("absencePct") ?? 0,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu điểm học phần không hợp lệ.",
      };
    }

    const d = parsed.data;
    const [term, course, student] = await Promise.all([
      prisma.academicTerm.findFirst({ where: { id: d.termId, organizationId: orgId }, select: { id: true } }),
      prisma.course.findFirst({ where: { id: d.courseId, organizationId: orgId }, select: { id: true, code: true } }),
      prisma.profile.findFirst({ where: { id: d.studentId, organizationId: orgId, role: "STUDENT" }, select: { id: true, fullName: true } }),
    ]);

    if (!term || !course || !student) {
      return {
        ok: false,
        error: "Học kỳ, học phần hoặc sinh viên không thuộc phạm vi tổ chức của bạn.",
      };
    }

    const maxAbs = session.organization.settings.earlyWarning.criticalAbsencePct;
    const isPassed = d.score10 >= 4.0 && d.absencePct <= maxAbs;

    await prisma.enrollment.upsert({
      where: {
        termId_courseId_studentId: {
          termId: term.id,
          courseId: course.id,
          studentId: student.id,
        },
      },
      update: {
        score10: d.score10,
        absencePct: d.absencePct,
        isPassed,
      },
      create: {
        organizationId: orgId,
        termId: term.id,
        courseId: course.id,
        studentId: student.id,
        score10: d.score10,
        absencePct: d.absencePct,
        isPassed,
      },
    });

    // Auto-sync 5-axis CompetencySnapshot!
    await recomputeAndSaveCompetencySnapshot(
      orgId,
      student.id,
      session.organization.settings
    );

    revalidatePath("/staff/academics");
    revalidatePath("/student/academics");
    revalidatePath("/student/competency");
    revalidatePath("/student/opportunities");
    revalidatePath(`/advisor/students/${student.id}`);

    return {
      ok: true,
      message: `Đã lưu điểm ${d.score10}/10 môn ${course.code} cho ${student.fullName} và cập nhật Biểu đồ năng lực số.`,
    };
  } catch (err) {
    return handleAcademicErr(err, "Không thể cập nhật bảng điểm học phần.");
  }
}

export async function importGradesCsvAction(
  _prev: AcademicActionResult,
  formData: FormData
): Promise<AcademicActionResult> {
  try {
    const session = await requireActionRole(["STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;

    const termId = String(formData.get("termId") ?? "");
    const csvFile = formData.get("csvFile");
    const rawCsvText = String(formData.get("csvText") ?? "");

    const term = await prisma.academicTerm.findFirst({
      where: { id: termId, organizationId: orgId },
      select: { id: true, name: true },
    });
    if (!term) {
      return { ok: false, error: "Vui lòng chọn học kỳ hợp lệ của tổ chức." };
    }

    let text = rawCsvText;
    if (csvFile instanceof File && csvFile.size > 0) {
      if (csvFile.size > 2 * 1024 * 1024) {
        return { ok: false, error: "Tệp CSV điểm vượt quá 2MB." };
      }
      text = await csvFile.text();
    }

    const parsed = parseGradesCsv(text, 300);
    if (parsed.rows.length === 0) {
      return {
        ok: false,
        error: parsed.errors[0]?.message ?? "Không có dòng điểm hợp lệ.",
        details: parsed.errors.map((e) => `Dòng ${e.line}: ${e.message}`),
      };
    }

    const [students, courses] = await Promise.all([
      prisma.profile.findMany({
        where: { organizationId: orgId, role: "STUDENT" },
        select: { id: true, userCode: true },
      }),
      prisma.course.findMany({
        where: { organizationId: orgId },
        select: { id: true, code: true },
      }),
    ]);

    const studentByCode = new Map(students.map((s) => [s.userCode.toUpperCase(), s.id]));
    const courseByCode = new Map(courses.map((c) => [c.code.toUpperCase(), c.id]));
    const maxAbs = session.organization.settings.earlyWarning.criticalAbsencePct;

    let saved = 0;
    const touchedStudents = new Set<string>();
    const rowErrors: string[] = parsed.errors.map((e) => `Dòng ${e.line}: ${e.message}`);

    for (const item of parsed.rows) {
      const studentId = studentByCode.get(item.data.studentCode.toUpperCase());
      const courseId = courseByCode.get(item.data.courseCode.toUpperCase());
      if (!studentId) {
        rowErrors.push(`Dòng ${item.line}: Không tìm thấy sinh viên "${item.data.studentCode}".`);
        continue;
      }
      if (!courseId) {
        rowErrors.push(`Dòng ${item.line}: Không tìm thấy học phần "${item.data.courseCode}".`);
        continue;
      }

      const isPassed = item.data.score10 >= 4.0 && item.data.absencePct <= maxAbs;
      await prisma.enrollment.upsert({
        where: { termId_courseId_studentId: { termId: term.id, courseId, studentId } },
        update: {
          score10: item.data.score10,
          absencePct: item.data.absencePct,
          isPassed,
        },
        create: {
          organizationId: orgId,
          termId: term.id,
          courseId,
          studentId,
          score10: item.data.score10,
          absencePct: item.data.absencePct,
          isPassed,
        },
      });
      saved++;
      touchedStudents.add(studentId);
    }

    for (const sid of touchedStudents) {
      await recomputeAndSaveCompetencySnapshot(
        orgId,
        sid,
        session.organization.settings
      );
    }

    revalidatePath("/staff/academics");
    revalidatePath("/student/academics");
    revalidatePath("/student/competency");

    return {
      ok: saved > 0,
      message: `Đã nhập ${saved}/${parsed.rows.length} bản ghi điểm cho ${term.name} và cập nhật năng lực số cho ${touchedStudents.size} sinh viên.`,
      error: saved === 0 ? "Không nhập được dòng điểm nào." : undefined,
      details: rowErrors.slice(0, 15),
    };
  } catch (err) {
    return handleAcademicErr(err, "Không thể nhập bảng điểm từ CSV.");
  }
}

// ============================================================
// 2. RESEARCH ACHIEVEMENTS (STUDENT SUBMIT, ADVISOR/STAFF VERIFY)
// ============================================================

export async function submitAchievementAction(
  _prev: AcademicActionResult,
  formData: FormData
): Promise<AcademicActionResult> {
  try {
    const session = await requireActionRole(["STUDENT"]);
    const orgId = session.organization.id;
    const studentId = session.profile.id;

    const parsed = SubmitAchievementSchema.safeParse({
      type: String(formData.get("type") ?? ""),
      title: String(formData.get("title") ?? ""),
      level: String(formData.get("level") ?? ""),
      achievedAt: String(formData.get("achievedAt") ?? ""),
      evidenceUrl: String(formData.get("evidenceUrl") ?? ""),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu thành tích không hợp lệ.",
      };
    }

    const d = parsed.data;
    if (d.evidenceUrl && !d.evidenceUrl.startsWith(`${orgId}/${studentId}/`)) {
      return { ok: false, error: "Đường dẫn minh chứng không hợp lệ." };
    }

    const defaultPoints = session.organization.settings.researchPoints[d.type] ?? 15;

    await prisma.researchAchievement.create({
      data: {
        organizationId: orgId,
        studentId,
        type: d.type,
        title: d.title,
        level: d.level || null,
        evidenceUrl: d.evidenceUrl || null,
        bonusPoints: defaultPoints,
        isVerified: false,
        achievedAt: d.achievedAt ? new Date(d.achievedAt) : null,
      },
    });

    revalidatePath("/student/achievements");
    revalidatePath("/advisor/achievements");
    revalidatePath("/staff/achievements");
    return {
      ok: true,
      message: `Đã đăng ký thành tích "${d.title}". Đang chờ Cố vấn / Chuyên viên xác minh.`,
    };
  } catch (err) {
    return handleAcademicErr(err, "Không thể đăng ký thành tích NCKH / chứng chỉ.");
  }
}

export async function verifyAchievementAction(
  _prev: AcademicActionResult,
  formData: FormData
): Promise<AcademicActionResult> {
  try {
    const session = await requireActionRole(["ADVISOR", "STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = VerifyAchievementSchema.safeParse({
      achievementId: String(formData.get("achievementId") ?? ""),
      isVerified: formData.get("isVerified") === "true",
      bonusPoints: formData.get("bonusPoints"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu xác minh không hợp lệ.",
      };
    }

    const d = parsed.data;
    const existing = await prisma.researchAchievement.findFirst({
      where: { id: d.achievementId, organizationId: orgId },
      select: { id: true, studentId: true, title: true },
    });

    if (!existing) {
      return { ok: false, error: "Không tìm thấy thành tích trong tổ chức của bạn." };
    }

    await prisma.researchAchievement.update({
      where: { id: existing.id },
      data: {
        isVerified: d.isVerified,
        bonusPoints: d.bonusPoints,
      },
    });

    // Recompute student's 5-axis CompetencySnapshot immediately!
    await recomputeAndSaveCompetencySnapshot(
      orgId,
      existing.studentId,
      session.organization.settings
    );

    revalidatePath("/advisor/achievements");
    revalidatePath("/staff/achievements");
    revalidatePath("/student/achievements");
    revalidatePath("/student/competency");
    revalidatePath("/student/opportunities");
    revalidatePath(`/advisor/students/${existing.studentId}`);

    return {
      ok: true,
      message: d.isVerified
        ? `Đã xác minh "${existing.title}" (+${d.bonusPoints} điểm) và cập nhật Biểu đồ năng lực số.`
        : `Đã hủy trạng thái xác minh cho "${existing.title}".`,
    };
  } catch (err) {
    return handleAcademicErr(err, "Không thể xác minh thành tích.");
  }
}

// ============================================================
// 3. CAREER OPPORTUNITIES (STAFF / ORG_ADMIN)
// ============================================================

export async function upsertCareerOpportunityAction(
  _prev: AcademicActionResult,
  formData: FormData
): Promise<AcademicActionResult> {
  try {
    const session = await requireActionRole(["STAFF", "ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = CareerOpportunityInputSchema.safeParse({
      id: String(formData.get("id") ?? ""),
      title: String(formData.get("title") ?? ""),
      companyName: String(formData.get("companyName") ?? ""),
      type: String(formData.get("type") ?? "INTERNSHIP"),
      targetPillar: String(formData.get("targetPillar") ?? "MAJOR"),
      minScore: formData.get("minScore") ?? 60,
      location: String(formData.get("location") ?? ""),
      applyUrl: String(formData.get("applyUrl") ?? ""),
      description: String(formData.get("description") ?? ""),
      deadline: String(formData.get("deadline") ?? ""),
      isActive:
        formData.get("isActive") === "on" ||
        formData.get("isActive") === "true",
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu cơ hội nghề nghiệp không hợp lệ.",
      };
    }

    const d = parsed.data;
    if (d.id) {
      const updated = await prisma.careerOpportunity.updateMany({
        where: { id: d.id, organizationId: orgId },
        data: {
          title: d.title,
          companyName: d.companyName,
          type: d.type,
          targetPillar: d.targetPillar,
          minScore: d.minScore,
          location: d.location || null,
          applyUrl: d.applyUrl || null,
          description: d.description || null,
          deadline: d.deadline ? new Date(d.deadline) : null,
          isActive: d.isActive,
        },
      });
      if (updated.count === 0) {
        return { ok: false, error: "Không tìm thấy tin tuyển dụng trong tổ chức của bạn." };
      }
    } else {
      await prisma.careerOpportunity.create({
        data: {
          organizationId: orgId,
          title: d.title,
          companyName: d.companyName,
          type: d.type,
          targetPillar: d.targetPillar,
          minScore: d.minScore,
          location: d.location || null,
          applyUrl: d.applyUrl || null,
          description: d.description || null,
          deadline: d.deadline ? new Date(d.deadline) : null,
          isActive: d.isActive,
        },
      });
    }

    revalidatePath("/staff/opportunities");
    revalidatePath("/student/opportunities");
    revalidatePath("/student");
    revalidatePath("/staff");

    return {
      ok: true,
      message: d.id
        ? `Đã cập nhật tin "${d.title}".`
        : `Đã đăng cơ hội nghề nghiệp "${d.title}".`,
    };
  } catch (err) {
    return handleAcademicErr(err, "Không thể lưu cơ hội nghề nghiệp.");
  }
}

export async function toggleOpportunityActiveAction(
  opportunityId: string,
  nextActive: boolean
): Promise<AcademicActionResult> {
  try {
    const session = await requireActionRole(["STAFF", "ORG_ADMIN"]);
    const updated = await prisma.careerOpportunity.updateMany({
      where: { id: opportunityId, organizationId: session.organization.id },
      data: { isActive: nextActive },
    });
    if (updated.count === 0) {
      return { ok: false, error: "Không tìm thấy tin tuyển dụng trong tổ chức của bạn." };
    }
    revalidatePath("/staff/opportunities");
    revalidatePath("/student/opportunities");
    return {
      ok: true,
      message: nextActive ? "Đã mở lại tin tuyển dụng." : "Đã đóng tin tuyển dụng.",
    };
  } catch (err) {
    return handleAcademicErr(err, "Không thể cập nhật trạng thái tin tuyển dụng.");
  }
}