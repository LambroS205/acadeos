import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { TermsManager, type TermRow } from "@/components/admin/TermsManager";

export const dynamic = "force-dynamic";

export default async function AdminTermsPage() {
  const session = await requireRole(["ORG_ADMIN"], {
    currentPath: "/admin/terms",
  });

  const terms = await prisma.academicTerm.findMany({
    where: { organizationId: session.organization.id },
    orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }],
  });

  const rows: TermRow[] = terms.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    startDate: t.startDate.toISOString().slice(0, 10),
    endDate: t.endDate.toISOString().slice(0, 10),
    isCurrent: t.isCurrent,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Học kỳ đào tạo
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Thiết lập khung thời gian học kỳ và học kỳ hiện hành cho {session.organization.name}.
        </p>
      </div>
      <TermsManager terms={rows} />
    </div>
  );
}