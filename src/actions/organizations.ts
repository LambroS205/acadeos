"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import {
  CreateOrganizationSchema,
  ProvisionOrgAdminSchema,
} from "@/lib/admin-schemas";
import {
  OrganizationBrandingSchema,
  OrganizationSettingsSchema,
} from "@/lib/tenant";
import { createAdminClient } from "@/lib/supabase/admin";

export interface ActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
}

function handleActionError(err: unknown, fallback: string): ActionResult {
  if (err instanceof AuthorizationError) {
    return { ok: false, error: err.message };
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return { ok: false, error: "Dữ liệu bị trùng lặp (slug, tên miền hoặc mã đã tồn tại)." };
    }
    if (err.code === "P2025") {
      return { ok: false, error: "Không tìm thấy bản ghi tương ứng." };
    }
  }
  console.error("organizations action error:", err);
  return { ok: false, error: fallback };
}

export async function createOrganizationAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  try {
    await requireActionRole(["SUPER_ADMIN"]);

    const parsed = CreateOrganizationSchema.safeParse({
      slug: String(formData.get("slug") ?? ""),
      name: String(formData.get("name") ?? ""),
      customDomain: String(formData.get("customDomain") ?? ""),
      shortName: String(formData.get("shortName") ?? ""),
      governingBody: String(formData.get("governingBody") ?? ""),
      institutionName: String(formData.get("institutionName") ?? ""),
      primaryColor: String(formData.get("primaryColor") ?? "#1d4ed8"),
      secondaryColor: String(formData.get("secondaryColor") ?? "#0f172a"),
      logoUrl: String(formData.get("logoUrl") ?? ""),
      address: String(formData.get("address") ?? ""),
      website: String(formData.get("website") ?? ""),
      defaultSlaHours: formData.get("defaultSlaHours") ?? 48,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu tổ chức không hợp lệ.",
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
      address: d.address || undefined,
      website: d.website || undefined,
    });

    const settings = OrganizationSettingsSchema.parse({
      defaultSlaHours: d.defaultSlaHours,
    });

    await prisma.organization.create({
      data: {
        slug: d.slug,
        name: d.name,
        customDomain: d.customDomain || null,
        branding,
        settings,
        isActive: true,
      },
    });

    revalidatePath("/super-admin");
    revalidatePath("/super-admin/organizations");
    revalidatePath("/login");
    revalidatePath("/");

    return {
      ok: true,
      message: `Đã khởi tạo tổ chức "${d.name}" (/${d.slug}) thành công.`,
    };
  } catch (err) {
    return handleActionError(err, "Không thể tạo tổ chức mới. Vui lòng thử lại.");
  }
}

export async function toggleOrganizationActiveAction(
  organizationId: string,
  nextActive: boolean
): Promise<ActionResult> {
  try {
    await requireActionRole(["SUPER_ADMIN"]);

    if (!organizationId || !/^[0-9a-f-]{36}$/i.test(organizationId)) {
      return { ok: false, error: "ID tổ chức không hợp lệ." };
    }

    const updated = await prisma.organization.update({
      where: { id: organizationId },
      data: { isActive: nextActive },
      select: { name: true, slug: true },
    });

    revalidatePath("/super-admin");
    revalidatePath("/super-admin/organizations");
    revalidatePath(`/org/${updated.slug}`);
    revalidatePath("/");

    return {
      ok: true,
      message: nextActive
        ? `Đã kích hoạt lại tổ chức "${updated.name}".`
        : `Đã tạm ngưng hoạt động tổ chức "${updated.name}".`,
    };
  } catch (err) {
    return handleActionError(err, "Không thể cập nhật trạng thái tổ chức.");
  }
}

export async function provisionOrgAdminAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  try {
    await requireActionRole(["SUPER_ADMIN"]);

    const parsed = ProvisionOrgAdminSchema.safeParse({
      organizationId: String(formData.get("organizationId") ?? ""),
      email: String(formData.get("email") ?? ""),
      fullName: String(formData.get("fullName") ?? ""),
      userCode: String(formData.get("userCode") ?? ""),
      password: String(formData.get("password") ?? ""),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Thông tin tài khoản ORG_ADMIN không hợp lệ.",
      };
    }

    const d = parsed.data;
    const org = await prisma.organization.findUnique({
      where: { id: d.organizationId },
      select: { id: true, slug: true, name: true },
    });
    if (!org) {
      return { ok: false, error: "Tổ chức không tồn tại." };
    }

    const supabaseAdmin = createAdminClient();
    const { data: createdAuth, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: d.email,
        password: d.password,
        email_confirm: true,
        app_metadata: { role: "ORG_ADMIN", org_slug: org.slug },
        user_metadata: { full_name: d.fullName },
      });

    if (authErr || !createdAuth.user) {
      return {
        ok: false,
        error: authErr?.message?.includes("already")
          ? "Email này đã tồn tại trên hệ thống xác thực."
          : `Không thể tạo tài khoản Auth: ${authErr?.message ?? "Lỗi không xác định"}`,
      };
    }

    try {
      await prisma.profile.create({
        data: {
          id: createdAuth.user.id,
          organizationId: org.id,
          userCode: d.userCode,
          email: d.email,
          fullName: d.fullName,
          role: "ORG_ADMIN",
        },
      });
    } catch (profileErr) {
      // Roll back Auth user if profile creation fails (e.g. duplicate userCode)
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      throw profileErr;
    }

    revalidatePath("/super-admin");
    revalidatePath("/super-admin/organizations");

    return {
      ok: true,
      message: `Đã cấp tài khoản ORG_ADMIN (${d.email}) cho "${org.name}".`,
    };
  } catch (err) {
    return handleActionError(err, "Không thể cấp tài khoản quản trị tổ chức.");
  }
}