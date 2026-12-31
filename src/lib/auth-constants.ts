import type { UserRole } from "@prisma/client";
import { z } from "zod";

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  STUDENT: "/student",
  ADVISOR: "/advisor",
  STAFF: "/staff",
  ORG_ADMIN: "/admin",
  SUPER_ADMIN: "/super-admin",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: "Sinh viên",
  ADVISOR: "Cố vấn học tập",
  STAFF: "Chuyên viên phòng ban",
  ORG_ADMIN: "Quản trị tổ chức",
  SUPER_ADMIN: "Quản trị hệ thống",
};

export const PORTAL_PREFIX_ROLES: Array<{
  prefix: string;
  roles: readonly UserRole[];
}> = [
  { prefix: "/super-admin", roles: ["SUPER_ADMIN"] },
  { prefix: "/admin", roles: ["ORG_ADMIN"] },
  { prefix: "/staff", roles: ["STAFF"] },
  { prefix: "/advisor", roles: ["ADVISOR"] },
  { prefix: "/student", roles: ["STUDENT"] },
];

export const LoginInputSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ email.")
    .email("Địa chỉ email không đúng định dạng."),
  password: z
    .string()
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
  orgSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Mã tổ chức không hợp lệ.")
    .optional()
    .or(z.literal("")),
  next: z.string().trim().optional().or(z.literal("")),
});

export type LoginInput = z.infer<typeof LoginInputSchema>;

export function getRoleHomePath(role: UserRole): string {
  return ROLE_HOME_PATH[role];
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}

export function isSafeNextPath(
  nextPath: string | null | undefined
): nextPath is string {
  if (!nextPath) return false;
  if (!nextPath.startsWith("/")) return false;
  if (nextPath.startsWith("//") || nextPath.startsWith("/\\")) return false;
  if (nextPath === "/login" || nextPath.startsWith("/login?")) return false;
  if (nextPath === "/unauthorized" || nextPath.startsWith("/unauthorized?")) {
    return false;
  }
  return true;
}

export function canRoleAccessPath(role: UserRole, pathname: string): boolean {
  const cleanPath = pathname.split("?")[0] ?? pathname;
  for (const rule of PORTAL_PREFIX_ROLES) {
    if (cleanPath === rule.prefix || cleanPath.startsWith(`${rule.prefix}/`)) {
      return rule.roles.includes(role);
    }
  }
  return true;
}

export function resolvePostLoginRedirect(
  role: UserRole,
  nextPath?: string | null
): string {
  if (isSafeNextPath(nextPath) && canRoleAccessPath(role, nextPath)) {
    return nextPath;
  }
  return getRoleHomePath(role);
}

export class AuthorizationError extends Error {
  public readonly status: 401 | 403;

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}