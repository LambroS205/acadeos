import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  ReviewerAchievementsPortal,
  type ReviewerAchievementRow,
} from "@/components/academics/ReviewerAchievementsPortal";

export const dynamic = "force-dynamic";

export default async function StaffAchievementsPage() {
  const session = await requireRole(["STAFF"], {
    currentPath: "/staff/achievements",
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
          Duyệt NCKH, Giải thưởng & Chứng chỉ
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Kiểm duyệt minh chứng và ghi nhận điểm cộng cho trục NCKH & Hội nhập.
        </p>
      </div>
      <ReviewerAchievementsPortal achievements={items} />
    </div>
  );
}