import type {
  AchievementType,
  CompetencyPillar,
  OpportunityType,
} from "@prisma/client";
import { z } from "zod";
import type { CompetencyScores } from "@/lib/competency";
import { COMPETENCY_PILLARS } from "@/lib/admin-schemas";
import { score10ToGpa4 } from "@/lib/utils";

export const ACHIEVEMENT_TYPES = [
  "PAPER_OR_PROJECT",
  "AWARD",
  "CERTIFICATE",
  "INTERNSHIP",
] as const;

export const ACHIEVEMENT_TYPE_LABELS: Record<AchievementType, string> = {
  PAPER_OR_PROJECT: "Bài báo / Đề tài NCKH",
  AWARD: "Giải thưởng học thuật",
  CERTIFICATE: "Chứng chỉ ngoại ngữ / CNTT",
  INTERNSHIP: "Thực tập / Dự án thực tế",
};

export const OPPORTUNITY_TYPES = [
  "INTERNSHIP",
  "FULL_TIME",
  "PART_TIME",
  "SCHOLARSHIP",
  "RESEARCH_LAB",
] as const;

export const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  INTERNSHIP: "Thực tập sinh",
  FULL_TIME: "Toàn thời gian",
  PART_TIME: "Bán thời gian",
  SCHOLARSHIP: "Học bổng",
  RESEARCH_LAB: "Nhóm nghiên cứu / Lab",
};

export interface GradeCalcItem {
  credits: number;
  score10: number | null;
  absencePct: number;
  isPassed: boolean;
}

export interface AcademicSummary {
  gpa10: number;
  gpa4: number;
  earnedCredits: number;
  attemptedCredits: number;
  failedCredits: number;
  gradedCount: number;
  maxAbsencePct: number;
}

/**
 * Safe GPA & credits summary (never returns NaN or Infinity when credits = 0).
 */
export function computeAcademicSummary(items: GradeCalcItem[]): AcademicSummary {
  let weighted10 = 0;
  let weighted4 = 0;
  let gradedCredits = 0;
  let earnedCredits = 0;
  let attemptedCredits = 0;
  let failedCredits = 0;
  let gradedCount = 0;
  let maxAbsencePct = 0;

  for (const item of items) {
    const cr = Math.max(0, item.credits);
    attemptedCredits += cr;
    if (item.absencePct > maxAbsencePct) {
      maxAbsencePct = item.absencePct;
    }

    if (item.score10 !== null && Number.isFinite(item.score10)) {
      const s10 = Math.max(0, Math.min(10, item.score10));
      weighted10 += s10 * cr;
      weighted4 += score10ToGpa4(s10) * cr;
      gradedCredits += cr;
      gradedCount++;

      if (item.isPassed) {
        earnedCredits += cr;
      } else {
        failedCredits += cr;
      }
    }
  }

  const gpa10 =
    gradedCredits > 0 ? Math.round((weighted10 / gradedCredits) * 100) / 100 : 0;
  const gpa4 =
    gradedCredits > 0 ? Math.round((weighted4 / gradedCredits) * 100) / 100 : 0;

  return {
    gpa10,
    gpa4,
    earnedCredits,
    attemptedCredits,
    failedCredits,
    gradedCount,
    maxAbsencePct: Math.round(maxAbsencePct * 10) / 10,
  };
}

export function getPillarScore(
  scores: CompetencyScores,
  pillar: CompetencyPillar
): number {
  switch (pillar) {
    case "FOUNDATION":
      return scores.foundationScore;
    case "MAJOR":
      return scores.majorScore;
    case "PUBLIC_ADMIN":
      return scores.publicAdminScore;
    case "DIGITAL_SKILL":
      return scores.digitalSkillScore;
    case "RESEARCH_INTEGRATION":
      return scores.researchScore;
  }
}

export interface OpportunityMatchResult {
  pillarScore: number;
  matchPct: number;
  isQualified: boolean;
}

/**
 * Compute Match % [0-100] between a student's 5-axis CompetencyScores and a career opportunity.
 */
export function computeOpportunityMatch(
  scores: CompetencyScores,
  opportunity: { targetPillar: CompetencyPillar; minScore: number }
): OpportunityMatchResult {
  const pillarScore = getPillarScore(scores, opportunity.targetPillar);
  const minScore = Math.max(0, opportunity.minScore);
  const isQualified = pillarScore >= minScore;

  if (minScore <= 0) {
    const base = Math.round(
      Math.max(0, Math.min(100, pillarScore * 0.7 + scores.overallScore * 0.3))
    );
    return { pillarScore, matchPct: base, isQualified: true };
  }

  const pillarRatio = Math.min(1.15, pillarScore / minScore);
  const overallRatio = Math.min(1.0, scores.overallScore / 100);
  const rawPct = pillarRatio * 75 + overallRatio * 25;
  const matchPct = Math.max(0, Math.min(100, Math.round(rawPct)));

  return { pillarScore, matchPct, isQualified };
}

// ============================================================
// ZOD SCHEMAS
// ============================================================

export const UpsertEnrollmentSchema = z.object({
  termId: z.string().uuid("Vui lòng chọn học kỳ."),
  courseId: z.string().uuid("Vui lòng chọn học phần."),
  studentId: z.string().uuid("Vui lòng chọn sinh viên."),
  score10: z.coerce
    .number()
    .min(0, "Điểm hệ 10 phải từ 0 đến 10.")
    .max(10, "Điểm hệ 10 phải từ 0 đến 10."),
  absencePct: z.coerce
    .number()
    .min(0, "Tỷ lệ vắng học từ 0% đến 100%.")
    .max(100, "Tỷ lệ vắng học từ 0% đến 100%")
    .default(0),
});

export const SubmitAchievementSchema = z.object({
  type: z.enum(ACHIEVEMENT_TYPES, { message: "Vui lòng chọn loại thành tích." }),
  title: z.string().trim().min(4, "Tên đề tài/chứng chỉ tối thiểu 4 ký tự.").max(200),
  level: z.string().trim().max(80).optional().or(z.literal("")),
  achievedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày đạt được không hợp lệ.")
    .optional()
    .or(z.literal("")),
  evidenceUrl: z.string().trim().max(400).optional().or(z.literal("")),
});

export const VerifyAchievementSchema = z.object({
  achievementId: z.string().uuid("ID thành tích không hợp lệ."),
  isVerified: z.boolean(),
  bonusPoints: z.coerce
    .number()
    .min(0, "Điểm thưởng từ 0 đến 100.")
    .max(100, "Điểm thưởng từ 0 đến 100."),
});

export const CareerOpportunityInputSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(4, "Tiêu đề tối thiểu 4 ký tự.").max(180),
  companyName: z.string().trim().min(2, "Tên đơn vị tuyển dụng tối thiểu 2 ký tự.").max(160),
  type: z.enum(OPPORTUNITY_TYPES),
  targetPillar: z.enum(COMPETENCY_PILLARS),
  minScore: z.coerce.number().min(0).max(100).default(60),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  applyUrl: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().trim().max(1200).optional().or(z.literal("")),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Hạn nộp hồ sơ không hợp lệ.")
    .optional()
    .or(z.literal("")),
  isActive: z.boolean().default(true),
});

// ============================================================
// GRADES CSV PARSER
// Expected header: student_code,course_code,score_10,absence_pct
// ============================================================

export interface ParsedGradeRow {
  studentCode: string;
  courseCode: string;
  score10: number;
  absencePct: number;
}

export function parseGradesCsv(rawText: string, maxRows = 300): {
  rows: Array<{ line: number; data: ParsedGradeRow }>;
  errors: Array<{ line: number; message: string }>;
} {
  const cleaned = rawText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    return { rows: [], errors: [{ line: 1, message: "Nội dung CSV điểm trống." }] };
  }

  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      rows: [],
      errors: [{ line: 1, message: "Tệp CSV cần có dòng tiêu đề và ít nhất 1 dòng điểm." }],
    };
  }

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const iStudent = headers.indexOf("student_code");
  const iCourse = headers.indexOf("course_code");
  const iScore = headers.indexOf("score_10");
  const iAbs = headers.indexOf("absence_pct");

  if (iStudent === -1 || iCourse === -1 || iScore === -1) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          message: "Thiếu cột bắt buộc. Tiêu đề chuẩn: student_code,course_code,score_10,absence_pct",
        },
      ],
    };
  }

  const dataLines = lines.slice(1);
  if (dataLines.length > maxRows) {
    return {
      rows: [],
      errors: [{ line: 1, message: `Vượt quá giới hạn tối đa ${maxRows} dòng điểm/lần.` }],
    };
  }

  const rows: Array<{ line: number; data: ParsedGradeRow }> = [];
  const errors: Array<{ line: number; message: string }> = [];

  dataLines.forEach((line, idx) => {
    const lineNum = idx + 2;
    const cols = line.split(",").map((c) => c.trim());
    const studentCode = cols[iStudent] ?? "";
    const courseCode = (cols[iCourse] ?? "").toUpperCase();
    const score10 = Number(cols[iScore]);
    const absencePct = iAbs >= 0 && cols[iAbs] !== "" ? Number(cols[iAbs]) : 0;

    if (!studentCode || !courseCode) {
      errors.push({ line: lineNum, message: "Thiếu MSSV hoặc mã học phần." });
      return;
    }
    if (!Number.isFinite(score10) || score10 < 0 || score10 > 10) {
      errors.push({ line: lineNum, message: `Điểm hệ 10 không hợp lệ: "${cols[iScore]}"` });
      return;
    }
    if (!Number.isFinite(absencePct) || absencePct < 0 || absencePct > 100) {
      errors.push({ line: lineNum, message: `Tỷ lệ vắng học không hợp lệ: "${cols[iAbs]}"` });
      return;
    }

    rows.push({
      line: lineNum,
      data: { studentCode, courseCode, score10, absencePct },
    });
  });

  return { rows, errors };
}