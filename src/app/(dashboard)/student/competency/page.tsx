import Link from "next/link";
import { ArrowRight, Briefcase, Radar } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { computeCompetencyScores } from "@/lib/competency";
import { CompetencyRadarChart } from "@/components/charts/CompetencyRadarChart";
import { PortfolioShareCard } from "@/components/competency/PortfolioShareCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function StudentCompetencyPage() {
  const session = await requireRole(["STUDENT"], {
    currentPath: "/student/competency",
  });
  const orgId = session.organization.id;
  const studentId = session.profile.id;

  const [enrollments, achievements, snapshots] = await Promise.all([
    prisma.enrollment.findMany({
      where: { organizationId: orgId, studentId },
      include: { course: { select: { pillar: true, credits: true } } },
    }),
    prisma.researchAchievement.findMany({
      where: { organizationId: orgId, studentId },
      select: { type: true, bonusPoints: true, isVerified: true },
    }),
    prisma.competencySnapshot.findMany({
      where: { organizationId: orgId, studentId },
      orderBy: { computedAt: "asc" },
      take: 10,
    }),
  ]);

  const liveScores = computeCompetencyScores(
    enrollments.map((e) => ({
      pillar: e.course.pillar,
      credits: e.course.credits,
      score10: e.score10 !== null ? Number(e.score10) : null,
      absencePct: Number(e.absencePct),
      isPassed: e.isPassed,
    })),
    achievements.map((a) => ({
      type: a.type,
      bonusPoints: Number(a.bonusPoints),
      isVerified: a.isVerified,
    })),
    session.organization.settings
  );

  const trend = snapshots.map((s) => ({
    dateLabel: `${s.computedAt.getDate()}/${s.computedAt.getMonth() + 1}`,
    overallScore: Number(s.overallScore),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Biểu đồ năng lực số 5 trục
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tổng hợp tự động từ bảng điểm học phần và thành tích NCKH đã xác minh (thang 0 – 100).
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/student/opportunities">
            <Briefcase className="size-4" />
            Xem gợi ý nghề nghiệp
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Radar className="size-5 text-primary" />
                Hồ sơ năng lực — {session.profile.fullName}
              </CardTitle>
              <CardDescription>
                MSSV: {session.profile.userCode} · {session.organization.name}
              </CardDescription>
            </div>
            <Badge variant="brand" className="px-3.5 py-1 text-sm">
              Điểm tổng hợp: {liveScores.overallScore.toFixed(1)} / 100
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <CompetencyRadarChart
            scores={liveScores}
            primaryColor={session.organization.branding.primaryColor}
            trend={trend}
          />
        </CardContent>
      </Card>

      <PortfolioShareCard
        initialToken={session.profile.portfolioToken}
        initialPublic={session.profile.isPortfolioPublic}
      />
    </div>
  );
}