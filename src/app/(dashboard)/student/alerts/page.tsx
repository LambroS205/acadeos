import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Mail,
  Radar,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { parseAlertReasonAndNotes } from "@/lib/alerts";
import { StatusBadge } from "@/components/shared/StatusBadge";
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

export default async function StudentAlertsPage() {
  const session = await requireRole(["STUDENT"], {
    currentPath: "/student/alerts",
  });
  const orgId = session.organization.id;
  const studentId = session.profile.id;

  const alerts = await prisma.earlyWarningAlert.findMany({
    where: {
      organizationId: orgId,
      studentId,
    },
    orderBy: { createdAt: "desc" },
    include: {
      term: { select: { name: true, code: true } },
    },
  });

  const openCount = alerts.filter((a) => a.status !== "RESOLVED").length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="brand">Cảnh báo học vụ · {session.organization.branding.shortName}</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Theo dõi nhắc nhở & cảnh báo sớm
            </h2>
            <p className="text-sm text-muted-foreground">
              MSSV: <span className="font-mono font-semibold text-foreground">{session.profile.userCode}</span> · Cập nhật tự động theo kết quả học tập và chuyên cần tại {session.organization.name}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/student/academics">
                <GraduationCap className="size-4" aria-hidden="true" />
                Bảng điểm
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/student/competency">
                <Radar className="size-4" aria-hidden="true" />
                Biểu đồ năng lực
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {openCount === 0 ? (
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="flex items-center gap-3 p-5">
            <CheckCircle2 className="size-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Hiện tại bạn không có cảnh báo học vụ nào đang mở
              </p>
              <p className="text-xs text-emerald-800">
                Hãy tiếp tục duy trì chuyên cần và tiến độ tích lũy tín chỉ theo đúng kế hoạch đào tạo.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <AlertTriangle className="size-5 text-amber-600 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-amber-950">
                  Bạn đang có {openCount} cảnh báo học vụ cần lưu ý
                </p>
                <p className="text-xs text-amber-800">
                  Vui lòng chủ động liên hệ Cố vấn học tập để nhận tư vấn và thống nhất kế hoạch cải thiện.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/student/academics">
                Xem chi tiết điểm <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lịch sử cảnh báo học vụ ({alerts.length})</CardTitle>
          <CardDescription>
            Tất cả thông báo được cô lập riêng cho tài khoản của bạn trong {session.organization.name}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {alerts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Chưa có bản ghi cảnh báo học vụ nào.
            </div>
          ) : (
            alerts.map((alert) => {
              const { reasons, advisorNotes } = parseAlertReasonAndNotes(alert.reason);
              return (
                <div
                  key={alert.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {alert.term.name} ({alert.term.code})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Ghi nhận: {formatDateVi(alert.createdAt)}
                        {alert.resolvedAt ? ` · Hoàn tất: ${formatDateVi(alert.resolvedAt)}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge kind="alertSeverity" value={alert.severity} />
                      <StatusBadge kind="alertStatus" value={alert.status} />
                      {alert.emailSent ? (
                        <Badge variant="outline" className="gap-1 text-emerald-700 border-emerald-200 bg-emerald-50">
                          <Mail className="size-3" aria-hidden="true" />
                          Đã gửi email
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  {reasons.length > 0 ? (
                    <div className="rounded-lg border border-border bg-slate-50/70 p-3">
                      <p className="mb-1 text-xs font-semibold text-foreground">Lý do cảnh báo:</p>
                      <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
                        {reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {advisorNotes.length > 0 ? (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                      <p className="mb-1 text-xs font-semibold text-emerald-900">
                        Ý kiến tư vấn của Cố vấn học tập:
                      </p>
                      <ul className="space-y-1 text-xs text-emerald-950">
                        {advisorNotes.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}