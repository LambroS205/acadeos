import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, GraduationCap, Radar } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { computeCompetencyScores } from "@/lib/competency";
import { ACHIEVEMENT_TYPE_LABELS, computeAcademicSummary } from "@/lib/academics";
import { CompetencyRadarChart } from "@/components/charts/CompetencyRadarChart";
import { StatCard } from "@/components/dashboard/StatCard";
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

export default async function AdvisorStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole(["ADVISOR", "STAFF", "ORG_ADMIN"], {
    currentPath: "/advisor",
  });
  const { id: studentId } = await params;
  const orgId = session.organization.id;

  const student = await prisma.profile.findFirst({
    where: { id: studentId, organizationId: orgId, role: "STUDENT" },
    include: {
      department: { select: { name: true } },
      academicClass: { select: { code: true, cohort: true } },
    },
  });

  if (!student) notFound();

  const [enrollments, achievements, snapshots] = await Promise.all([
    prisma.enrollment.findMany({
      where: { organizationId: orgId, studentId: student.id },
      include: { course: { select: { pillar: true, credits: true } } },
    }),
    prisma.researchAchievement.findMany({
      where: { organizationId: orgId, studentId: student.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.competencySnapshot.findMany({
      where: { organizationId: orgId, studentId: student.id },
      orderBy: { computedAt: "asc" },
      take: 10,
    }),
  ]);

  const summary = computeAcademicSummary(
    enrollments.map((e) => ({
      credits: e.course.credits,
      score10: e.score10 !== null ? Number(e.score10) : null,
      absencePct: Number(e.absencePct),
      isPassed: e.isPassed,
    }))
  );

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
            <Link href="/advisor">
              <ArrowLeft className="size-4" />
              Quay lại Cổng Cố vấn
            </Link>
          </Button>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Hồ sơ năng lực — {student.fullName}
          </h2>
          <p className="text-sm text-muted-foreground">
            MSSV: <span className="font-mono font-semibold">{student.userCode}</span>
            {student.academicClass ? ` · Lớp ${student.academicClass.code}` : ""}
            {student.department ? ` · ${student.department.name}` : ""}
          </p>
        </div>
        <Badge variant="brand" className="px-3 py-1 text-sm">
          Tổng hợp: {scores.overallScore.toFixed(1)} / 100
        </Badge>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="GPA tích lũy"
          value={summary.gpa4.toFixed(2)}
          hint={`Hệ 10: ${summary.gpa10.toFixed(2)}`}
          icon={<GraduationCap className="size-5" />}
        />
        <StatCard
          label="Tín chỉ tích lũy"
          value={`${summary.earnedCredits} TC`}
          hint={`Nợ ${summary.failedCredits} TC · Vắng max ${summary.maxAbsencePct}%`}
          icon={<Radar className="size-5" />}
        />
        <StatCard
          label="NCKH đã xác minh"
          value={achievements.filter((a) => a.isVerified).length}
          hint={`Tổng ${achievements.length} mục đã đăng ký`}
          icon={<Award className="size-5" />}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Biểu đồ năng lực số 5 trục</CardTitle>
          <CardDescription>
            Tính toán theo trọng số quy chế của {session.organization.name}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CompetencyRadarChart
            scores={scores}
            primaryColor={session.organization.branding.primaryColor}
            trend={snapshots.map((s) => ({
              dateLabel: `${s.computedAt.getDate()}/${s.computedAt.getMonth() + 1}`,
              overallScore: Number(s.overallScore),
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thành tích NCKH & Chứng chỉ ({achievements.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {achievements.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có thành tích nào.</p>
          ) : (
            achievements.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-slate-50/70 px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="font-medium">{a.title}</span>{" "}
                  <span className="text-xs text-muted-foreground">
                    ({ACHIEVEMENT_TYPE_LABELS[a.type]})
                  </span>
                </div>
                <Badge variant={a.isVerified ? "success" : "warning"}>
                  {a.isVerified ? `Đã duyệt (+${Number(a.bonusPoints)}đ)` : "Chờ duyệt"}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}