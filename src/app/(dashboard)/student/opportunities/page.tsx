import Link from "next/link";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Radar,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { computeCompetencyScores } from "@/lib/competency";
import {
  computeOpportunityMatch,
  OPPORTUNITY_TYPE_LABELS,
} from "@/lib/academics";
import { PILLAR_LABELS } from "@/lib/admin-schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateVi } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StudentOpportunitiesPage() {
  const session = await requireRole(["STUDENT"], {
    currentPath: "/student/opportunities",
  });
  const orgId = session.organization.id;
  const studentId = session.profile.id;

  const [enrollments, achievements, opportunities] = await Promise.all([
    prisma.enrollment.findMany({
      where: { organizationId: orgId, studentId },
      include: { course: { select: { pillar: true, credits: true } } },
    }),
    prisma.researchAchievement.findMany({
      where: { organizationId: orgId, studentId },
      select: { type: true, bonusPoints: true, isVerified: true },
    }),
    prisma.careerOpportunity.findMany({
      where: { organizationId: orgId, isActive: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const scores = computeCompetencyScores(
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

  const ranked = opportunities
    .map((opp) => {
      const minScore = Number(opp.minScore);
      const match = computeOpportunityMatch(scores, {
        targetPillar: opp.targetPillar,
        minScore,
      });
      return { ...opp, minScore, match };
    })
    .sort((a, b) => b.match.matchPct - a.match.matchPct);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Gợi ý Cơ hội nghề nghiệp & Thực tập
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Độ phù hợp (Match %) được tính tự động dựa trên Biểu đồ năng lực số 5 trục hiện tại của bạn.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/student/competency">
            <Radar className="size-4" />
            Xem Biểu đồ năng lực ({scores.overallScore.toFixed(1)}đ)
          </Link>
        </Button>
      </div>

      {ranked.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Hiện chưa có cơ hội thực tập / việc làm nào đang mở trong tổ chức của bạn.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ranked.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">
                      {OPPORTUNITY_TYPE_LABELS[item.type]}
                    </Badge>
                    <Badge variant={item.match.isQualified ? "success" : "warning"}>
                      {item.match.isQualified ? (
                        <>
                          <CheckCircle2 className="size-3" /> Đủ điều kiện
                        </>
                      ) : (
                        `Cần ${item.minScore}đ (${item.match.pillarScore.toFixed(0)}đ)`
                      )}
                    </Badge>
                  </div>
                  <Badge variant="brand" className="text-xs font-bold">
                    Phù hợp {item.match.matchPct}%
                  </Badge>
                </div>

                <CardTitle className="mt-2 text-lg">{item.title}</CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="size-3.5" />
                    {item.companyName}
                  </span>
                  {item.location ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" />
                      {item.location}
                    </span>
                  ) : null}
                  {item.deadline ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5" />
                      Hạn {formatDateVi(item.deadline)}
                    </span>
                  ) : null}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="rounded-lg border border-border bg-slate-50/70 px-3 py-2 text-xs">
                  Trục ưu tiên:{" "}
                  <strong className="text-foreground">
                    {PILLAR_LABELS[item.targetPillar]}
                  </strong>{" "}
                  (Yêu cầu ≥ {item.minScore}đ · Bạn đạt{" "}
                  <strong className="text-primary">
                    {item.match.pillarScore.toFixed(1)}đ
                  </strong>
                  )
                </div>

                {item.description ? (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                ) : null}

                {item.applyUrl ? (
                  <Button asChild size="sm">
                    <a href={item.applyUrl} target="_blank" rel="noreferrer">
                      <Briefcase className="size-3.5" />
                      Ứng tuyển ngay
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}