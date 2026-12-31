import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { UsersManager, type OrgUserRow } from "@/components/admin/UsersManager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/users",
  });
  const orgId = session.organization.id;

  const [profiles, departments, classes] = await Promise.all([
    prisma.profile.findMany({
      where: { organizationId: orgId },
      orderBy: [{ role: "asc" }, { userCode: "asc" }],
      include: {
        department: { select: { code: true } },
        academicClass: { select: { code: true } },
      },
    }),
    prisma.department.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.academicClass.findMany({
      where: { organizationId: orgId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, cohort: true },
    }),
  ]);

  const rows: OrgUserRow[] = profiles.map((p) => ({
    id: p.id,
    userCode: p.userCode,
    fullName: p.fullName,
    email: p.email,
    role: p.role,
    departmentId: p.departmentId,
    departmentCode: p.department?.code ?? null,
    classId: p.classId,
    classCode: p.academicClass?.code ?? null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Người dùng & Nhập sinh viên CSV
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Phân quyền tài khoản và nhập danh sách sinh viên hàng loạt trong phạm vi {session.organization.name}.
        </p>
      </div>
      <UsersManager
        users={rows}
        departments={departments.map((d) => ({ id: d.id, label: `${d.code} — ${d.name}` }))}
        classes={classes.map((c) => ({ id: c.id, label: `${c.code} (${c.cohort})` }))}
        sampleDeptCode={departments[0]?.code ?? "CNTT"}
        sampleClassCode={classes[0]?.code ?? "2305HTTA"}
        orgSlug={session.organization.slug}
      />
    </div>
  );
}