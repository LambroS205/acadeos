import type {
  AchievementType,
  AlertSeverity,
  CompetencyPillar,
} from "@prisma/client";
import type { OrganizationSettings } from "@/lib/tenant";

export interface EnrollmentInput {
  pillar: CompetencyPillar;
  credits: number;
  score10: number | null;
  absencePct: number;
  isPassed: boolean;
}

export interface AchievementInput {
  type: AchievementType;
  bonusPoints?: number | null;
  isVerified: boolean;
}

export interface CompetencyScores {
  foundationScore: number;
  majorScore: number;
  publicAdminScore: number;
  digitalSkillScore: number;
  researchScore: number;
  overallScore: number;
}

function clamp100(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 100) / 100));
}

function weightedCourseScore100(
  items: EnrollmentInput[],
  pillar: CompetencyPillar
): number {
  const filtered = items.filter(
    (e) => e.pillar === pillar && e.score10 !== null
  );
  if (filtered.length === 0) return 0;

  let weightedSum = 0;
  let totalCredits = 0;
  for (const item of filtered) {
    weightedSum += (item.score10 ?? 0) * item.credits;
    totalCredits += item.credits;
  }
  if (totalCredits === 0) return 0;
  return clamp100((weightedSum / totalCredits) * 10);
}

/**
 * Tính 5 trục Biểu đồ năng lực số [0-100] dựa trên cấu hình trọng số động của tổ chức.
 */
export function computeCompetencyScores(
  enrollments: EnrollmentInput[],
  achievements: AchievementInput[],
  settings: OrganizationSettings
): CompetencyScores {
  const foundationScore = weightedCourseScore100(enrollments, "FOUNDATION");
  const majorScore = weightedCourseScore100(enrollments, "MAJOR");
  const publicAdminScore = weightedCourseScore100(enrollments, "PUBLIC_ADMIN");
  const digitalSkillScore = weightedCourseScore100(enrollments, "DIGITAL_SKILL");

  const researchCourseScore = weightedCourseScore100(
    enrollments,
    "RESEARCH_INTEGRATION"
  );
  const verifiedBonus = achievements
    .filter((a) => a.isVerified)
    .reduce((sum, a) => {
      const configured = settings.researchPoints[a.type] ?? 0;
      const explicit = a.bonusPoints ?? 0;
      return sum + (explicit > 0 ? explicit : configured);
    }, 0);

  const researchScore = clamp100(researchCourseScore * 0.4 + verifiedBonus);

  const w = settings.competencyWeights;
  const totalWeight =
    w.FOUNDATION +
    w.MAJOR +
    w.PUBLIC_ADMIN +
    w.DIGITAL_SKILL +
    w.RESEARCH_INTEGRATION;

  const overallScore =
    totalWeight > 0
      ? clamp100(
          (foundationScore * w.FOUNDATION +
            majorScore * w.MAJOR +
            publicAdminScore * w.PUBLIC_ADMIN +
            digitalSkillScore * w.DIGITAL_SKILL +
            researchScore * w.RESEARCH_INTEGRATION) /
            totalWeight
        )
      : 0;

  return {
    foundationScore,
    majorScore,
    publicAdminScore,
    digitalSkillScore,
    researchScore,
    overallScore,
  };
}

export interface EarlyWarningEvaluation {
  severity: AlertSeverity | null;
  reasons: string[];
}

/**
 * Đánh giá nguy cơ học vụ 3 mức độ theo ngưỡng cấu hình riêng của từng tổ chức.
 */
export function evaluateEarlyWarning(
  params: {
    currentGpa4: number;
    previousGpa4: number | null;
    cumulativeGpa4: number;
    failedCredits: number;
    maxAbsencePct: number;
  },
  settings: OrganizationSettings
): EarlyWarningEvaluation {
  const rules = settings.earlyWarning;
  const reasons: string[] = [];
  let severity: AlertSeverity | null = null;

  const escalate = (next: AlertSeverity) => {
    const rank: Record<AlertSeverity, number> = {
      LOW: 1,
      MEDIUM: 2,
      CRITICAL: 3,
    };
    if (!severity || rank[next] > rank[severity]) {
      severity = next;
    }
  };

  if (params.cumulativeGpa4 < rules.criticalCumulativeGpa4) {
    escalate("CRITICAL");
    reasons.push(
      `GPA tích lũy ${params.cumulativeGpa4.toFixed(2)} dưới ngưỡng ${rules.criticalCumulativeGpa4.toFixed(2)}/4.0.`
    );
  }

  if (params.failedCredits >= rules.criticalFailedCredits) {
    escalate("CRITICAL");
    reasons.push(`Nợ ${params.failedCredits} tín chỉ (mức nghiêm trọng).`);
  } else if (params.failedCredits >= rules.mediumFailedCredits) {
    escalate("MEDIUM");
    reasons.push(`Nợ ${params.failedCredits} tín chỉ (mức trung bình).`);
  }

  if (params.maxAbsencePct > rules.criticalAbsencePct) {
    escalate("CRITICAL");
    reasons.push(
      `Tỷ lệ vắng học tối đa ${params.maxAbsencePct}% vượt ${rules.criticalAbsencePct}%.`
    );
  } else if (params.maxAbsencePct >= rules.mediumAbsencePct) {
    escalate("MEDIUM");
    reasons.push(`Tỷ lệ vắng học tối đa đạt ${params.maxAbsencePct}%.`);
  } else if (params.maxAbsencePct >= rules.lowAbsencePct) {
    escalate("LOW");
    reasons.push(`Tỷ lệ vắng học cần lưu ý: ${params.maxAbsencePct}%.`);
  }

  if (params.previousGpa4 !== null) {
    const drop = Math.round((params.previousGpa4 - params.currentGpa4) * 100) / 100;
    if (drop >= rules.mediumGpaDrop) {
      escalate("MEDIUM");
      reasons.push(`GPA kỳ giảm mạnh ${drop.toFixed(2)} điểm so với kỳ trước.`);
    } else if (drop >= rules.lowGpaDrop) {
      escalate("LOW");
      reasons.push(`GPA kỳ giảm nhẹ ${drop.toFixed(2)} điểm so với kỳ trước.`);
    }
  }

  return { severity, reasons };
}
