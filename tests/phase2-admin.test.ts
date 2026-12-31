import test from "node:test";
import assert from "node:assert/strict";
import {
  AcademicTermInputSchema,
  CourseInputSchema,
  CreateOrgUserSchema,
  CreateOrganizationSchema,
  parseStudentsCsv,
} from "../src/lib/admin-schemas";

test("CreateOrganizationSchema validates slug and hex colors strictly", () => {
  const valid = CreateOrganizationSchema.safeParse({
    slug: "hutech-demo",
    name: "Trường Đại học Công nghệ Demo",
    shortName: "HUTECH",
    governingBody: "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
    institutionName: "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ DEMO",
    primaryColor: "#0284c7",
    secondaryColor: "#0f172a",
    defaultSlaHours: 36,
  });
  assert.equal(valid.success, true);

  const badSlug = CreateOrganizationSchema.safeParse({
    slug: "Bad Slug/..",
    name: "Test Org",
    shortName: "TST",
    governingBody: "BO",
    institutionName: "TEST",
    primaryColor: "#0284c7",
    secondaryColor: "#0f172a",
  });
  assert.equal(badSlug.success, false);

  const badColor = CreateOrganizationSchema.safeParse({
    slug: "good-slug",
    name: "Test Org",
    shortName: "TST",
    governingBody: "BO",
    institutionName: "TEST",
    primaryColor: "javascript:alert(1)",
    secondaryColor: "#0f172a",
  });
  assert.equal(badColor.success, false);
});

test("AcademicTermInputSchema enforces endDate > startDate", () => {
  const ok = AcademicTermInputSchema.safeParse({
    code: "2026-2027-HK2",
    name: "Học kỳ 2 năm học 2026 - 2027",
    startDate: "2027-02-01",
    endDate: "2027-06-15",
    isCurrent: true,
  });
  assert.equal(ok.success, true);

  const invalidRange = AcademicTermInputSchema.safeParse({
    code: "2026-2027-HK2",
    name: "Học kỳ lỗi",
    startDate: "2027-06-15",
    endDate: "2027-02-01",
    isCurrent: false,
  });
  assert.equal(invalidRange.success, false);
});

test("CreateOrgUserSchema blocks ORG_ADMIN from assigning SUPER_ADMIN role", () => {
  const escalation = CreateOrgUserSchema.safeParse({
    email: "evil@apag.edu.vn",
    fullName: "Kẻ tấn công",
    userCode: "EVIL01",
    role: "SUPER_ADMIN",
    password: "Password@123",
  });
  assert.equal(escalation.success, false);

  const allowed = CreateOrgUserSchema.safeParse({
    email: "new.student@apag.edu.vn",
    fullName: "Nguyễn Minh Anh",
    userCode: "2305HTTT099",
    role: "STUDENT",
    password: "Password@123",
  });
  assert.equal(allowed.success, true);
});

test("CourseInputSchema validates 5 competency pillars and credit range", () => {
  const valid = CourseInputSchema.safeParse({
    code: "IS302",
    name: "An toàn hệ thống thông tin",
    credits: 3,
    departmentId: "11111111-1111-4111-8111-000000000001",
    pillar: "DIGITAL_SKILL",
  });
  assert.equal(valid.success, true);

  const badPillar = CourseInputSchema.safeParse({
    code: "IS302",
    name: "An toàn hệ thống thông tin",
    credits: 3,
    departmentId: "11111111-1111-4111-8111-000000000001",
    pillar: "UNKNOWN_PILLAR",
  });
  assert.equal(badPillar.success, false);
});

test("parseStudentsCsv parses valid UTF-8 rows, handles BOM, duplicates, and row errors", () => {
  const csv = [
    "\uFEFFuser_code,full_name,email,department_code,class_code",
    '2305HTTT010,"Nguyễn Thị, Hoa",hoa@apag.edu.vn,KHLNNTH,2305HTTA',
    "2305HTTT011,Trần Văn Nam,nam@apag.edu.vn,KHLNNTH,2305HTTA",
    "2305HTTT012,Trùng Email,nam@apag.edu.vn,KHLNNTH,2305HTTA",
    "2305HTTT013,Sai Email,not-an-email,KHLNNTH,2305HTTA",
  ].join("\n");

  const result = parseStudentsCsv(csv);
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[0].data.fullName, "Nguyễn Thị, Hoa");
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0].message, /trùng lặp/i);
});

test("parseStudentsCsv rejects missing headers and excessive row counts", () => {
  const missingHeader = parseStudentsCsv("id,name\n1,A");
  assert.equal(missingHeader.rows.length, 0);
  assert.equal(missingHeader.errors.length, 1);

  const tooMany = parseStudentsCsv(
    ["user_code,full_name,email", "S1,A,a@a.vn", "S2,B,b@a.vn", "S3,C,c@a.vn"].join("\n"),
    2
  );
  assert.equal(tooMany.rows.length, 0);
  assert.match(tooMany.errors[0].message, /Vượt quá giới hạn/);
});