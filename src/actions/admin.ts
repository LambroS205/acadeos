"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import {
  AcademicClassInputSchema,
  AcademicTermInputSchema,
  CourseInputSchema,
  CreateOrgUserSchema,
  DepartmentInputSchema,
  parseStudentsCsv,
  UpdateOrgSettingsSchema,
  UpdateOrgUserSchema,
} from "@/lib/admin-schemas";
import {
  OrganizationBrandingSchema,
  OrganizationSettingsSchema,
} from "@/lib/tenant";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AdminActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
  details?: string[];
}

function handleAdminError(err: unknown, fallback: string): AdminActionResult {
  if (err instanceof AuthorizationError) {
    return { ok: false, error: err.message };
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return { ok: false, error: "Mã hoặc email đã tồn tại trong tổ chức của bạn." };
    }
    if (err.code === "P2003") {
      return {
        ok: false,
        error: "Không thể xóa vì bản ghi đang được tham chiếu bởi dữ liệu khác.",
      };
    }
    if (err.code === "P2025") {
      return { ok: false, error: "Không tìm thấy bản ghi trong phạm vi tổ chức." };
    }
  }
  console.error("admin action error:", err);
  return { ok: false, error: fallback };
}

export async function updateOrganizationSettingsAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = UpdateOrgSettingsSchema.safeParse({
      name: String(formData.get("name") ?? ""),
      primaryColor: String(formData.get("primaryColor") ?? ""),
      secondaryColor: String(formData.get("secondaryColor") ?? ""),
      logoUrl: String(formData.get("logoUrl") ?? ""),
      governingBody: String(formData.get("governingBody") ?? ""),
      institutionName: String(formData.get("institutionName") ?? ""),
      shortName: String(formData.get("shortName") ?? ""),
      pdfFooterText: String(formData.get("pdfFooterText") ?? ""),
      address: String(formData.get("address") ?? ""),
      website: String(formData.get("website") ?? ""),
      defaultSlaHours: formData.get("defaultSlaHours"),
      maxUploadMb: formData.get("maxUploadMb"),
      weightFoundation: formData.get("weightFoundation"),
      weightMajor: formData.get("weightMajor"),
      weightPublicAdmin: formData.get("weightPublicAdmin"),
      weightDigitalSkill: formData.get("weightDigitalSkill"),
      weightResearch: formData.get("weightResearch"),
      lowGpaDrop: formData.get("lowGpaDrop"),
      mediumGpaDrop: formData.get("mediumGpaDrop"),
      criticalCumulativeGpa4: formData.get("criticalCumulativeGpa4"),
      lowAbsencePct: formData.get("lowAbsencePct"),
      mediumAbsencePct: formData.get("mediumAbsencePct"),
      criticalAbsencePct: formData.get("criticalAbsencePct"),
      mediumFailedCredits: formData.get("mediumFailedCredits"),
      criticalFailedCredits: formData.get("criticalFailedCredits"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Cấu hình không hợp lệ.",
      };
    }

    const d = parsed.data;
    const branding = OrganizationBrandingSchema.parse({
      primaryColor: d.primaryColor,
      secondaryColor: d.secondaryColor,
      logoUrl: d.logoUrl || undefined,
      governingBody: d.governingBody,
      institutionName: d.institutionName,
      shortName: d.shortName,
      pdfFooterText: d.pdfFooterText,
      address: d.address || undefined,
      website: d.website || undefined,
    });

    const settings = OrganizationSettingsSchema.parse({
      defaultSlaHours: d.defaultSlaHours,
      maxUploadMb: d.maxUploadMb,
      competencyWeights: {
        FOUNDATION: d.weightFoundation,
        MAJOR: d.weightMajor,
        PUBLIC_ADMIN: d.weightPublicAdmin,
        DIGITAL_SKILL: d.weightDigitalSkill,
        RESEARCH_INTEGRATION: d.weightResearch,
      },
      researchPoints: session.organization.settings.researchPoints,
      earlyWarning: {
        lowGpaDrop: d.lowGpaDrop,
        mediumGpaDrop: d.mediumGpaDrop,
        criticalCumulativeGpa4: d.criticalCumulativeGpa4,
        lowAbsencePct: d.lowAbsencePct,
        mediumAbsencePct: d.mediumAbsencePct,
        criticalAbsencePct: d.criticalAbsencePct,
        mediumFailedCredits: d.mediumFailedCredits,
        criticalFailedCredits: d.criticalFailedCredits,
      },
    });

    await prisma.organization.update({
      where: { id: orgId },
      data: { name: d.name, branding, settings },
    });

    revalidatePath("/", "layout");
    revalidatePath(`/org/${session.organization.slug}`);
    revalidatePath("/admin/settings");

    return {
      ok: true,
      message: "Đã lưu cấu hình thương hiệu White-Label và quy chế tổ chức.",
    };
  } catch (err) {
    return handleAdminError(err, "Không thể cập nhật cấu hình tổ chức.");
  }
}

export async function upsertDepartmentAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = DepartmentInputSchema.safeParse({
      id: String(formData.get("id") ?? ""),
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu khoa không hợp lệ." };
    }

    const d = parsed.data;
    if (d.id) {
      const result = await prisma.department.updateMany({
        where: { id: d.id, organizationId: orgId },
        data: { code: d.code, name: d.name },
      });
      if (result.count === 0) {
        return { ok: false, error: "Không tìm thấy khoa trong tổ chức của bạn." };
      }
    } else {
      await prisma.department.create({
        data: { organizationId: orgId, code: d.code, name: d.name },
      });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/departments");
    return {
      ok: true,
      message: d.id ? `Đã cập nhật khoa ${d.code}.` : `Đã thêm khoa ${d.code} — ${d.name}.`,
    };
  } catch (err) {
    return handleAdminError(err, "Không thể lưu thông tin khoa/đơn vị.");
  }
}

export async function deleteDepartmentAction(
  departmentId: string
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const res = await prisma.department.deleteMany({
      where: { id: departmentId, organizationId: orgId },
    });
    if (res.count === 0) {
      return { ok: false, error: "Không tìm thấy khoa trong tổ chức của bạn." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/departments");
    return { ok: true, message: "Đã xóa khoa/đơn vị." };
  } catch (err) {
    return handleAdminError(err, "Không thể xóa khoa (có thể đang có lớp hoặc học phần trực thuộc).");
  }
}

export async function upsertAcademicClassAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = AcademicClassInputSchema.safeParse({
      id: String(formData.get("id") ?? ""),
      code: String(formData.get("code") ?? ""),
      cohort: String(formData.get("cohort") ?? ""),
      departmentId: String(formData.get("departmentId") ?? ""),
      advisorId: String(formData.get("advisorId") ?? ""),
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu lớp không hợp lệ." };
    }

    const d = parsed.data;
    const dept = await prisma.department.findFirst({
      where: { id: d.departmentId, organizationId: orgId },
      select: { id: true },
    });
    if (!dept) {
      return { ok: false, error: "Khoa được chọn không thuộc tổ chức của bạn." };
    }

    let validAdvisorId: string | null = null;
    if (d.advisorId) {
      const advisor = await prisma.profile.findFirst({
        where: { id: d.advisorId, organizationId: orgId, role: "ADVISOR" },
        select: { id: true },
      });
      if (!advisor) {
        return {
          ok: false,
          error: "Cố vấn học tập được chọn không hợp lệ hoặc không thuộc tổ chức của bạn.",
        };
      }
      validAdvisorId = advisor.id;
    }

    if (d.id) {
      const updated = await prisma.academicClass.updateMany({
        where: { id: d.id, organizationId: orgId },
        data: {
          code: d.code,
          cohort: d.cohort,
          departmentId: dept.id,
          advisorId: validAdvisorId,
        },
      });
      if (updated.count === 0) {
        return { ok: false, error: "Không tìm thấy lớp trong tổ chức của bạn." };
      }
    } else {
      await prisma.academicClass.create({
        data: {
          organizationId: orgId,
          code: d.code,
          cohort: d.cohort,
          departmentId: dept.id,
          advisorId: validAdvisorId,
        },
      });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/classes");
    return {
      ok: true,
      message: d.id ? `Đã cập nhật lớp ${d.code}.` : `Đã tạo lớp ${d.code} (${d.cohort}).`,
    };
  } catch (err) {
    return handleAdminError(err, "Không thể lưu thông tin lớp hành chính.");
  }
}

export async function deleteAcademicClassAction(
  classId: string
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const res = await prisma.academicClass.deleteMany({
      where: { id: classId, organizationId: orgId },
    });
    if (res.count === 0) {
      return { ok: false, error: "Không tìm thấy lớp trong tổ chức của bạn." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/classes");
    return { ok: true, message: "Đã xóa lớp hành chính." };
  } catch (err) {
    return handleAdminError(err, "Không thể xóa lớp hành chính.");
  }
}

export async function upsertAcademicTermAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = AcademicTermInputSchema.safeParse({
      id: String(formData.get("id") ?? ""),
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
      startDate: String(formData.get("startDate") ?? ""),
      endDate: String(formData.get("endDate") ?? ""),
      isCurrent: formData.get("isCurrent") === "on" || formData.get("isCurrent") === "true",
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu học kỳ không hợp lệ." };
    }

    const d = parsed.data;
    await prisma.$transaction(async (tx) => {
      if (d.isCurrent) {
        await tx.academicTerm.updateMany({
          where: { organizationId: orgId, isCurrent: true },
          data: { isCurrent: false },
        });
      }

      if (d.id) {
        const updated = await tx.academicTerm.updateMany({
          where: { id: d.id, organizationId: orgId },
          data: {
            code: d.code,
            name: d.name,
            startDate: new Date(d.startDate),
            endDate: new Date(d.endDate),
            isCurrent: d.isCurrent,
          },
        });
        if (updated.count === 0) throw new Error("NOT_FOUND_IN_ORG");
      } else {
        await tx.academicTerm.create({
          data: {
            organizationId: orgId,
            code: d.code,
            name: d.name,
            startDate: new Date(d.startDate),
            endDate: new Date(d.endDate),
            isCurrent: d.isCurrent,
          },
        });
      }
    });

    revalidatePath("/admin");
    revalidatePath("/admin/terms");
    revalidatePath("/student");
    return {
      ok: true,
      message: d.id ? `Đã cập nhật học kỳ ${d.code}.` : `Đã thêm học kỳ ${d.name}.`,
    };
  } catch (err) {
    return handleAdminError(err, "Không thể lưu thông tin học kỳ.");
  }
}

export async function setCurrentTermAction(
  termId: string
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const existing = await prisma.academicTerm.findFirst({
      where: { id: termId, organizationId: orgId },
      select: { id: true, name: true },
    });
    if (!existing) {
      return { ok: false, error: "Không tìm thấy học kỳ trong tổ chức của bạn." };
    }

    await prisma.$transaction([
      prisma.academicTerm.updateMany({
        where: { organizationId: orgId, isCurrent: true },
        data: { isCurrent: false },
      }),
      prisma.academicTerm.update({
        where: { id: existing.id },
        data: { isCurrent: true },
      }),
    ]);

    revalidatePath("/admin/terms");
    revalidatePath("/student");
    return { ok: true, message: `Đã đặt "${existing.name}" làm học kỳ hiện tại.` };
  } catch (err) {
    return handleAdminError(err, "Không thể đặt học kỳ hiện tại.");
  }
}

export async function upsertCourseAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = CourseInputSchema.safeParse({
      id: String(formData.get("id") ?? ""),
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
      credits: formData.get("credits"),
      departmentId: String(formData.get("departmentId") ?? ""),
      pillar: String(formData.get("pillar") ?? ""),
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu học phần không hợp lệ." };
    }

    const d = parsed.data;
    const dept = await prisma.department.findFirst({
      where: { id: d.departmentId, organizationId: orgId },
      select: { id: true },
    });
    if (!dept) {
      return { ok: false, error: "Khoa phụ trách không thuộc tổ chức của bạn." };
    }

    if (d.id) {
      const updated = await prisma.course.updateMany({
        where: { id: d.id, organizationId: orgId },
        data: {
          code: d.code,
          name: d.name,
          credits: d.credits,
          departmentId: dept.id,
          pillar: d.pillar,
        },
      });
      if (updated.count === 0) {
        return { ok: false, error: "Không tìm thấy học phần trong tổ chức của bạn." };
      }
    } else {
      await prisma.course.create({
        data: {
          organizationId: orgId,
          code: d.code,
          name: d.name,
          credits: d.credits,
          departmentId: dept.id,
          pillar: d.pillar,
        },
      });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/courses");
    return {
      ok: true,
      message: d.id ? `Đã cập nhật học phần ${d.code}.` : `Đã thêm học phần ${d.code} — ${d.name}.`,
    };
  } catch (err) {
    return handleAdminError(err, "Không thể lưu thông tin học phần.");
  }
}

export async function deleteCourseAction(
  courseId: string
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const res = await prisma.course.deleteMany({
      where: { id: courseId, organizationId: orgId },
    });
    if (res.count === 0) {
      return { ok: false, error: "Không tìm thấy học phần trong tổ chức của bạn." };
    }

    revalidatePath("/admin");
    revalidatePath("/admin/courses");
    return { ok: true, message: "Đã xóa học phần." };
  } catch (err) {
    return handleAdminError(err, "Không thể xóa học phần (có thể đã có dữ liệu điểm sinh viên).");
  }
}

export async function createOrgUserAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = CreateOrgUserSchema.safeParse({
      email: String(formData.get("email") ?? ""),
      fullName: String(formData.get("fullName") ?? ""),
      userCode: String(formData.get("userCode") ?? ""),
      role: String(formData.get("role") ?? "STUDENT"),
      password: String(formData.get("password") ?? ""),
      departmentId: String(formData.get("departmentId") ?? ""),
      classId: String(formData.get("classId") ?? ""),
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu tài khoản không hợp lệ." };
    }

    const d = parsed.data;
    let validDeptId: string | null = null;
    if (d.departmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: d.departmentId, organizationId: orgId },
        select: { id: true },
      });
      if (!dept) return { ok: false, error: "Khoa không thuộc tổ chức của bạn." };
      validDeptId = dept.id;
    }

    let validClassId: string | null = null;
    if (d.classId) {
      const cls = await prisma.academicClass.findFirst({
        where: { id: d.classId, organizationId: orgId },
        select: { id: true },
      });
      if (!cls) return { ok: false, error: "Lớp học không thuộc tổ chức của bạn." };
      validClassId = cls.id;
    }

    const supabaseAdmin = createAdminClient();
    const { data: createdAuth, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: d.email,
        password: d.password,
        email_confirm: true,
        app_metadata: { role: d.role, org_slug: session.organization.slug },
        user_metadata: { full_name: d.fullName },
      });

    if (authErr || !createdAuth.user) {
      return {
        ok: false,
        error: authErr?.message?.includes("already")
          ? "Email này đã tồn tại trên hệ thống xác thực."
          : `Lỗi tạo tài khoản: ${authErr?.message ?? "Không xác định"}`,
      };
    }

    try {
      await prisma.profile.create({
        data: {
          id: createdAuth.user.id,
          organizationId: orgId,
          departmentId: validDeptId,
          classId: validClassId,
          userCode: d.userCode,
          email: d.email,
          fullName: d.fullName,
          role: d.role,
        },
      });
    } catch (profileErr) {
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      throw profileErr;
    }

    revalidatePath("/admin");
    revalidatePath("/admin/users");
    return {
      ok: true,
      message: `Đã tạo tài khoản ${d.fullName} (${d.email}) thành công.`,
    };
  } catch (err) {
    return handleAdminError(err, "Không thể tạo tài khoản người dùng.");
  }
}

export async function updateOrgUserRoleAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const parsed = UpdateOrgUserSchema.safeParse({
      userId: String(formData.get("userId") ?? ""),
      fullName: String(formData.get("fullName") ?? ""),
      userCode: String(formData.get("userCode") ?? ""),
      role: String(formData.get("role") ?? ""),
      departmentId: String(formData.get("departmentId") ?? ""),
      classId: String(formData.get("classId") ?? ""),
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Dữ liệu cập nhật không hợp lệ." };
    }

    const d = parsed.data;
    const target = await prisma.profile.findFirst({
      where: { id: d.userId, organizationId: orgId },
      select: { id: true, role: true },
    });
    if (!target) {
      return { ok: false, error: "Không tìm thấy người dùng trong tổ chức của bạn." };
    }
    if (target.role === "SUPER_ADMIN") {
      return { ok: false, error: "Không thể chỉnh sửa tài khoản Quản trị hệ thống." };
    }

    let validDeptId: string | null = null;
    if (d.departmentId) {
      const dept = await prisma.department.findFirst({
        where: { id: d.departmentId, organizationId: orgId },
        select: { id: true },
      });
      if (!dept) return { ok: false, error: "Khoa không thuộc tổ chức của bạn." };
      validDeptId = dept.id;
    }

    let validClassId: string | null = null;
    if (d.classId) {
      const cls = await prisma.academicClass.findFirst({
        where: { id: d.classId, organizationId: orgId },
        select: { id: true },
      });
      if (!cls) return { ok: false, error: "Lớp không thuộc tổ chức của bạn." };
      validClassId = cls.id;
    }

    await prisma.profile.update({
      where: { id: target.id },
      data: {
        fullName: d.fullName,
        userCode: d.userCode,
        role: d.role,
        departmentId: validDeptId,
        classId: validClassId,
      },
    });

    revalidatePath("/admin/users");
    return { ok: true, message: `Đã cập nhật hồ sơ ${d.fullName}.` };
  } catch (err) {
    return handleAdminError(err, "Không thể cập nhật người dùng.");
  }
}

export async function importStudentsCsvAction(
  _prev: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN"]);
    const orgId = session.organization.id;

    const csvFile = formData.get("csvFile");
    const rawCsvText = String(formData.get("csvText") ?? "");
    const defaultPassword = String(formData.get("defaultPassword") ?? "AcadeOS@2027").trim();

    if (defaultPassword.length < 8) {
      return { ok: false, error: "Mật khẩu mặc định cho sinh viên phải có ít nhất 8 ký tự." };
    }

    let text = rawCsvText;
    if (csvFile instanceof File && csvFile.size > 0) {
      if (csvFile.size > 2 * 1024 * 1024) {
        return { ok: false, error: "Tệp CSV vượt quá giới hạn 2MB." };
      }
      text = await csvFile.text();
    }

    const parsed = parseStudentsCsv(text, 200);
    if (parsed.rows.length === 0) {
      return {
        ok: false,
        error: parsed.errors[0]?.message ?? "Không có dòng sinh viên hợp lệ nào trong CSV.",
        details: parsed.errors.map((e) => `Dòng ${e.line}: ${e.message}`),
      };
    }

    const [departments, classes] = await Promise.all([
      prisma.department.findMany({
        where: { organizationId: orgId },
        select: { id: true, code: true },
      }),
      prisma.academicClass.findMany({
        where: { organizationId: orgId },
        select: { id: true, code: true },
      }),
    ]);

    const deptByCode = new Map(departments.map((d) => [d.code.toUpperCase(), d.id]));
    const classByCode = new Map(classes.map((c) => [c.code.toUpperCase(), c.id]));

    const supabaseAdmin = createAdminClient();
    let createdCount = 0;
    const rowErrors: string[] = parsed.errors.map((e) => `Dòng ${e.line}: ${e.message}`);

    for (const item of parsed.rows) {
      const { line, data } = item;
      const deptId = data.departmentCode
        ? (deptByCode.get(data.departmentCode.toUpperCase()) ?? null)
        : null;
      const classId = data.classCode
        ? (classByCode.get(data.classCode.toUpperCase()) ?? null)
        : null;

      if (data.departmentCode && !deptId) {
        rowErrors.push(`Dòng ${line} (${data.email}): Không tìm thấy mã khoa "${data.departmentCode}".`);
        continue;
      }
      if (data.classCode && !classId) {
        rowErrors.push(`Dòng ${line} (${data.email}): Không tìm thấy mã lớp "${data.classCode}".`);
        continue;
      }

      const { data: createdAuth, error: authErr } =
        await supabaseAdmin.auth.admin.createUser({
          email: data.email,
          password: data.password || defaultPassword,
          email_confirm: true,
          app_metadata: { role: "STUDENT", org_slug: session.organization.slug },
          user_metadata: { full_name: data.fullName },
        });

      if (authErr || !createdAuth.user) {
        rowErrors.push(
          `Dòng ${line} (${data.email}): ${authErr?.message ?? "Không tạo được tài khoản Auth."}`
        );
        continue;
      }

      try {
        await prisma.profile.create({
          data: {
            id: createdAuth.user.id,
            organizationId: orgId,
            departmentId: deptId,
            classId,
            userCode: data.userCode,
            email: data.email,
            fullName: data.fullName,
            role: "STUDENT",
          },
        });
        createdCount++;
      } catch {
        await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
        rowErrors.push(
          `Dòng ${line} (${data.email}): Trùng MSSV "${data.userCode}" hoặc email trong tổ chức.`
        );
      }
    }

    revalidatePath("/admin");
    revalidatePath("/admin/users");

    return {
      ok: createdCount > 0,
      message: `Đã nhập thành công ${createdCount}/${parsed.rows.length} sinh viên.${
        rowErrors.length > 0 ? ` Có ${rowErrors.length} dòng bị bỏ qua.` : ""
      }`,
      error: createdCount === 0 ? "Không có sinh viên nào được nhập thành công." : undefined,
      details: rowErrors.slice(0, 15),
    };
  } catch (err) {
    return handleAdminError(err, "Không thể xử lý tệp CSV nhập sinh viên.");
  }
}