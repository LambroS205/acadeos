import test from "node:test";
import assert from "node:assert/strict";
import type { UserRole } from "@prisma/client";
import { canRoleAccessPath } from "../src/lib/auth-constants";
import {
  canTransitionStatus,
  validateEvidenceFileMeta,
} from "../src/lib/one-stop";
import { canTransitionAlertStatus } from "../src/lib/alerts";
import {
  buildTenantCssVariables,
  sanitizeHexColor,
} from "../src/lib/theme";

test("RBAC matrix strictly isolates all 5 roles across every portal route", () => {
  const routes: Array<{ path: string; allowed: UserRole }> = [
    { path: "/super-admin", allowed: "SUPER_ADMIN" },
    { path: "/super-admin/organizations", allowed: "SUPER_ADMIN" },
    { path: "/admin", allowed: "ORG_ADMIN" },
    { path: "/admin/settings", allowed: "ORG_ADMIN" },
    { path: "/staff", allowed: "STAFF" },
    { path: "/staff/requests", allowed: "STAFF" },
    { path: "/advisor", allowed: "ADVISOR" },
    { path: "/advisor/alerts", allowed: "ADVISOR" },
    { path: "/student", allowed: "STUDENT" },
    { path: "/student/alerts", allowed: "STUDENT" },
  ];
  const roles: UserRole[] = [
    "SUPER_ADMIN",
    "ORG_ADMIN",
    "STAFF",
    "ADVISOR",
    "STUDENT",
  ];

  for (const r of routes) {
    for (const role of roles) {
      assert.equal(
        canRoleAccessPath(role, r.path),
        role === r.allowed,
        `Expected canRoleAccessPath(${role}, ${r.path}) === ${role === r.allowed}`
      );
    }
  }
});

test("Evidence upload validation blocks oversize, empty, and dangerous MIME types", () => {
  const fiveMb = 5 * 1024 * 1024;
  assert.equal(
    validateEvidenceFileMeta({ size: fiveMb, type: "application/pdf", name: "ok.pdf" }).ok,
    true
  );
  assert.equal(
    validateEvidenceFileMeta({ size: fiveMb + 1, type: "application/pdf", name: "big.pdf" }).ok,
    false
  );
  assert.equal(
    validateEvidenceFileMeta({ size: 0, type: "application/pdf", name: "empty.pdf" }).ok,
    false
  );
  for (const badMime of [
    "application/x-msdownload",
    "text/html",
    "image/svg+xml",
    "application/javascript",
  ]) {
    assert.equal(
      validateEvidenceFileMeta({ size: 1024, type: badMime, name: "evil.bin" }).ok,
      false,
      `MIME ${badMime} must be rejected`
    );
  }
});

test("Vertical privilege escalation and bad state transitions are blocked in one-stop & alerts", () => {
  // One-stop: STUDENT cannot approve, reject, or issue
  assert.equal(
    canTransitionStatus({ from: "IN_REVIEW", to: "APPROVED", role: "STUDENT" }).ok,
    false
  );
  assert.equal(
    canTransitionStatus({ from: "APPROVED", to: "ISSUED", role: "STUDENT" }).ok,
    false
  );
  // One-stop: skipping DRAFT -> ISSUED is blocked even for STAFF/ORG_ADMIN
  assert.equal(
    canTransitionStatus({ from: "DRAFT", to: "ISSUED", role: "ORG_ADMIN" }).ok,
    false
  );
  // One-stop: ISSUED is immutable
  assert.equal(
    canTransitionStatus({ from: "ISSUED", to: "NEED_REVISION", role: "STAFF", note: "Sửa lại" }).ok,
    false
  );

  // Alerts: STUDENT cannot acknowledge or resolve
  assert.equal(
    canTransitionAlertStatus({ from: "OPEN", to: "ACKNOWLEDGED", role: "STUDENT" }).ok,
    false
  );
  assert.equal(
    canTransitionAlertStatus({ from: "OPEN", to: "RESOLVED", role: "STUDENT", note: "Tự đóng" }).ok,
    false
  );
  // Alerts: RESOLVED without meaningful note is blocked
  assert.equal(
    canTransitionAlertStatus({ from: "OPEN", to: "RESOLVED", role: "ADVISOR", note: "   " }).ok,
    false
  );
});

test("buildTenantCssVariables sanitizes CSS/XSS injection attempts safely", () => {
  assert.equal(
    sanitizeHexColor("red; background: url(javascript:alert(1))", "#1d4ed8"),
    "#1d4ed8"
  );
  assert.equal(
    sanitizeHexColor("#1d4ed8 !important", "#0f172a"),
    "#0f172a"
  );

  const vars = buildTenantCssVariables({
    primaryColor: "javascript:alert(1)",
    secondaryColor: "#abc",
  });
  assert.equal(vars["--brand-primary"], "#1d4ed8");
  assert.equal(vars["--brand-secondary"], "#aabbcc");
  for (const val of Object.values(vars)) {
    assert.match(val, /^#[0-9a-f]{6}$/);
  }
});