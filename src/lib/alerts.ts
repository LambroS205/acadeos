import type {
  AlertSeverity,
  AlertStatus,
  RequestStatus,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import {
  evaluateEarlyWarning,
  type CompetencyScores,
  type EarlyWarningEvaluation,
} from "@/lib/competency";
import { computeSlaStatus } from "@/lib/one-stop";
import type { OrganizationSettings } from "@/lib/tenant";

// ============================================================
// 1. LABELS & CONSTANTS
// ============================================================

export const ALERT_SEVERITIES = ["LOW", "MEDIUM", "CRITICAL"] as const;
export const ALERT_STATUSES = ["OPEN", "ACKNOWLEDGED", "RESOLVED"] as const;

export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  LOW: "Mức thấp",
  MEDIUM: "Mức trung bình",
  CRITICAL: "Mức nghiêm trọng",
};

export const ALERT_STATUS_LABELS: Record<AlertStatus, string> = {
  OPEN: "Đang mở",
  ACKNOWLEDGED: "Đã tiếp nhận",
  RESOLVED: "Đã xử lý",
};

export const ALERT_SEVERITY_RANK: Record<AlertSeverity, number> = {
  LOW: 1,
  MEDIUM: 2,
  CRITICAL: 3,
};

export const ALLOWED_ALERT_TRANSITIONS: Record<
  AlertStatus,
  readonly AlertStatus[]
> = {
  OPEN: ["ACKNOWLEDGED", "RESOLVED"],
  ACKNOWLEDGED: ["RESOLVED"],
  RESOLVED: [],
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  DRAFT: "Bản nháp",
  SUBMITTED: "Đã nộp",
  IN_REVIEW: "Đang thẩm định",
  NEED_REVISION: "Cần bổ sung",
  APPROVED: "Đã phê duyệt",
  ISSUED: "Đã cấp phát",
  REJECTED: "Từ chối",
};

export const ADVISOR_NOTE_MARKER = "\n---ADVISOR_NOTES---\n";

// ============================================================
// 2. STRICT STATE MACHINE & RBAC FOR ALERTS
// ============================================================

export function canTransitionAlertStatus(params: {
  from: AlertStatus;
  to: AlertStatus;
  role: UserRole;
  note?: string | null;
}): { ok: true } | { ok: false; reason: string } {
  const { from, to, role, note } = params;

  if (!["ADVISOR", "STAFF", "ORG_ADMIN"].includes(role)) {
    return {
      ok: false,
      reason: "Bạn không có quyền xử lý hoặc cập nhật cảnh báo học vụ.",
    };
  }

  if (from === "RESOLVED") {
    return {
      ok: false,
      reason: "Cảnh báo đã được xử lý hoàn tất và không thể thay đổi trạng thái.",
    };
  }

  const allowed = ALLOWED_ALERT_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    return {
      ok: false,
      reason: `Không cho phép chuyển trạng thái cảnh báo từ ${ALERT_STATUS_LABELS[from]} sang ${ALERT_STATUS_LABELS[to]}.`,
    };
  }

  if (to === "RESOLVED" && (!note || note.trim().length < 5)) {
    return {
      ok: false,
      reason: "Bắt buộc nhập ghi chú tư vấn/kết quả xử lý (tối thiểu 5 ký tự) khi chốt đã xử lý.",
    };
  }

  return { ok: true };
}

// ============================================================
// 3. SAFE EARLY WARNING EVALUATION (HANDLES 0-CREDIT EDGE CASE)
// ============================================================

export interface StudentTermRiskInput {
  cumulativeGpa4: number;
  cumulativeGradedCount: number;
  currentGpa4: number;
  currentGradedCount: number;
  previousGpa4: number | null;
  failedCredits: number;
  maxAbsencePct: number;
}

/**
 * Evaluates a student's early-warning risk safely.
 * Prevents false CRITICAL alerts for freshmen or students with 0 graded courses.
 */
export function evaluateStudentTermRisk(
  params: StudentTermRiskInput,
  settings: OrganizationSettings
): EarlyWarningEvaluation {
  if (
    params.cumulativeGradedCount === 0 &&
    params.maxAbsencePct === 0 &&
    params.failedCredits === 0
  ) {
    return { severity: null, reasons: [] };
  }

  const safeCumulativeGpa4 =
    params.cumulativeGradedCount === 0
      ? settings.earlyWarning.criticalCumulativeGpa4
      : params.cumulativeGpa4;

  const safePreviousGpa4 =
    params.cumulativeGradedCount === 0 || params.currentGradedCount === 0
      ? null
      : params.previousGpa4;

  return evaluateEarlyWarning(
    {
      currentGpa4: params.currentGpa4,
      previousGpa4: safePreviousGpa4,
      cumulativeGpa4: safeCumulativeGpa4,
      failedCredits: params.failedCredits,
      maxAbsencePct: params.maxAbsencePct,
    },
    settings
  );
}

// ============================================================
// 4. IDEMPOTENCY & EMAIL POLICY
// ============================================================

export function buildAlertIdempotencyKey(
  studentId: string,
  termId: string,
  severity: AlertSeverity
): string {
  return `${studentId}:${termId}:${severity}`;
}

export function shouldSendAlertEmail(
  severity: AlertSeverity,
  alreadySent: boolean
): boolean {
  return (severity === "MEDIUM" || severity === "CRITICAL") && !alreadySent;
}

export function filterNewAlertsToCreate<
  T extends { studentId: string; termId: string; severity: AlertSeverity }
>(
  candidates: T[],
  existingKeys: Set<string>
): { toCreate: T[]; skippedCount: number } {
  const seen = new Set(existingKeys);
  const toCreate: T[] = [];
  let skippedCount = 0;

  for (const item of candidates) {
    const key = buildAlertIdempotencyKey(
      item.studentId,
      item.termId,
      item.severity
    );
    if (seen.has(key)) {
      skippedCount++;
      continue;
    }
    seen.add(key);
    toCreate.push(item);
  }

  return { toCreate, skippedCount };
}

// ============================================================
// 5. STRUCTURED REASONS & ADVISOR NOTES IN `reason` COLUMN
// ============================================================

export function formatAlertReasons(reasons: string[]): string {
  return reasons
    .map((r) => r.trim())
    .filter((r) => r.length > 0)
    .join("\n");
}

function formatNoteTimestamp(now: Date): string {
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function appendAdvisorNote(
  existingReason: string,
  note: string,
  actorName: string,
  nextStatus: AlertStatus,
  now: Date = new Date()
): string {
  const trimmedNote = note.trim();
  if (!trimmedNote) return existingReason;

  const entry = `[${formatNoteTimestamp(now)} · ${actorName} · ${ALERT_STATUS_LABELS[nextStatus]}] ${trimmedNote}`;
  if (existingReason.includes(ADVISOR_NOTE_MARKER)) {
    return `${existingReason.trimEnd()}\n${entry}`;
  }
  return `${existingReason.trimEnd()}${ADVISOR_NOTE_MARKER}${entry}`;
}

export function parseAlertReasonAndNotes(rawReason: string): {
  reasons: string[];
  advisorNotes: string[];
} {
  if (!rawReason) {
    return { reasons: [], advisorNotes: [] };
  }

  const parts = rawReason.split(ADVISOR_NOTE_MARKER);
  const reasons = (parts[0] ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const advisorNotes = parts
    .slice(1)
    .join("\n")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return { reasons, advisorNotes };
}

// ============================================================
// 6. ZOD SCHEMAS
// ============================================================

export const ScanEarlyWarningsSchema = z.object({
  termId: z.string().uuid("ID học kỳ không hợp lệ.").optional().or(z.literal("")),
});

export const UpdateAlertStatusSchema = z.object({
  alertId: z.string().uuid("ID cảnh báo không hợp lệ."),
  nextStatus: z.enum(["ACKNOWLEDGED", "RESOLVED"], {
    message: "Trạng thái cập nhật không hợp lệ.",
  }),
  note: z.string().trim().max(1000, "Ghi chú tối đa 1000 ký tự.").optional().or(z.literal("")),
});

// ============================================================
// 7. PURE ANALYTICS FOR EXECUTIVE DASHBOARD (/admin)
// ============================================================

export interface SlaRequestMetricInput {
  status: RequestStatus;
  dueAt: Date | string | null;
  updatedAt: Date | string;
  procedureCode: string;
  procedureName: string;
}

export interface SlaAnalyticsResult {
  total: number;
  completed: number;
  onTime: number;
  dueSoon: number;
  overdue: number;
  onTimeRatePct: number;
  byProcedure: Array<{
    code: string;
    name: string;
    onTime: number;
    overdue: number;
    total: number;
  }>;
  byStatus: Array<{
    status: RequestStatus;
    label: string;
    count: number;
  }>;
}

export function computeSlaAnalytics(
  requests: SlaRequestMetricInput[],
  now: Date = new Date()
): SlaAnalyticsResult {
  let completed = 0;
  let onTime = 0;
  let dueSoon = 0;
  let overdue = 0;

  const procMap = new Map<
    string,
    { code: string; name: string; onTime: number; overdue: number; total: number }
  >();
  const statusMap = new Map<RequestStatus, number>();

  for (const req of requests) {
    statusMap.set(req.status, (statusMap.get(req.status) ?? 0) + 1);

    const existing = procMap.get(req.procedureCode) ?? {
      code: req.procedureCode,
      name: req.procedureName,
      onTime: 0,
      overdue: 0,
      total: 0,
    };
    existing.total++;

    if (req.dueAt === null) {
      if (req.status === "ISSUED" || req.status === "REJECTED") completed++;
      onTime++;
      existing.onTime++;
      procMap.set(req.procedureCode, existing);
      continue;
    }
    const due = typeof req.dueAt === "string" ? new Date(req.dueAt) : req.dueAt;
    const updated =
      typeof req.updatedAt === "string" ? new Date(req.updatedAt) : req.updatedAt;

    if (req.status === "ISSUED" || req.status === "REJECTED") {
      completed++;
      if (updated.getTime() <= due.getTime()) {
        onTime++;
        existing.onTime++;
      } else {
        overdue++;
        existing.overdue++;
      }
    } else if (req.status === "DRAFT") {
      onTime++;
      existing.onTime++;
    } else {
      const sla = computeSlaStatus(due, req.status, now);
      if (sla.state === "OVERDUE") {
        overdue++;
        existing.overdue++;
      } else if (sla.state === "DUE_SOON") {
        dueSoon++;
        onTime++;
        existing.onTime++;
      } else {
        onTime++;
        existing.onTime++;
      }
    }

    procMap.set(req.procedureCode, existing);
  }

  const total = requests.length;
  const onTimeRatePct =
    total === 0 ? 100 : Math.round((onTime / total) * 1000) / 10;

  const orderedStatuses: RequestStatus[] = [
    "DRAFT",
    "SUBMITTED",
    "IN_REVIEW",
    "NEED_REVISION",
    "APPROVED",
    "ISSUED",
    "REJECTED",
  ];

  return {
    total,
    completed,
    onTime,
    dueSoon,
    overdue,
    onTimeRatePct,
    byProcedure: Array.from(procMap.values()).sort((a, b) =>
      a.code.localeCompare(b.code)
    ),
    byStatus: orderedStatuses.map((status) => ({
      status,
      label: REQUEST_STATUS_LABELS[status],
      count: statusMap.get(status) ?? 0,
    })),
  };
}

export interface StudentCompetencyMetricInput {
  departmentCode: string;
  departmentName: string;
  foundationScore: number;
  majorScore: number;
  publicAdminScore: number;
  digitalSkillScore: number;
  researchScore: number;
  overallScore: number;
}

export interface DepartmentCompetencyAnalyticsResult {
  totalStudents: number;
  avgScores: CompetencyScores;
  byDepartment: Array<{
    departmentCode: string;
    departmentName: string;
    studentCount: number;
    avgOverall: number;
    foundation: number;
    major: number;
    publicAdmin: number;
    digitalSkill: number;
    research: number;
  }>;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeDepartmentCompetencyAnalytics(
  items: StudentCompetencyMetricInput[]
): DepartmentCompetencyAnalyticsResult {
  const totalStudents = items.length;
  if (totalStudents === 0) {
    return {
      totalStudents: 0,
      avgScores: {
        foundationScore: 0,
        majorScore: 0,
        publicAdminScore: 0,
        digitalSkillScore: 0,
        researchScore: 0,
        overallScore: 0,
      },
      byDepartment: [],
    };
  }

  let sumF = 0;
  let sumM = 0;
  let sumP = 0;
  let sumD = 0;
  let sumR = 0;
  let sumO = 0;

  const deptMap = new Map<
    string,
    {
      departmentCode: string;
      departmentName: string;
      count: number;
      sumF: number;
      sumM: number;
      sumP: number;
      sumD: number;
      sumR: number;
      sumO: number;
    }
  >();

  for (const item of items) {
    sumF += item.foundationScore;
    sumM += item.majorScore;
    sumP += item.publicAdminScore;
    sumD += item.digitalSkillScore;
    sumR += item.researchScore;
    sumO += item.overallScore;

    const key = item.departmentCode || "UNASSIGNED";
    const cur = deptMap.get(key) ?? {
      departmentCode: key,
      departmentName: item.departmentName || "Chưa phân khoa",
      count: 0,
      sumF: 0,
      sumM: 0,
      sumP: 0,
      sumD: 0,
      sumR: 0,
      sumO: 0,
    };
    cur.count++;
    cur.sumF += item.foundationScore;
    cur.sumM += item.majorScore;
    cur.sumP += item.publicAdminScore;
    cur.sumD += item.digitalSkillScore;
    cur.sumR += item.researchScore;
    cur.sumO += item.overallScore;
    deptMap.set(key, cur);
  }

  return {
    totalStudents,
    avgScores: {
      foundationScore: round1(sumF / totalStudents),
      majorScore: round1(sumM / totalStudents),
      publicAdminScore: round1(sumP / totalStudents),
      digitalSkillScore: round1(sumD / totalStudents),
      researchScore: round1(sumR / totalStudents),
      overallScore: round1(sumO / totalStudents),
    },
    byDepartment: Array.from(deptMap.values())
      .map((d) => ({
        departmentCode: d.departmentCode,
        departmentName: d.departmentName,
        studentCount: d.count,
        avgOverall: round1(d.sumO / d.count),
        foundation: round1(d.sumF / d.count),
        major: round1(d.sumM / d.count),
        publicAdmin: round1(d.sumP / d.count),
        digitalSkill: round1(d.sumD / d.count),
        research: round1(d.sumR / d.count),
      }))
      .sort((a, b) => a.departmentCode.localeCompare(b.departmentCode)),
  };
}

export interface AlertDistributionResult {
  total: number;
  bySeverity: Array<{ severity: AlertSeverity; label: string; count: number }>;
  byStatus: Array<{ status: AlertStatus; label: string; count: number }>;
}

export function computeAlertDistribution(
  alerts: Array<{ severity: AlertSeverity; status: AlertStatus }>
): AlertDistributionResult {
  const sevMap = new Map<AlertSeverity, number>();
  const stMap = new Map<AlertStatus, number>();

  for (const alert of alerts) {
    sevMap.set(alert.severity, (sevMap.get(alert.severity) ?? 0) + 1);
    stMap.set(alert.status, (stMap.get(alert.status) ?? 0) + 1);
  }

  return {
    total: alerts.length,
    bySeverity: ALERT_SEVERITIES.map((severity) => ({
      severity,
      label: ALERT_SEVERITY_LABELS[severity],
      count: sevMap.get(severity) ?? 0,
    })),
    byStatus: ALERT_STATUSES.map((status) => ({
      status,
      label: ALERT_STATUS_LABELS[status],
      count: stMap.get(status) ?? 0,
    })),
  };
}