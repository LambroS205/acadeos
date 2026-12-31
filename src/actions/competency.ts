"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActionRole } from "@/lib/auth";
import { AuthorizationError } from "@/lib/auth-constants";
import {
  computeCompetencyScores,
  type CompetencyScores,
} from "@/lib/competency";
import type { OrganizationSettings } from "@/lib/tenant";

export interface CompetencyActionResult {
  ok?: boolean;
  message?: string;
  error?: string;
  portfolioToken?: string | null;
  isPortfolioPublic?: boolean;
}

export async function recomputeAndSaveCompetencySnapshot(
  organizationId: string,
  studentId: string,
  settings: OrganizationSettings
): Promise<CompetencyScores> {
  const [enrollments, achievements] = await Promise.all([
    prisma.enrollment.findMany({
      where: { organizationId, studentId },
      include: { course: { select: { pillar: true, credits: true } } },
    }),
    prisma.researchAchievement.findMany({
      where: { organizationId, studentId },
      select: { type: true, bonusPoints: true, isVerified: true },
    }),
  ]);

  const scores = computeCompetencyScores(
    enrollments.map((e) => ({
      pillar: e.course.pillar,
      credits: e.course.credits,
      score10: e.score10 !== null ? Number(e.score10) : null,
      absencePct: Number(e.absencePct),
      isPassed: e.isPassed,
    })),
    achievements.map((a) => ({
      type: a.type,
      bonusPoints: Number(a.bonusPoints),
      isVerified: a.isVerified,
    })),
    settings
  );

  await prisma.competencySnapshot.create({
    data: {
      organizationId,
      studentId,
      foundationScore: scores.foundationScore,
      majorScore: scores.majorScore,
      publicAdminScore: scores.publicAdminScore,
      digitalSkillScore: scores.digitalSkillScore,
      researchScore: scores.researchScore,
      overallScore: scores.overallScore,
    },
  });

  return scores;
}

export async function recomputeMyCompetencyAction(): Promise<CompetencyActionResult> {
  try {
    const session = await requireActionRole(["STUDENT"]);
    await recomputeAndSaveCompetencySnapshot(
      session.organization.id,
      session.profile.id,
      session.organization.settings
    );
    revalidatePath("/student/competency");
    revalidatePath("/student/opportunities");
    return {
      ok: true,
      message: "Đã cập nhật lại Biểu đồ năng lực số 5 trục và lưu mốc tiến bộ mới.",
    };
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { ok: false, error: err.message };
    }
    console.error("recomputeMyCompetencyAction error:", err);
    return { ok: false, error: "Không thể tính lại chỉ số năng lực số." };
  }
}

export async function togglePortfolioSharingAction(
  nextPublic: boolean
): Promise<CompetencyActionResult> {
  try {
    const session = await requireActionRole(["STUDENT"]);
    const orgId = session.organization.id;
    const studentId = session.profile.id;

    let token = session.profile.portfolioToken;
    if (!token) {
      token = `${session.organization.slug}-${randomBytes(6).toString("hex")}`;
    }

    // Ensure at least one snapshot exists so public portfolio renders immediately
    const snapshotCount = await prisma.competencySnapshot.count({
      where: { organizationId: orgId, studentId },
    });
    if (snapshotCount === 0) {
      await recomputeAndSaveCompetencySnapshot(
        orgId,
        studentId,
        session.organization.settings
      );
    }

    await prisma.profile.update({
      where: { id: studentId },
      data: {
        portfolioToken: token,
        isPortfolioPublic: nextPublic,
      },
    });

    revalidatePath("/student/competency");
    revalidatePath(`/portfolio/${token}`);

    return {
      ok: true,
      portfolioToken: token,
      isPortfolioPublic: nextPublic,
      message: nextPublic
        ? "Đã bật chia sẻ công khai Portfolio năng lực số cho nhà tuyển dụng."
        : "Đã tắt chia sẻ công khai Portfolio (liên kết công khai hiện không truy cập được).",
    };
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return { ok: false, error: err.message };
    }
    console.error("togglePortfolioSharingAction error:", err);
    return { ok: false, error: "Không thể cập nhật trạng thái chia sẻ Portfolio." };
  }
}