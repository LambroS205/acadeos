import test from "node:test";
import assert from "node:assert/strict";
import {
  computeAcademicSummary,
  computeOpportunityMatch,
  parseGradesCsv,
  UpsertEnrollmentSchema,
} from "../src/lib/academics";
import { computeCompetencyScores } from "../src/lib/competency";
import { OrganizationSettingsSchema } from "../src/lib/tenant";

test("computeAcademicSummary handles 0 credits safely without NaN or Infinity", () => {
  const empty = computeAcademicSummary([]);
  assert.equal(empty.gpa10, 0);
  assert.equal(empty.gpa4, 0);
  assert.equal(empty.earnedCredits, 0);
  assert.equal(Number.isNaN(empty.gpa4), false);

  const sample = computeAcademicSummary([
    { credits: 3, score10: 8.5, absencePct: 0, isPassed: true }, // GPA4 = 4.0
    { credits: 3, score10: 7.0, absencePct: 12, isPassed: true }, // GPA4 = 3.0
    { credits: 2, score10: 3.0, absencePct: 25, isPassed: false }, // GPA4 = 0.0
  ]);
  assert.equal(sample.earnedCredits, 6);
  assert.equal(sample.failedCredits, 2);
  assert.equal(sample.maxAbsencePct, 25);
  assert.equal(sample.gpa4, 2.63);
});

test("Verified research achievement increases RESEARCH_INTEGRATION axis and overall competency", () => {
  const settings = OrganizationSettingsSchema.parse({});
  const enrollments = [
    { pillar: "FOUNDATION" as const, credits: 3, score10: 8.0, absencePct: 0, isPassed: true },
    { pillar: "MAJOR" as const, credits: 3, score10: 8.5, absencePct: 0, isPassed: true },
    { pillar: "PUBLIC_ADMIN" as const, credits: 3, score10: 7.5, absencePct: 0, isPassed: true },
    { pillar: "DIGITAL_SKILL" as const, credits: 3, score10: 9.0, absencePct: 0, isPassed: true },
    { pillar: "RESEARCH_INTEGRATION" as const, credits: 2, score10: 8.0, absencePct: 0, isPassed: true },
  ];

  const before = computeCompetencyScores(enrollments, [], settings);
  const after = computeCompetencyScores(
    enrollments,
    [{ type: "PAPER_OR_PROJECT", bonusPoints: 25, isVerified: true }],
    settings
  );

  assert.ok(after.researchScore > before.researchScore);
  assert.ok(after.overallScore > before.overallScore);
  assert.ok(after.researchScore <= 100 && after.overallScore <= 100);
});

test("computeOpportunityMatch calculates qualified status and Match % within [0, 100]", () => {
  const scores = {
    foundationScore: 80,
    majorScore: 85,
    publicAdminScore: 75,
    digitalSkillScore: 90,
    researchScore: 60,
    overallScore: 78,
  };

  const strong = computeOpportunityMatch(scores, {
    targetPillar: "DIGITAL_SKILL",
    minScore: 70,
  });
  assert.equal(strong.isQualified, true);
  assert.ok(strong.matchPct >= 90 && strong.matchPct <= 100);

  const weak = computeOpportunityMatch(scores, {
    targetPillar: "RESEARCH_INTEGRATION",
    minScore: 85,
  });
  assert.equal(weak.isQualified, false);
  assert.ok(weak.matchPct < strong.matchPct);
});

test("parseGradesCsv validates score [0,10], absence [0,100], and required headers", () => {
  const csv = [
    "student_code,course_code,score_10,absence_pct",
    "2305HTTT001,CS101,8.5,0",
    "2305HTTT001,IS301,11.5,0",
    "2305HTTT001,PA201,7.5,120",
  ].join("\n");

  const parsed = parseGradesCsv(csv);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.errors.length, 2);

  const badScore = UpsertEnrollmentSchema.safeParse({
    termId: "11111111-1111-4111-8111-000000000001",
    courseId: "11111111-1111-4111-8111-000000000002",
    studentId: "11111111-1111-4111-8111-000000000003",
    score10: -1,
    absencePct: 0,
  });
  assert.equal(badScore.success, false);
});