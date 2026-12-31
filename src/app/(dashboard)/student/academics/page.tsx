import { AlertTriangle, BookOpen, CheckCircle2, GraduationCap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { computeAcademicSummary } from "@/lib/academics";
import { PILLAR_LABELS } from "@/lib/admin-schemas";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { score10ToGpa4 } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StudentAcademicsPage() {
  const session = await requireRole(["STUDENT"], {
    currentPath: "/student/academics",
  });

  const enrollments = await prisma.enrollment.findMany({
    where: {
      organizationId: session.organization.id,
      studentId: session.profile.id,
    },
    orderBy: [{ term: { startDate: "desc" } }, { course: { code: "asc" } }],
    include: {
      term: { select: { id: true, code: true, name: true, isCurrent: true } },
      course: { select: { code: true, name: true, credits: true, pillar: true } },
    },
  });

  const summary = computeAcademicSummary(
    enrollments.map((e) => ({
      credits: e.course.credits,
      score10: e.score10 !== null ? Number(e.score10) : null,
      absencePct: Number(e.absencePct),
      isPassed: e.isPassed,
    }))
  );

  // Group by term
  const termMap = new Map<
    string,
    { termName: string; termCode: string; isCurrent: boolean; rows: typeof enrollments }
  >();
  for (const e of enrollments) {
    const existing = termMap.get(e.term.id);
    if (existing) {
      existing.rows.push(e);
    } else {
      termMap.set(e.term.id, {
        termName: e.term.name,
        termCode: e.term.code,
        isCurrent: e.term.isCurrent,
        rows: [e],
      });
    }
  }
  const termGroups = Array.from(termMap.values());

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Kết quả học tập & Tín chỉ tích lũy
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Bảng điểm từng học kỳ, quy đổi GPA hệ 4 và ánh xạ theo 5 trục Biểu đồ năng lực số.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="GPA tích lũy (hệ 4)"
          value={summary.gpa4.toFixed(2)}
          hint={`Hệ 10: ${summary.gpa10.toFixed(2)} / 10`}
          icon={<GraduationCap className="size-5" />}
        />
        <StatCard
          label="Tín chỉ tích lũy"
          value={summary.earnedCredits}
          hint={`Trên tổng ${summary.attemptedCredits} TC đã học`}
          icon={<CheckCircle2 className="size-5" />}
        />
        <StatCard
          label="Tín chỉ chưa đạt"
          value={summary.failedCredits}
          hint={summary.failedCredits > 0 ? "Cần đăng ký học lại" : "Không nợ tín chỉ"}
          icon={<AlertTriangle className="size-5" />}
        />
        <StatCard
          label="Học phần có điểm"
          value={summary.gradedCount}
          hint={`Vắng tối đa: ${summary.maxAbsencePct}%`}
          icon={<BookOpen className="size-5" />}
        />
      </section>

      {termGroups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Chưa có dữ liệu điểm học phần nào được chuyên viên đào tạo cập nhật.
          </CardContent>
        </Card>
      ) : (
        termGroups.map((group) => {
          const termSummary = computeAcademicSummary(
            group.rows.map((r) => ({
              credits: r.course.credits,
              score10: r.score10 !== null ? Number(r.score10) : null,
              absencePct: Number(r.absencePct),
              isPassed: r.isPassed,
            }))
          );
          return (
            <Card key={group.termCode}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {group.termName}
                      {group.isCurrent ? <Badge variant="success">Hiện tại</Badge> : null}
                    </CardTitle>
                    <CardDescription>Mã học kỳ: {group.termCode}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant="brand">GPA kỳ: {termSummary.gpa4.toFixed(2)} / 4.0</Badge>
                    <Badge variant="secondary">Hệ 10: {termSummary.gpa10.toFixed(2)}</Badge>
                    <Badge variant="outline">{termSummary.earnedCredits} TC đạt</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-muted-foreground">
                      <tr className="border-b">
                        <th className="px-4 py-2.5 text-left">Mã HP</th>
                        <th className="px-4 py-2.5 text-left">Tên học phần</th>
                        <th className="px-4 py-2.5 text-left">Trục năng lực</th>
                        <th className="px-4 py-2.5 text-center">TC</th>
                        <th className="px-4 py-2.5 text-center">Hệ 10</th>
                        <th className="px-4 py-2.5 text-center">Hệ 4</th>
                        <th className="px-4 py-2.5 text-center">Vắng</th>
                        <th className="px-4 py-2.5 text-center">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {group.rows.map((r) => {
                        const s10 = r.score10 !== null ? Number(r.score10) : null;
                        return (
                          <tr key={r.id}>
                            <td className="px-4 py-2.5 font-mono text-xs font-semibold">{r.course.code}</td>
                            <td className="px-4 py-2.5 font-medium">{r.course.name}</td>
                            <td className="px-4 py-2.5 text-xs text-muted-foreground">{PILLAR_LABELS[r.course.pillar]}</td>
                            <td className="px-4 py-2.5 text-center">{r.course.credits}</td>
                            <td className="px-4 py-2.5 text-center font-mono font-semibold">{s10 !== null ? s10.toFixed(1) : "—"}</td>
                            <td className="px-4 py-2.5 text-center font-mono">{s10 !== null ? score10ToGpa4(s10).toFixed(1) : "—"}</td>
                            <td className="px-4 py-2.5 text-center">{Number(r.absencePct)}%</td>
                            <td className="px-4 py-2.5 text-center">
                              {r.isPassed ? <Badge variant="success">Đạt</Badge> : <Badge variant="destructive">Chưa đạt</Badge>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}