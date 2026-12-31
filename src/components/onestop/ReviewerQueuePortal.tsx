"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RequestStatus, UserRole } from "@prisma/client";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileDown,
  Loader2,
  Paperclip,
  XCircle,
} from "lucide-react";
import {
  reviewServiceRequestAction,
  type RequestActionResult,
} from "@/actions/requests";
import { computeSlaStatus } from "@/lib/one-stop";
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
import { Textarea } from "@/components/ui/textarea";
import { formatDateVi } from "@/lib/utils";

export interface ReviewerRequestItem {
  id: string;
  requestCode: string;
  status: RequestStatus;
  procedureCode: string;
  procedureName: string;
  requiresAdvisor: boolean;
  studentName: string;
  studentCode: string;
  dueAt: string;
  createdAt: string;
  formEntries: Array<{ key: string; value: string }>;
  attachments: Array<{ name: string; path: string }>;
  issuedDocumentCode: string | null;
  auditLogs: Array<{
    id: string;
    toStatus: RequestStatus;
    note: string | null;
    actorName: string;
    createdAt: string;
  }>;
}

const INITIAL: RequestActionResult = {};

export function ReviewerQueuePortal({
  requests,
  reviewerRole,
}: {
  requests: ReviewerRequestItem[];
  reviewerRole: UserRole;
}) {
  const router = useRouter();
  const [reviewState, reviewAction, isReviewing] = React.useActionState(
    reviewServiceRequestAction,
    INITIAL
  );
  const [issueFeedback, setIssueFeedback] = React.useState<RequestActionResult>({});
  const [issuingId, setIssuingId] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<Record<string, string>>({});

  const isStaff = reviewerRole === "STAFF" || reviewerRole === "ORG_ADMIN";
  const isAdvisor = reviewerRole === "ADVISOR";

  const handleIssuePdf = async (requestId: string) => {
    setIssuingId(requestId);
    setIssueFeedback({});
    try {
      const res = await fetch(`/api/documents/${requestId}/pdf`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setIssueFeedback({
          ok: false,
          error: json.error ?? "Không thể phát hành PDF.",
        });
      } else {
        setIssueFeedback({
          ok: true,
          message: `Đã phát hành văn bản PDF & mã QR thành công (${json.documentCode}).`,
        });
        router.refresh();
      }
    } catch {
      setIssueFeedback({
        ok: false,
        error: "Lỗi kết nối máy chủ khi sinh văn bản PDF.",
      });
    } finally {
      setIssuingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <ActionFeedback state={reviewState} />
      <ActionFeedback state={issueFeedback} />

      {requests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Hiện không có hồ sơ một cửa nào trong hàng đợi xử lý.
          </CardContent>
        </Card>
      ) : (
        requests.map((req) => {
          const sla = computeSlaStatus(req.dueAt, req.status);
          const noteVal = notes[req.id] ?? "";

          return (
            <Card key={req.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        {req.requestCode}
                      </span>
                      <StatusBadge kind="request" value={req.status} />
                      <Badge
                        variant={
                          sla.state === "OVERDUE"
                            ? "destructive"
                            : sla.state === "DUE_SOON"
                            ? "warning"
                            : sla.state === "COMPLETED"
                            ? "success"
                            : "secondary"
                        }
                      >
                        <Clock className="size-3" aria-hidden="true" />
                        {sla.label}
                      </Badge>
                      {req.requiresAdvisor ? (
                        <Badge variant="warning">Cần CVHT sơ duyệt</Badge>
                      ) : null}
                    </div>
                    <CardTitle className="mt-1.5 text-base">
                      [{req.procedureCode}] {req.procedureName}
                    </CardTitle>
                    <CardDescription>
                      Sinh viên: <strong>{req.studentName}</strong> ({req.studentCode}) · Nộp ngày{" "}
                      {formatDateVi(req.createdAt)} · Hạn SLA {formatDateVi(req.dueAt)}
                    </CardDescription>
                  </div>

                  {req.status === "ISSUED" && req.issuedDocumentCode ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild size="sm">
                        <a
                          href={`/api/documents/${req.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FileDown className="size-3.5" aria-hidden="true" />
                          Tải PDF ({req.issuedDocumentCode})
                        </a>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/verify/${req.issuedDocumentCode}`} target="_blank">
                          Xác thực QR
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Student Form Entries */}
                {req.formEntries.length > 0 ? (
                  <dl className="grid gap-2 rounded-lg border border-border bg-slate-50/70 p-3 text-xs sm:grid-cols-2">
                    {req.formEntries.map((entry) => (
                      <div key={entry.key}>
                        <dt className="font-semibold text-muted-foreground">{entry.key}</dt>
                        <dd className="mt-0.5 text-foreground">{entry.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                {req.attachments.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-muted-foreground">Minh chứng:</span>
                    {req.attachments.map((att, idx) => (
                      <Badge key={idx} variant="outline" className="gap-1">
                        <Paperclip className="size-3" />
                        {att.name}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {/* Action controls based on strict state machine */}
                {req.status !== "ISSUED" && req.status !== "REJECTED" && req.status !== "DRAFT" ? (
                  <div className="space-y-3 rounded-lg border border-border bg-card p-3.5">
                    {req.status === "IN_REVIEW" ? (
                      <Textarea
                        rows={2}
                        value={noteVal}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="Nhập ghi chú xử lý (bắt buộc tối thiểu 5 ký tự khi yêu cầu bổ sung hoặc từ chối)..."
                      />
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      {req.status === "SUBMITTED" ? (
                        <form action={reviewAction}>
                          <input type="hidden" name="requestId" value={req.id} />
                          <input type="hidden" name="nextStatus" value="IN_REVIEW" />
                          <Button type="submit" size="sm" disabled={isReviewing}>
                            {isReviewing ? <Loader2 className="size-3.5 animate-spin" /> : null}
                            Tiếp nhận thẩm định
                          </Button>
                        </form>
                      ) : null}

                      {req.status === "IN_REVIEW" && isAdvisor ? (
                        <>
                          <form action={reviewAction}>
                            <input type="hidden" name="requestId" value={req.id} />
                            <input type="hidden" name="nextStatus" value="IN_REVIEW" />
                            <input type="hidden" name="advisorRecommend" value="true" />
                            <input type="hidden" name="note" value={noteVal} />
                            <Button type="submit" size="sm" disabled={isReviewing}>
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              Sơ duyệt ĐẠT (chuyển Chuyên viên)
                            </Button>
                          </form>
                          <form action={reviewAction}>
                            <input type="hidden" name="requestId" value={req.id} />
                            <input type="hidden" name="nextStatus" value="NEED_REVISION" />
                            <input type="hidden" name="note" value={noteVal} />
                            <Button type="submit" variant="outline" size="sm" disabled={isReviewing}>
                              Yêu cầu bổ sung
                            </Button>
                          </form>
                        </>
                      ) : null}

                      {req.status === "IN_REVIEW" && isStaff ? (
                        <>
                          <form action={reviewAction}>
                            <input type="hidden" name="requestId" value={req.id} />
                            <input type="hidden" name="nextStatus" value="APPROVED" />
                            <input type="hidden" name="note" value={noteVal} />
                            <Button type="submit" size="sm" disabled={isReviewing}>
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              Phê duyệt hồ sơ
                            </Button>
                          </form>
                          <form action={reviewAction}>
                            <input type="hidden" name="requestId" value={req.id} />
                            <input type="hidden" name="nextStatus" value="NEED_REVISION" />
                            <input type="hidden" name="note" value={noteVal} />
                            <Button type="submit" variant="outline" size="sm" disabled={isReviewing}>
                              Yêu cầu bổ sung
                            </Button>
                          </form>
                          <form action={reviewAction}>
                            <input type="hidden" name="requestId" value={req.id} />
                            <input type="hidden" name="nextStatus" value="REJECTED" />
                            <input type="hidden" name="note" value={noteVal} />
                            <Button type="submit" variant="destructive" size="sm" disabled={isReviewing}>
                              <XCircle className="size-3.5" aria-hidden="true" />
                              Từ chối
                            </Button>
                          </form>
                        </>
                      ) : null}

                      {req.status === "APPROVED" && isStaff ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={issuingId === req.id}
                          onClick={() => handleIssuePdf(req.id)}
                        >
                          {issuingId === req.id ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin" />
                              Đang sinh PDF & Mã QR...
                            </>
                          ) : (
                            <>
                              <FileCheck2 className="size-3.5" aria-hidden="true" />
                              Phát hành văn bản PDF & Mã QR
                            </>
                          )}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {/* Audit logs */}
                <div className="space-y-1.5 border-t border-border pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Lịch sử xử lý
                  </p>
                  <ol className="space-y-1 text-xs">
                    {req.auditLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex flex-wrap justify-between gap-2 rounded bg-slate-50 px-2.5 py-1"
                      >
                        <span>
                          <strong>{log.actorName}</strong> →{" "}
                          <span className="font-mono font-semibold">{log.toStatus}</span>
                          {log.note ? `: ${log.note}` : ""}
                        </span>
                        <span className="text-muted-foreground">
                          {new Date(log.createdAt).toLocaleString("vi-VN")}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}