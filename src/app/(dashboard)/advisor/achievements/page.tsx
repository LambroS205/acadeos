import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  ReviewerAchievementsPortal,
  type ReviewerAchievementRow,
} from "@/components/academics/ReviewerAchievementsPortal";

export const dynamic = "force-dynamic";

export default async function AdvisorAchievementsPage() {
  const session = await requireRole(["ADVISOR"], {
    currentPath: "/advisor/achievements",
  });

  const rows = await prisma.researchAchievement.findMany({
    where: { organizationId: session.organization.id },
    orderBy: [{ isVerified: "asc" }, { createdAt: "desc" }],
    include: { student: { select: { fullName: true, userCode: true } } },
  });

  const items: ReviewerAchievementRow[] = rows.map((r) => ({
    id: r.id,
    studentName: r.student.fullName,
    studentCode: r.student.userCode,
    type: r.type,
    title: r.title,
    level: r.level,
    bonusPoints: Number(r.bonusPoints),
    isVerified: r.isVerified,
    achievedAt: r.achievedAt ? r.achievedAt.toISOString() : null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Xác minh NCKH & Chứng chỉ (Cố vấn học tập)
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Phê duyệt minh chứng và tự động cập nhật Biểu đồ năng lực số sinh viên.
        </p>
      </div>
      <ReviewerAchievementsPortal achievements={items} />
    </div>
  );
}