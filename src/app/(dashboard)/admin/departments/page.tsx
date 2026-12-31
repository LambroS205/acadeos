import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  DepartmentsManager,
  type DepartmentRow,
} from "@/components/admin/DepartmentsManager";

export const dynamic = "force-dynamic";

export default async function AdminDepartmentsPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/departments",
  });

  const rows = await prisma.department.findMany({
    where: { organizationId: session.organization.id },
    orderBy: { code: "asc" },
    include: {
      _count: {
        select: { academicClasses: true, courses: true, profiles: true },
      },
    },
  });

  const data: DepartmentRow[] = rows.map((d) => ({
    id: d.id,
    code: d.code,
    name: d.name,
    classesCount: d._count.academicClasses,
    coursesCount: d._count.courses,
    usersCount: d._count.profiles,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Khoa & Đơn vị đào tạo
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cơ cấu khoa, viện trực thuộc {session.organization.name}.
        </p>
      </div>
      <DepartmentsManager departments={data} />
    </div>
  );
}