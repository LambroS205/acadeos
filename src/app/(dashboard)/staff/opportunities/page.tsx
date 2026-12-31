import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  StaffOpportunitiesManager,
  type ManagedOpportunityRow,
} from "@/components/academics/StaffOpportunitiesManager";

export const dynamic = "force-dynamic";

export default async function StaffOpportunitiesPage() {
  const session = await requireRole(["STAFF"], {
    currentPath: "/staff/opportunities",
  });

  const rows = await prisma.careerOpportunity.findMany({
    where: { organizationId: session.organization.id },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  const data: ManagedOpportunityRow[] = rows.map((o) => ({
    id: o.id,
    title: o.title,
    companyName: o.companyName,
    type: o.type,
    targetPillar: o.targetPillar,
    minScore: Number(o.minScore),
    location: o.location,
    applyUrl: o.applyUrl,
    description: o.description,
    deadline: o.deadline ? o.deadline.toISOString().slice(0, 10) : null,
    isActive: o.isActive,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Quản lý Cơ hội nghề nghiệp & Thực tập
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Kết nối trực tiếp cơ hội nghề nghiệp với Biểu đồ năng lực số 5 trục của sinh viên.
        </p>
      </div>
      <StaffOpportunitiesManager opportunities={data} />
    </div>
  );
}