import test from "node:test";
import assert from "node:assert/strict";
import {
  ProcedureTemplateInputSchema,
  canTransitionStatus,
  computeSlaStatus,
  parseProcedureFormSchema,
  validateEvidenceFileMeta,
} from "../src/lib/one-stop";

test("One-stop state machine enforces valid transitions and blocks state skipping", () => {
  assert.equal(
    canTransitionStatus({ from: "DRAFT", to: "SUBMITTED", role: "STUDENT" }).ok,
    true
  );
  assert.equal(
    canTransitionStatus({ from: "DRAFT", to: "SUBMITTED", role: "STAFF" }).ok,
    false
  );
  assert.equal(
    canTransitionStatus({ from: "DRAFT", to: "APPROVED", role: "STAFF" }).ok,
    false
  );
  assert.equal(
    canTransitionStatus({ from: "SUBMITTED", to: "ISSUED", role: "STAFF" }).ok,
    false
  );
  assert.equal(
    canTransitionStatus({ from: "SUBMITTED", to: "IN_REVIEW", role: "STAFF" }).ok,
    true
  );
  assert.equal(
    canTransitionStatus({ from: "SUBMITTED", to: "IN_REVIEW", role: "STUDENT" }).ok,
    false
  );
});

test("NEED_REVISION and REJECTED require a mandatory reason note", () => {
  const noReasonRev = canTransitionStatus({
    from: "IN_REVIEW",
    to: "NEED_REVISION",
    role: "STAFF",
    note: "",
  });
  assert.equal(noReasonRev.ok, false);

  const validRev = canTransitionStatus({
    from: "IN_REVIEW",
    to: "NEED_REVISION",
    role: "ADVISOR",
    note: "Thiếu bản sao thẻ sinh viên rõ nét.",
  });
  assert.equal(validRev.ok, true);

  const noReasonReject = canTransitionStatus({
    from: "IN_REVIEW",
    to: "REJECTED",
    role: "STAFF",
    note: "abc",
  });
  assert.equal(noReasonReject.ok, false);

  const advisorApprove = canTransitionStatus({
    from: "IN_REVIEW",
    to: "APPROVED",
    role: "ADVISOR",
  });
  assert.equal(advisorApprove.ok, false);

  const staffApprove = canTransitionStatus({
    from: "IN_REVIEW",
    to: "APPROVED",
    role: "STAFF",
  });
  assert.equal(staffApprove.ok, true);
});

test("ISSUED and REJECTED requests are strictly immutable", () => {
  assert.equal(
    canTransitionStatus({ from: "ISSUED", to: "IN_REVIEW", role: "ORG_ADMIN" }).ok,
    false
  );
  assert.equal(
    canTransitionStatus({ from: "REJECTED", to: "SUBMITTED", role: "STUDENT" }).ok,
    false
  );
});

test("computeSlaStatus classifies ON_TIME, DUE_SOON, OVERDUE, and COMPLETED accurately", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  assert.equal(
    computeSlaStatus(new Date("2027-01-12T12:00:00Z"), "IN_REVIEW", now).state,
    "ON_TIME"
  );
  assert.equal(
    computeSlaStatus(new Date("2027-01-10T15:00:00Z"), "IN_REVIEW", now).state,
    "DUE_SOON"
  );
  assert.equal(
    computeSlaStatus(new Date("2027-01-10T09:00:00Z"), "SUBMITTED", now).state,
    "OVERDUE"
  );
  assert.equal(
    computeSlaStatus(new Date("2027-01-01T00:00:00Z"), "ISSUED", now).state,
    "COMPLETED"
  );
});

test("validateEvidenceFileMeta enforces 5MB limit and allowed MIME types", () => {
  assert.equal(
    validateEvidenceFileMeta({
      size: 1024 * 1024,
      type: "application/pdf",
      name: "minh-chung.pdf",
      maxMb: 5,
    }).ok,
    true
  );

  assert.equal(
    validateEvidenceFileMeta({
      size: 6 * 1024 * 1024,
      type: "application/pdf",
      name: "too-big.pdf",
      maxMb: 5,
    }).ok,
    false
  );

  assert.equal(
    validateEvidenceFileMeta({
      size: 1024,
      type: "application/x-msdownload",
      name: "malware.exe",
      maxMb: 5,
    }).ok,
    false
  );
});

test("parseProcedureFormSchema and ProcedureTemplateInputSchema handle defaults and validation", () => {
  const defaults = parseProcedureFormSchema({});
  assert.ok(defaults.length >= 2);
  assert.equal(defaults[0].name, "reason");

  const custom = parseProcedureFormSchema({
    fields: [
      { name: "semester", label: "Học kỳ", type: "text", required: true },
    ],
  });
  assert.equal(custom.length, 1);
  assert.equal(custom[0].name, "semester");

  const badFee = ProcedureTemplateInputSchema.safeParse({
    code: "TEST",
    name: "Thủ tục lỗi",
    slaHours: 24,
    feeAmount: -5000,
  });
  assert.equal(badFee.success, false);
});