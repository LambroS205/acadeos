import test from "node:test";
import assert from "node:assert/strict";
import {
  appendAdvisorNote,
  buildAlertIdempotencyKey,
  canTransitionAlertStatus,
  computeAlertDistribution,
  computeDepartmentCompetencyAnalytics,
  computeSlaAnalytics,
  evaluateStudentTermRisk,
  filterNewAlertsToCreate,
  formatAlertReasons,
  parseAlertReasonAndNotes,
  ScanEarlyWarningsSchema,
  shouldSendAlertEmail,
  UpdateAlertStatusSchema,
} from "../src/lib/alerts";
import { OrganizationSettingsSchema } from "../src/lib/tenant";

test("evaluateStudentTermRisk handles 0-credit freshman edge case safely without false CRITICAL", () => {
  const settings = OrganizationSettingsSchema.parse({});
  const fresh = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 0,
      cumulativeGradedCount: 0,
      currentGpa4: 0,
      currentGradedCount: 0,
      previousGpa4: null,
      failedCredits: 0,
      maxAbsencePct: 0,
    },
    settings
  );
  assert.equal(fresh.severity, null);
  assert.deepEqual(fresh.reasons, []);

  // Even with ungraded courses, high absence should still be flagged properly
  const ungradedAbsent = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 0,
      cumulativeGradedCount: 0,
      currentGpa4: 0,
      currentGradedCount: 0,
      previousGpa4: null,
      failedCredits: 0,
      maxAbsencePct: 22,
    },
    settings
  );
  assert.equal(ungradedAbsent.severity, "CRITICAL");
  assert.equal(
    ungradedAbsent.reasons.some((r) => r.includes("GPA tích lũy")),
    false
  );
});

test("evaluateStudentTermRisk accurately classifies LOW, MEDIUM, and CRITICAL boundaries", () => {
  const settings = OrganizationSettingsSchema.parse({});

  // LOW: absence 10% (exact boundary)
  const lowAbs = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 3.1,
      cumulativeGradedCount: 6,
      currentGpa4: 3.0,
      currentGradedCount: 3,
      previousGpa4: 3.1,
      failedCredits: 0,
      maxAbsencePct: 10,
    },
    settings
  );
  assert.equal(lowAbs.severity, "LOW");

  // LOW: GPA drop 0.3 (exact boundary)
  const lowDrop = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 3.0,
      cumulativeGradedCount: 6,
      currentGpa4: 2.7,
      currentGradedCount: 3,
      previousGpa4: 3.0,
      failedCredits: 0,
      maxAbsencePct: 0,
    },
    settings
  );
  assert.equal(lowDrop.severity, "LOW");

  // MEDIUM: failedCredits 6, absence 15%
  const medium = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 2.4,
      cumulativeGradedCount: 8,
      currentGpa4: 2.1,
      currentGradedCount: 4,
      previousGpa4: 2.7,
      failedCredits: 6,
      maxAbsencePct: 15,
    },
    settings
  );
  assert.equal(medium.severity, "MEDIUM");
  assert.ok(medium.reasons.length >= 3);

  // CRITICAL: cumulativeGpa4 < 2.0
  const criticalGpa = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 1.95,
      cumulativeGradedCount: 8,
      currentGpa4: 1.9,
      currentGradedCount: 4,
      previousGpa4: 2.0,
      failedCredits: 3,
      maxAbsencePct: 5,
    },
    settings
  );
  assert.equal(criticalGpa.severity, "CRITICAL");

  // CRITICAL: failedCredits >= 12
  const criticalCredits = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 2.1,
      cumulativeGradedCount: 10,
      currentGpa4: 2.0,
      currentGradedCount: 5,
      previousGpa4: 2.1,
      failedCredits: 12,
      maxAbsencePct: 5,
    },
    settings
  );
  assert.equal(criticalCredits.severity, "CRITICAL");

  // CRITICAL: absence > 20%
  const criticalAbs = evaluateStudentTermRisk(
    {
      cumulativeGpa4: 3.0,
      cumulativeGradedCount: 6,
      currentGpa4: 3.0,
      currentGradedCount: 3,
      previousGpa4: 3.0,
      failedCredits: 0,
      maxAbsencePct: 20.5,
    },
    settings
  );
  assert.equal(criticalAbs.severity, "CRITICAL");
});

test("Idempotency and email policy prevent duplicate alerts and LOW spam emails", () => {
  const key = buildAlertIdempotencyKey("stu-1", "term-1", "MEDIUM");
  assert.equal(key, "stu-1:term-1:MEDIUM");

  const existing = new Set([key]);
  const candidates = [
    { studentId: "stu-1", termId: "term-1", severity: "MEDIUM" as const },
    { studentId: "stu-1", termId: "term-1", severity: "CRITICAL" as const },
    { studentId: "stu-2", termId: "term-1", severity: "LOW" as const },
    { studentId: "stu-2", termId: "term-1", severity: "LOW" as const },
  ];

  const { toCreate, skippedCount } = filterNewAlertsToCreate(candidates, existing);
  assert.equal(toCreate.length, 2);
  assert.equal(skippedCount, 2);

  assert.equal(shouldSendAlertEmail("LOW", false), false);
  assert.equal(shouldSendAlertEmail("MEDIUM", false), true);
  assert.equal(shouldSendAlertEmail("CRITICAL", false), true);
  assert.equal(shouldSendAlertEmail("CRITICAL", true), false);
});

test("canTransitionAlertStatus enforces RBAC, valid transitions, and mandatory resolution note", () => {
  // Negative: STUDENT blocked
  assert.equal(
    canTransitionAlertStatus({
      from: "OPEN",
      to: "ACKNOWLEDGED",
      role: "STUDENT",
    }).ok,
    false
  );

  // Negative: SUPER_ADMIN blocked
  assert.equal(
    canTransitionAlertStatus({
      from: "OPEN",
      to: "ACKNOWLEDGED",
      role: "SUPER_ADMIN",
    }).ok,
    false
  );

  // Negative: RESOLVED is terminal
  assert.equal(
    canTransitionAlertStatus({
      from: "RESOLVED",
      to: "ACKNOWLEDGED",
      role: "ADVISOR",
    }).ok,
    false
  );

  // Negative: RESOLVED requires note >= 5 chars
  assert.equal(
    canTransitionAlertStatus({
      from: "OPEN",
      to: "RESOLVED",
      role: "ADVISOR",
      note: "ok",
    }).ok,
    false
  );

  // Positive: ADVISOR/STAFF/ORG_ADMIN allowed
  assert.equal(
    canTransitionAlertStatus({
      from: "OPEN",
      to: "ACKNOWLEDGED",
      role: "ADVISOR",
    }).ok,
    true
  );
  assert.equal(
    canTransitionAlertStatus({
      from: "ACKNOWLEDGED",
      to: "RESOLVED",
      role: "STAFF",
      note: "Đã tư vấn và lập kế hoạch học lại",
    }).ok,
    true
  );
  assert.equal(
    canTransitionAlertStatus({
      from: "OPEN",
      to: "RESOLVED",
      role: "ORG_ADMIN",
      note: "Hoàn tất xử lý cảnh báo",
    }).ok,
    true
  );
});

test("appendAdvisorNote and parseAlertReasonAndNotes preserve reasons and counseling history", () => {
  const base = formatAlertReasons(["GPA tích lũy 1.80 dưới ngưỡng 2.00/4.0.", "Nợ 6 tín chỉ."]);
  const dt = new Date("2026-12-31T09:30:00Z");
  const updated1 = appendAdvisorNote(base, "Đã liên hệ qua email.", "GV. Nguyễn Văn A", "ACKNOWLEDGED", dt);
  const updated2 = appendAdvisorNote(updated1, "Đã gặp trực tiếp và chốt kế hoạch.", "GV. Nguyễn Văn A", "RESOLVED", dt);

  const parsed = parseAlertReasonAndNotes(updated2);
  assert.equal(parsed.reasons.length, 2);
  assert.equal(parsed.advisorNotes.length, 2);
  assert.ok(parsed.advisorNotes[0].includes("Đã liên hệ qua email."));
  assert.ok(parsed.advisorNotes[1].includes("Đã xử lý"));
});

test("Zod schemas validate alert scan and status update inputs", () => {
  assert.equal(ScanEarlyWarningsSchema.safeParse({ termId: "" }).success, true);
  assert.equal(ScanEarlyWarningsSchema.safeParse({ termId: "not-a-uuid" }).success, false);

  assert.equal(
    UpdateAlertStatusSchema.safeParse({
      alertId: "11111111-1111-4111-8111-000000000001",
      nextStatus: "RESOLVED",
      note: "Đã hỗ trợ sinh viên",
    }).success,
    true
  );
  assert.equal(
    UpdateAlertStatusSchema.safeParse({
      alertId: "bad-id",
      nextStatus: "OPEN",
    }).success,
    false
  );
});

test("Executive dashboard analytics handle both empty data (no NaN) and real distributions", () => {
  const emptySla = computeSlaAnalytics([]);
  assert.equal(emptySla.total, 0);
  assert.equal(emptySla.onTimeRatePct, 100);
  assert.equal(Number.isNaN(emptySla.onTimeRatePct), false);

  const now = new Date("2026-12-31T12:00:00Z");
  const sla = computeSlaAnalytics(
    [
      {
        status: "ISSUED",
        dueAt: "2026-12-31T10:00:00Z",
        updatedAt: "2026-12-30T10:00:00Z",
        procedureCode: "GXN-SV",
        procedureName: "Giấy xác nhận SV",
      },
      {
        status: "IN_REVIEW",
        dueAt: "2026-12-30T10:00:00Z",
        updatedAt: "2026-12-30T08:00:00Z",
        procedureCode: "GXN-SV",
        procedureName: "Giấy xác nhận SV",
      },
      {
        status: "SUBMITTED",
        dueAt: "2026-12-31T15:00:00Z",
        updatedAt: "2026-12-31T11:00:00Z",
        procedureCode: "CT-BD",
        procedureName: "Cấp bảng điểm",
      },
    ],
    now
  );
  assert.equal(sla.total, 3);
  assert.equal(sla.completed, 1);
  assert.equal(sla.onTime, 2);
  assert.equal(sla.dueSoon, 1);
  assert.equal(sla.overdue, 1);
  assert.equal(sla.onTimeRatePct, 66.7);

  const emptyComp = computeDepartmentCompetencyAnalytics([]);
  assert.equal(emptyComp.totalStudents, 0);
  assert.equal(emptyComp.avgScores.overallScore, 0);
  assert.equal(Number.isNaN(emptyComp.avgScores.overallScore), false);

  const comp = computeDepartmentCompetencyAnalytics([
    {
      departmentCode: "HTTT",
      departmentName: "Hệ thống thông tin",
      foundationScore: 80,
      majorScore: 90,
      publicAdminScore: 70,
      digitalSkillScore: 90,
      researchScore: 60,
      overallScore: 78,
    },
    {
      departmentCode: "QLNN",
      departmentName: "Quản lý nhà nước",
      foundationScore: 70,
      majorScore: 80,
      publicAdminScore: 90,
      digitalSkillScore: 70,
      researchScore: 50,
      overallScore: 72,
    },
  ]);
  assert.equal(comp.totalStudents, 2);
  assert.equal(comp.avgScores.overallScore, 75);
  assert.equal(comp.byDepartment.length, 2);

  const dist = computeAlertDistribution([
    { severity: "LOW", status: "RESOLVED" },
    { severity: "MEDIUM", status: "OPEN" },
    { severity: "CRITICAL", status: "ACKNOWLEDGED" },
  ]);
  assert.equal(dist.total, 3);
  assert.equal(dist.bySeverity.find((i) => i.severity === "CRITICAL")?.count, 1);
  assert.equal(dist.byStatus.find((i) => i.status === "OPEN")?.count, 1);
});