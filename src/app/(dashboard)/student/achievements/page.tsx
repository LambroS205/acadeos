import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import {
  StudentAchievementsPortal,
  type StudentAchievementRow,
} from "@/components/academics/StudentAchievementsPortal";

export const dynamic = "force-dynamic";

export default async function StudentAchievementsPage() {
  const session = await requireRole(["STUDENT"], {
    currentPath: "/student/achievements",
  });

  const rows = await prisma.researchAchievement.findMany({
    where: {
      organizationId: session.organization.id,
      studentId: session.profile.id,
    },
    orderBy: { createdAt: "desc" },
  });

  const items: StudentAchievementRow[] = rows.map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    level: r.level,
    bonusPoints: Number(r.bonusPoints),
    isVerified: r.isVerified,
    achievedAt: r.achievedAt ? r.achievedAt.toISOString() : null,
    evidenceUrl: r.evidenceUrl,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          NCKH, Chứng chỉ & Thực tập
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Kê khai minh chứng để tích lũy điểm trục Nghiên cứu khoa học & Hội nhập.
        </p>
      </div>
      <StudentAchievementsPortal
        achievements={items}
        maxUploadMb={session.organization.settings.maxUploadMb}
      />
    </div>
  );
}