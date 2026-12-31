"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSession, type AuthenticatedSession } from "@/lib/auth";
import {
  LoginInputSchema,
  resolvePostLoginRedirect,
} from "@/lib/auth-constants";

export interface AuthActionState {
  error?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
}

function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes("invalid login credentials") ||
    lower.includes("invalid_credentials")
  ) {
    return "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.";
  }
  if (lower.includes("email not confirmed")) {
    return "Tài khoản chưa được xác nhận email. Vui lòng kiểm tra hộp thư hoặc liên hệ quản trị viên.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.";
  }
  return "Không thể đăng nhập vào lúc này. Vui lòng thử lại sau.";
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const rawInput = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    orgSlug: String(formData.get("orgSlug") ?? ""),
    next: String(formData.get("next") ?? ""),
  };

  const parsed = LoginInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      error: "Vui lòng kiểm tra lại thông tin đăng nhập.",
      fieldErrors: {
        email: flat.email?.[0],
        password: flat.password?.[0],
      },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      error: mapSupabaseAuthError(error?.message ?? "Invalid credentials"),
    };
  }

  const profile = await prisma.profile.findUnique({
    where: { id: data.user.id },
    include: {
      organization: {
        select: { id: true, slug: true, name: true, isActive: true },
      },
    },
  });

  if (!profile) {
    await supabase.auth.signOut();
    return {
      error:
        "Tài khoản chưa được liên kết hồ sơ trên hệ thống AcadeOS. Vui lòng liên hệ quản trị viên tổ chức.",
    };
  }

  if (!profile.organization.isActive && profile.role !== "SUPER_ADMIN") {
    await supabase.auth.signOut();
    return {
      error: "Tổ chức của bạn hiện đang tạm ngưng hoạt động trên hệ thống.",
    };
  }

  const requestedOrgSlug = parsed.data.orgSlug || "";
  if (
    requestedOrgSlug &&
    profile.role !== "SUPER_ADMIN" &&
    profile.organization.slug !== requestedOrgSlug
  ) {
    await supabase.auth.signOut();
    return {
      error: `Tài khoản này thuộc "${profile.organization.name}", không thuộc cổng đơn vị đang chọn. Vui lòng chuyển sang đúng cổng tổ chức của bạn.`,
    };
  }

  revalidatePath("/", "layout");
  const destination = resolvePostLoginRedirect(profile.role, parsed.data.next);
  redirect(destination);
}

export async function signOutAction(formData?: FormData): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");

  const rawOrgSlug = formData?.get("orgSlug");
  const orgSlug =
    typeof rawOrgSlug === "string" && /^[a-z0-9-]+$/.test(rawOrgSlug)
      ? rawOrgSlug
      : "";

  redirect(orgSlug ? `/org/${orgSlug}` : "/login");
}

export async function getCurrentProfileAction(): Promise<AuthenticatedSession | null> {
  return getCurrentSession();
}