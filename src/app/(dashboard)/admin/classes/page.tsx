import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ClassesManager, type ClassRow } from "@/components/admin/ClassesManager";

export const dynamic = "force-dynamic";

export default async function AdminClassesPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/classes",
  });
  const orgId = session.organization.id;

  const [classes, departments, advisors] = await Promise.all([
    prisma.academicClass.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      include: {
        department: { select: { code: true, name: true } },
        advisor: { select: { fullName: true } },
        _count: { select: { students: true } },
      },
    }),
    prisma.department.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.profile.findMany({
      where: { organizationId: orgId, role: "ADVISOR" },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, userCode: true },
    }),
  ]);

  const rows: ClassRow[] = classes.map((c) => ({
    id: c.id,
    code: c.code,
    cohort: c.cohort,
    departmentId: c.departmentId,
    departmentCode: c.department.code,
    departmentName: c.department.name,
    advisorId: c.advisorId,
    advisorName: c.advisor?.fullName ?? null,
    studentsCount: c._count.students,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Lớp hành chính & Cố vấn học tập
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tổ chức danh sách lớp sinh viên và phân công cố vấn học tập tại {session.organization.name}.
        </p>
      </div>
      <ClassesManager
        classes={rows}
        departments={departments.map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }))}
        advisors={advisors.map((a) => ({ id: a.id, label: `${a.fullName} (${a.userCode})` }))}
      />
    </div>
  );
}