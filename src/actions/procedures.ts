"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import {
  FormFieldDefinitionSchema,
  ProcedureTemplateInputSchema,
} from "@/lib/one-stop";
import { z } from "zod";

export interface ProcedureActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
}

function handleProcError(err: unknown, fallback: string): ProcedureActionResult {
  if (err instanceof AuthorizationError) {
    return { ok: false, error: err.message };
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return { ok: false, error: "Mã thủ tục đã tồn tại trong tổ chức của bạn." };
  }
  console.error("procedures action error:", err);
  return { ok: false, error: fallback };
}

export async function upsertProcedureTemplateAction(
  _prev: ProcedureActionResult,
  formData: FormData
): Promise<ProcedureActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN", "STAFF"]);
    const orgId = session.organization.id;

    const parsed = ProcedureTemplateInputSchema.safeParse({
      id: String(formData.get("id") ?? ""),
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      slaHours: formData.get("slaHours"),
      requiresAdvisor:
        formData.get("requiresAdvisor") === "on" ||
        formData.get("requiresAdvisor") === "true",
      feeAmount: formData.get("feeAmount") ?? 0,
      isActive:
        formData.get("isActive") === "on" ||
        formData.get("isActive") === "true",
      formSchemaJson: String(formData.get("formSchemaJson") ?? ""),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Dữ liệu thủ tục không hợp lệ.",
      };
    }

    const d = parsed.data;
    let formSchema: Prisma.InputJsonValue = {};
    if (d.formSchemaJson) {
      try {
        const rawJson = JSON.parse(d.formSchemaJson);
        const fields = Array.isArray(rawJson) ? rawJson : rawJson?.fields;
        const checked = z.array(FormFieldDefinitionSchema).safeParse(fields);
        if (!checked.success) {
          return {
            ok: false,
            error: "Cấu trúc JSON biểu mẫu (formSchema) không đúng định dạng mảng trường.",
          };
        }
        formSchema = { fields: checked.data };
      } catch {
        return { ok: false, error: "JSON biểu mẫu (formSchema) không hợp lệ." };
      }
    }

    if (d.id) {
      const updated = await prisma.procedureTemplate.updateMany({
        where: { id: d.id, organizationId: orgId },
        data: {
          code: d.code,
          name: d.name,
          description: d.description || null,
          slaHours: d.slaHours,
          requiresAdvisor: d.requiresAdvisor,
          feeAmount: d.feeAmount,
          isActive: d.isActive,
          ...(d.formSchemaJson ? { formSchema } : {}),
        },
      });
      if (updated.count === 0) {
        return { ok: false, error: "Không tìm thấy thủ tục trong tổ chức của bạn." };
      }
    } else {
      await prisma.procedureTemplate.create({
        data: {
          organizationId: orgId,
          code: d.code,
          name: d.name,
          description: d.description || null,
          slaHours: d.slaHours,
          requiresAdvisor: d.requiresAdvisor,
          feeAmount: d.feeAmount,
          isActive: d.isActive,
          formSchema,
        },
      });
    }

    revalidatePath("/admin/procedures");
    revalidatePath("/staff/procedures");
    revalidatePath("/student/requests");
    revalidatePath("/admin");
    revalidatePath("/staff");
    revalidatePath("/student");

    return {
      ok: true,
      message: d.id
        ? `Đã cập nhật thủ tục ${d.code}.`
        : `Đã tạo thủ tục ${d.code} — ${d.name}.`,
    };
  } catch (err) {
    return handleProcError(err, "Không thể lưu danh mục thủ tục.");
  }
}

export async function toggleProcedureActiveAction(
  templateId: string,
  nextActive: boolean
): Promise<ProcedureActionResult> {
  try {
    const session = await requireActionRole(["ORG_ADMIN", "STAFF"]);
    const updated = await prisma.procedureTemplate.updateMany({
      where: { id: templateId, organizationId: session.organization.id },
      data: { isActive: nextActive },
    });
    if (updated.count === 0) {
      return { ok: false, error: "Không tìm thấy thủ tục trong tổ chức của bạn." };
    }

    revalidatePath("/admin/procedures");
    revalidatePath("/staff/procedures");
    revalidatePath("/student/requests");
    return {
      ok: true,
      message: nextActive ? "Đã mở lại thủ tục." : "Đã tạm ẩn thủ tục.",
    };
  } catch (err) {
    return handleProcError(err, "Không thể thay đổi trạng thái thủ tục.");
  }
}