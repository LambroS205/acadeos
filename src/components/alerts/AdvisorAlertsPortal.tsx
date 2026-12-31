"use client";

import * as React from "react";
import Link from "next/link";
import type { AlertSeverity, AlertStatus } from "@prisma/client";
import {
  AlertTriangle,
  CheckCircle2,
  Mail,
  Radar,
  ScanSearch,
  ShieldAlert,
  Clock,
} from "lucide-react";
import {
  scanEarlyWarningsAction,
  updateAlertStatusAction,
  type AlertActionResult,
} from "@/actions/alerts";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ALERT_SEVERITY_LABELS,
  ALERT_STATUS_LABELS,
  parseAlertReasonAndNotes,
} from "@/lib/alerts";
import { formatDateVi } from "@/lib/utils";

export interface AdvisorAlertRow {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  studentEmail: string;
  classCode: string | null;
  termId: string;
  termName: string;
  severity: AlertSeverity;
  status: AlertStatus;
  reason: string;
  emailSent: boolean;
  resolvedAt: string | null;
  createdAt: string;
}

export interface EarlyWarningThresholdSummary {
  lowGpaDrop: number;
  mediumGpaDrop: number;
  criticalCumulativeGpa4: number;
  lowAbsencePct: number;
  mediumAbsencePct: number;
  criticalAbsencePct: number;
  mediumFailedCredits: number;
  criticalFailedCredits: number;
}

export function AdvisorAlertsPortal({
  terms,
  defaultTermId,
  alerts,
  thresholds,
  orgName,
}: {
  terms: Array<{ id: string; code: string; name: string; isCurrent: boolean }>;
  defaultTermId: string;
  alerts: AdvisorAlertRow[];
  thresholds: EarlyWarningThresholdSummary;
  orgName: string;
}) {
  const [scanState, scanAction, isScanning] = React.useActionState<
    AlertActionResult,
    FormData
  >(scanEarlyWarningsAction, {});

  const [severityFilter, setSeverityFilter] = React.useState<"ALL" | AlertSeverity>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | AlertStatus>("ALL");

  const stats = React.useMemo(() => {
    let open = 0;
    let ack = 0;
    let resolved = 0;
    let critical = 0;
    for (const a of alerts) {
      if (a.status === "OPEN") open++;
      else if (a.status === "ACKNOWLEDGED") ack++;
      else if (a.status === "RESOLVED") resolved++;
      if (a.severity === "CRITICAL" && a.status !== "RESOLVED") critical++;
    }
    return { total: alerts.length, open, ack, resolved, critical };
  }, [alerts]);

  const filteredAlerts = React.useMemo(() => {
    return alerts.filter((item) => {
      if (severityFilter !== "ALL" && item.severity !== severityFilter) return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      return true;
    });
  }, [alerts, severityFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScanSearch className="size-5 text-primary" aria-hidden="true" />
            Quét cảnh báo sớm học vụ 3 mức độ
          </CardTitle>
          <CardDescription>
            Áp dụng ngưỡng quy chế riêng của {orgName}. Cơ chế quét đảm bảo không tạo cảnh báo hay gửi email trùng lặp cho cùng sinh viên, học kỳ và mức độ rủi ro.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 rounded-lg border border-border bg-slate-50/70 p-4 text-xs sm:grid-cols-3">
            <div className="space-y-1">
              <p className="font-semibold text-sky-700">Mức thấp (LOW)</p>
              <p className="text-muted-foreground">
                Vắng học từ <span className="font-mono font-semibold text-foreground">{thresholds.lowAbsencePct}%</span> · GPA kỳ giảm từ <span className="font-mono font-semibold text-foreground">{thresholds.lowGpaDrop.toFixed(2)}</span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-amber-700">Mức trung bình (MEDIUM · Email)</p>
              <p className="text-muted-foreground">
                Vắng ≥ <span className="font-mono font-semibold text-foreground">{thresholds.mediumAbsencePct}%</span> · Nợ ≥ <span className="font-mono font-semibold text-foreground">{thresholds.mediumFailedCredits}</span> TC · GPA giảm ≥ <span className="font-mono font-semibold text-foreground">{thresholds.mediumGpaDrop.toFixed(2)}</span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-rose-700">Mức nghiêm trọng (CRITICAL · Email)</p>
              <p className="text-muted-foreground">
                GPA tích lũy &lt; <span className="font-mono font-semibold text-foreground">{thresholds.criticalCumulativeGpa4.toFixed(2)}</span> · Nợ ≥ <span className="font-mono font-semibold text-foreground">{thresholds.criticalFailedCredits}</span> TC · Vắng &gt; <span className="font-mono font-semibold text-foreground">{thresholds.criticalAbsencePct}%</span>
              </p>
            </div>
          </div>

          <form action={scanAction} className="flex flex-wrap items-end gap-3">
            <div className="min-w-[260px] flex-1 space-y-1.5">
              <Label htmlFor="scan-term-id">Học kỳ quét cảnh báo</Label>
              <select
                id="scan-term-id"
                name="termId"
                defaultValue={defaultTermId}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {terms.length === 0 ? (
                  <option value="">Chưa có học kỳ</option>
                ) : (
                  terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.name} {t.isCurrent ? "(Hiện tại)" : ""}
                    </option>
                  ))
                )}
              </select>
            </div>
            <Button type="submit" disabled={isScanning || terms.length === 0}>
              <ScanSearch className="size-4" aria-hidden="true" />
              {isScanning ? "Đang quét..." : "Quét cảnh báo sớm"}
            </Button>
          </form>

          <ActionFeedback state={scanState} />
        </CardContent>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryBox
          label="Tổng cảnh báo"
          value={stats.total}
          hint={`${stats.critical} ca nghiêm trọng chưa đóng`}
          icon={<AlertTriangle className="size-4 text-primary" />}
        />
        <SummaryBox
          label="Đang mở"
          value={stats.open}
          hint="Cần cố vấn tiếp nhận"
          icon={<ShieldAlert className="size-4 text-rose-600" />}
        />
        <SummaryBox
          label="Đã tiếp nhận"
          value={stats.ack}
          hint="Đang tư vấn theo dõi"
          icon={<Clock className="size-4 text-amber-600" />}
        />
        <SummaryBox
          label="Đã xử lý"
          value={stats.resolved}
          hint="Đã lưu biên bản tư vấn"
          icon={<CheckCircle2 className="size-4 text-emerald-600" />}
        />
      </section>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Danh sách cảnh báo học vụ ({filteredAlerts.length})</CardTitle>
            <CardDescription>
              Luồng xử lý chuẩn: Đang mở → Đã tiếp nhận → Đã xử lý (bắt buộc kèm ghi chú tư vấn).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Lọc theo mức độ rủi ro"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as "ALL" | AlertSeverity)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
            >
              <option value="ALL">Mọi mức độ</option>
              <option value="CRITICAL">{ALERT_SEVERITY_LABELS.CRITICAL}</option>
              <option value="MEDIUM">{ALERT_SEVERITY_LABELS.MEDIUM}</option>
              <option value="LOW">{ALERT_SEVERITY_LABELS.LOW}</option>
            </select>
            <select
              aria-label="Lọc theo trạng thái xử lý"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "ALL" | AlertStatus)}
              className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
            >
              <option value="ALL">Mọi trạng thái</option>
              <option value="OPEN">{ALERT_STATUS_LABELS.OPEN}</option>
              <option value="ACKNOWLEDGED">{ALERT_STATUS_LABELS.ACKNOWLEDGED}</option>
              <option value="RESOLVED">{ALERT_STATUS_LABELS.RESOLVED}</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {filteredAlerts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Không có cảnh báo học vụ nào phù hợp bộ lọc. Hãy nhấn “Quét cảnh báo sớm” để đánh giá sinh viên theo học kỳ.
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryBox({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: number;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function AlertCard({ alert }: { alert: AdvisorAlertRow }) {
  const [actionState, formAction, isPending] = React.useActionState<
    AlertActionResult,
    FormData
  >(updateAlertStatusAction, {});

  const { reasons, advisorNotes } = React.useMemo(
    () => parseAlertReasonAndNotes(alert.reason),
    [alert.reason]
  );

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {alert.studentName}
            </h3>
            <span className="font-mono text-xs text-muted-foreground">
              {alert.studentCode}
            </span>
            {alert.classCode ? (
              <Badge variant="outline">{alert.classCode}</Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {alert.termName} · Ghi nhận {formatDateVi(alert.createdAt)}
            {alert.resolvedAt ? ` · Hoàn tất ${formatDateVi(alert.resolvedAt)}` : ""}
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
          ) : alert.severity !== "LOW" ? (
            <Badge variant="outline" className="gap-1 text-slate-600">
              <Mail className="size-3" aria-hidden="true" />
              Chưa gửi email
            </Badge>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link href={`/advisor/students/${alert.studentId}`}>
              <Radar className="size-3.5" aria-hidden="true" />
              Xem Radar
            </Link>
          </Button>
        </div>
      </div>

      {reasons.length > 0 ? (
        <div className="rounded-lg border border-border bg-slate-50/70 p-3">
          <p className="mb-1.5 text-xs font-semibold text-foreground">
            Nguyên nhân cảnh báo:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
            {reasons.map((r, idx) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {advisorNotes.length > 0 ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
          <p className="mb-1.5 text-xs font-semibold text-emerald-900">
            Lịch sử ghi chú tư vấn:
          </p>
          <ul className="space-y-1 text-xs text-emerald-950">
            {advisorNotes.map((n, idx) => (
              <li key={idx} className="leading-relaxed">
                {n}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {alert.status !== "RESOLVED" ? (
        <form action={formAction} className="space-y-2.5 border-t border-border pt-3">
          <input type="hidden" name="alertId" value={alert.id} />
          <div className="space-y-1">
            <Label htmlFor={`note-${alert.id}`} className="text-xs">
              Ghi chú tư vấn / biên bản làm việc (bắt buộc ≥ 5 ký tự khi chốt Đã xử lý)
            </Label>
            <Textarea
              id={`note-${alert.id}`}
              name="note"
              rows={2}
              placeholder="VD: Đã trao đổi trực tiếp với sinh viên ngày ..., thống nhất lộ trình đăng ký học lại và kế hoạch chuyên cần..."
              className="text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {alert.status === "OPEN" ? (
              <Button
                type="submit"
                name="nextStatus"
                value="ACKNOWLEDGED"
                variant="outline"
                size="sm"
                disabled={isPending}
              >
                <Clock className="size-3.5" aria-hidden="true" />
                Tiếp nhận xử lý
              </Button>
            ) : null}
            <Button
              type="submit"
              name="nextStatus"
              value="RESOLVED"
              size="sm"
              disabled={isPending}
            >
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              Chốt đã xử lý
            </Button>
          </div>
          <ActionFeedback state={actionState} />
        </form>
      ) : null}
    </div>
  );
}