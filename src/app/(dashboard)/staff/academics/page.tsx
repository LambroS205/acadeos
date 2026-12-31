import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  StaffAcademicsManager,
  type EnrollmentRow,
} from "@/components/academics/StaffAcademicsManager";

export const dynamic = "force-dynamic";

export default async function StaffAcademicsPage() {
  const session = await requireRole(["STAFF"], {
    currentPath: "/staff/academics",
  });
  const orgId = session.organization.id;

  const [enrollments, terms, students, courses] = await Promise.all([
    prisma.enrollment.findMany({
      where: { organizationId: orgId },
      orderBy: [{ updatedAt: "desc" }],
      take: 200,
      include: {
        term: { select: { code: true, name: true } },
        student: { select: { userCode: true, fullName: true } },
        course: { select: { code: true, name: true, credits: true, pillar: true } },
      },
    }),
    prisma.academicTerm.findMany({
      where: { organizationId: orgId },
      orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }],
      select: { id: true, code: true, name: true, isCurrent: true },
    }),
    prisma.profile.findMany({
      where: { organizationId: orgId, role: "STUDENT" },
      orderBy: { userCode: "asc" },
      select: { id: true, userCode: true, fullName: true },
    }),
    prisma.course.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, credits: true },
    }),
  ]);

  const rows: EnrollmentRow[] = enrollments.map((e) => ({
    id: e.id,
    termCode: e.term.code,
    termName: e.term.name,
    studentCode: e.student.userCode,
    studentName: e.student.fullName,
    courseCode: e.course.code,
    courseName: e.course.name,
    credits: e.course.credits,
    pillar: e.course.pillar,
    score10: e.score10 !== null ? Number(e.score10) : null,
    absencePct: Number(e.absencePct),
    isPassed: e.isPassed,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Học vụ & Nhập bảng điểm
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cập nhật điểm hệ 10, tỷ lệ chuyên cần và tự động đồng bộ Biểu đồ năng lực số cho sinh viên.
        </p>
      </div>
      <StaffAcademicsManager
        enrollments={rows}
        terms={terms.map((t) => ({ id: t.id, label: `${t.code} — ${t.name}${t.isCurrent ? " (Hiện tại)" : ""}`, isCurrent: t.isCurrent }))}
        students={students.map((s) => ({ id: s.id, code: s.userCode, label: `${s.userCode} — ${s.fullName}` }))}
        courses={courses.map((c) => ({ id: c.id, code: c.code, label: `[${c.code}] ${c.name} (${c.credits} TC)` }))}
      />
    </div>
  );
}