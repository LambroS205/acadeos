import test from "node:test";
import assert from "node:assert/strict";
import {
  LoginInputSchema,
  canRoleAccessPath,
  getRoleHomePath,
  isSafeNextPath,
  resolvePostLoginRedirect,
} from "../src/lib/auth-constants";
import {
  buildTenantCssVariables,
  getContrastForeground,
  sanitizeHexColor,
} from "../src/lib/theme";
import {
  computeCompetencyScores,
  evaluateEarlyWarning,
} from "../src/lib/competency";
import { OrganizationSettingsSchema } from "../src/lib/tenant";

test("getRoleHomePath maps all 5 roles to exact portals", () => {
  assert.equal(getRoleHomePath("STUDENT"), "/student");
  assert.equal(getRoleHomePath("ADVISOR"), "/advisor");
  assert.equal(getRoleHomePath("STAFF"), "/staff");
  assert.equal(getRoleHomePath("ORG_ADMIN"), "/admin");
  assert.equal(getRoleHomePath("SUPER_ADMIN"), "/super-admin");
});

test("canRoleAccessPath strictly blocks cross-portal access", () => {
  assert.equal(canRoleAccessPath("STUDENT", "/student"), true);
  assert.equal(canRoleAccessPath("STUDENT", "/student/requests"), true);
  assert.equal(canRoleAccessPath("STUDENT", "/staff"), false);
  assert.equal(canRoleAccessPath("STUDENT", "/admin"), false);
  assert.equal(canRoleAccessPath("STUDENT", "/advisor"), false);
  assert.equal(canRoleAccessPath("STUDENT", "/super-admin"), false);

  assert.equal(canRoleAccessPath("ORG_ADMIN", "/admin"), true);
  assert.equal(canRoleAccessPath("ORG_ADMIN", "/super-admin"), false);
  assert.equal(canRoleAccessPath("SUPER_ADMIN", "/super-admin"), true);
  assert.equal(canRoleAccessPath("SUPER_ADMIN", "/admin"), false);
});

test("isSafeNextPath and resolvePostLoginRedirect prevent open redirects and privilege escalation", () => {
  assert.equal(isSafeNextPath("//evil.com"), false);
  assert.equal(isSafeNextPath("https://evil.com/student"), false);
  assert.equal(isSafeNextPath("/login"), false);
  assert.equal(isSafeNextPath("/unauthorized"), false);
  assert.equal(isSafeNextPath("/student/requests"), true);

  // Student attempting to redirect to /admin via ?next=/admin is routed to /student
  assert.equal(resolvePostLoginRedirect("STUDENT", "/admin"), "/student");
  assert.equal(resolvePostLoginRedirect("STUDENT", "//evil.com"), "/student");
  assert.equal(
    resolvePostLoginRedirect("STUDENT", "/student/requests"),
    "/student/requests"
  );
  assert.equal(resolvePostLoginRedirect("STAFF", "/staff/queue"), "/staff/queue");
  assert.equal(resolvePostLoginRedirect("STAFF", "/super-admin"), "/staff");
});

test("LoginInputSchema validates email, password, and orgSlug", () => {
  const valid = LoginInputSchema.safeParse({
    email: "student@apag.edu.vn",
    password: "Password@123",
    orgSlug: "apag",
  });
  assert.equal(valid.success, true);

  const badEmail = LoginInputSchema.safeParse({
    email: "not-an-email",
    password: "Password@123",
  });
  assert.equal(badEmail.success, false);

  const shortPass = LoginInputSchema.safeParse({
    email: "student@apag.edu.vn",
    password: "123",
  });
  assert.equal(shortPass.success, false);

  const badSlug = LoginInputSchema.safeParse({
    email: "student@apag.edu.vn",
    password: "Password@123",
    orgSlug: "../etc/passwd",
  });
  assert.equal(badSlug.success, false);
});

test("White-Label theme builder sanitizes CSS values and produces distinct tenant tokens", () => {
  assert.equal(sanitizeHexColor("red; background:url(x)", "#1d4ed8"), "#1d4ed8");
  assert.equal(sanitizeHexColor("#047857", "#1d4ed8"), "#047857");
  assert.equal(sanitizeHexColor("#abc", "#1d4ed8"), "#aabbcc");

  assert.equal(getContrastForeground("#1d4ed8"), "#ffffff");
  assert.equal(getContrastForeground("#047857"), "#ffffff");
  assert.equal(getContrastForeground("#f8fafc"), "#0f172a");

  const apagVars = buildTenantCssVariables({
    primaryColor: "#1d4ed8",
    secondaryColor: "#0f172a",
  });
  const demoVars = buildTenantCssVariables({
    primaryColor: "#047857",
    secondaryColor: "#064e3b",
  });
  assert.equal(apagVars["--brand-primary"], "#1d4ed8");
  assert.equal(demoVars["--brand-primary"], "#047857");
  assert.notEqual(apagVars["--brand-primary-soft"], demoVars["--brand-primary-soft"]);
});

test("computeCompetencyScores and evaluateEarlyWarning handle 0-credit edge case safely", () => {
  const settings = OrganizationSettingsSchema.parse({});
  const empty = computeCompetencyScores([], [], settings);
  assert.equal(Number.isNaN(empty.overallScore), false);
  assert.equal(empty.overallScore, 0);

  const warn = evaluateEarlyWarning(
    {
      currentGpa4: 1.8,
      previousGpa4: 2.5,
      cumulativeGpa4: 1.9,
      failedCredits: 12,
      maxAbsencePct: 22,
    },
    settings
  );
  assert.equal(warn.severity, "CRITICAL");
  assert.ok(warn.reasons.length >= 3);
});