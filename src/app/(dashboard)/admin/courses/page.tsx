import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { CoursesManager, type CourseRow } from "@/components/admin/CoursesManager";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/courses",
  });
  const orgId = session.organization.id;

  const [courses, departments] = await Promise.all([
    prisma.course.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      include: { department: { select: { code: true } } },
    }),
    prisma.department.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
  ]);

  const rows: CourseRow[] = courses.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    credits: c.credits,
    departmentId: c.departmentId,
    departmentCode: c.department?.code ?? "—",
    pillar: c.pillar,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Học phần & Ánh xạ 5 trục năng lực
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Danh mục học phần chuẩn hóa cho {session.organization.name}.
        </p>
      </div>
      <CoursesManager
        courses={rows}
        departments={departments.map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }))}
      />
    </div>
  );
}