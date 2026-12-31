import { cache } from "react";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import {
  parseOrganizationContext,
  type OrganizationContext,
} from "@/lib/tenant";
import { AuthorizationError } from "@/lib/auth-constants";

export interface SessionProfile {
  id: string;
  organizationId: string;
  departmentId: string | null;
  classId: string | null;
  userCode: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl: string | null;
  isPortfolioPublic: boolean;
  portfolioToken: string | null;
  departmentName: string | null;
  departmentCode: string | null;
  classCode: string | null;
  cohort: string | null;
}

export interface AuthenticatedSession {
  authUserId: string;
  email: string;
  profile: SessionProfile;
  organization: OrganizationContext;
}

/**
 * Per-request deduplicated session loader (React.cache).
 * Always verifies the user via Supabase Auth server (`getUser()`), never `getSession()`.
 */
export const getCurrentSession = cache(
  async (): Promise<AuthenticatedSession | null> => {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
      include: {
        organization: true,
        department: {
          select: { code: true, name: true },
        },
        academicClass: {
          select: { code: true, cohort: true },
        },
      },
    });

    if (!profile) {
      return null;
    }

    if (!profile.organization.isActive && profile.role !== "SUPER_ADMIN") {
      return null;
    }

    return {
      authUserId: user.id,
      email: user.email ?? profile.email,
      profile: {
        id: profile.id,
        organizationId: profile.organizationId,
        departmentId: profile.departmentId,
        classId: profile.classId,
        userCode: profile.userCode,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        avatarUrl: profile.avatarUrl,
        isPortfolioPublic: profile.isPortfolioPublic,
        portfolioToken: profile.portfolioToken,
        departmentName: profile.department?.name ?? null,
        departmentCode: profile.department?.code ?? null,
        classCode: profile.academicClass?.code ?? null,
        cohort: profile.academicClass?.cohort ?? null,
      },
      organization: parseOrganizationContext(profile.organization),
    };
  }
);

/**
 * Server Component / Layout guard: redirects unauthenticated users to /login.
 */
export async function requireUser(options?: {
  currentPath?: string;
}): Promise<AuthenticatedSession> {
  const session = await getCurrentSession();
  if (!session) {
    const nextParam = options?.currentPath
      ? `?next=${encodeURIComponent(options.currentPath)}`
      : "";
    redirect(`/login${nextParam}`);
  }
  return session;
}

/**
 * Server Component / Layout role guard: redirects unauthorized roles to /unauthorized.
 */
export async function requireRole(
  allowedRoles: readonly UserRole[],
  options?: { currentPath?: string }
): Promise<AuthenticatedSession> {
  const session = await requireUser(options);
  if (!allowedRoles.includes(session.profile.role)) {
    const fromParam = options?.currentPath
      ? `?from=${encodeURIComponent(options.currentPath)}`
      : "";
    redirect(`/unauthorized${fromParam}`);
  }
  return session;
}

/**
 * Server Action / Route Handler guard: throws typed 401 AuthorizationError.
 */
export async function requireActionUser(): Promise<AuthenticatedSession> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AuthorizationError(
      401,
      "Phiên đăng nhập đã hết hạn hoặc bạn chưa đăng nhập."
    );
  }
  return session;
}

/**
 * Server Action / Route Handler RBAC guard: throws typed 401/403 AuthorizationError.
 */
export async function requireActionRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedSession> {
  const session = await requireActionUser();
  if (!allowedRoles.includes(session.profile.role)) {
    throw new AuthorizationError(
      403,
      "Bạn không có quyền thực hiện thao tác này."
    );
  }
  return session;
}