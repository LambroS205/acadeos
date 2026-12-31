import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  ProceduresManager,
  type ManagedProcedureRow,
} from "@/components/onestop/ProceduresManager";

export const dynamic = "force-dynamic";

export default async function AdminProceduresPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/procedures",
  });

  const rows = await prisma.procedureTemplate.findMany({
    where: { organizationId: session.organization.id },
    orderBy: { code: "asc" },
  });

  const data: ManagedProcedureRow[] = rows.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    description: p.description,
    slaHours: p.slaHours,
    requiresAdvisor: p.requiresAdvisor,
    feeAmount: Number(p.feeAmount),
    isActive: p.isActive,
    formSchemaJson:
      p.formSchema && Object.keys(p.formSchema as object).length > 0
        ? JSON.stringify(p.formSchema, null, 2)
        : "",
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản trị Danh mục Thủ tục Một cửa
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Thiết lập biểu mẫu động, hạn SLA và lệ phí VietQR cho {session.organization.name}.
        </p>
      </div>
      <ProceduresManager
        procedures={data}
        defaultSlaHours={session.organization.settings.defaultSlaHours}
      />
    </div>
  );
}