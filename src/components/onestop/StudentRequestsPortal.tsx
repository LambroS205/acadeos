"use client";

import * as React from "react";
import Link from "next/link";
import type { RequestStatus } from "@prisma/client";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileDown,
  FilePlus2,
  Loader2,
  Paperclip,
  QrCode,
  RefreshCw,
  Send,
  Upload,
} from "lucide-react";
import {
  createServiceRequestAction,
  resubmitRevisionAction,
  submitDraftRequestAction,
  type RequestActionResult,
} from "@/actions/requests";
import {
  buildSimulatedVietQrContent,
  computeSlaStatus,
  validateEvidenceFileMeta,
  type FormFieldDefinition,
} from "@/lib/one-stop";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateVi } from "@/lib/utils";

export interface StudentProcedureOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
  slaHours: number;
  requiresAdvisor: boolean;
  feeAmount: number;
  fields: FormFieldDefinition[];
}

export interface UploadedAttachment {
  name: string;
  path: string;
  mimeType: string;
  size: number;
}

export interface StudentRequestItem {
  id: string;
  requestCode: string;
  status: RequestStatus;
  procedureCode: string;
  procedureName: string;
  requiresAdvisor: boolean;
  feeAmount: number;
  dueAt: string;
  createdAt: string;
  attachments: UploadedAttachment[];
  issuedDocumentCode: string | null;
  auditLogs: Array<{
    id: string;
    fromStatus: RequestStatus | null;
    toStatus: RequestStatus;
    note: string | null;
    actorName: string;
    createdAt: string;
  }>;
}

const INITIAL: RequestActionResult = {};

export function StudentRequestsPortal({
  procedures,
  requests,
  orgShortName,
  studentCode,
  maxUploadMb,
}: {
  procedures: StudentProcedureOption[];
  requests: StudentRequestItem[];
  orgShortName: string;
  studentCode: string;
  maxUploadMb: number;
}) {
  const [selectedId, setSelectedId] = React.useState(procedures[0]?.id ?? "");
  const [attachments, setAttachments] = React.useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [feeConfirmed, setFeeConfirmed] = React.useState(false);
  const [vietQrDataUrl, setVietQrDataUrl] = React.useState<string | null>(null);

  const [createState, createAction, isCreating] = React.useActionState(
    createServiceRequestAction,
    INITIAL
  );
  const [reviseState, reviseAction, isRevising] = React.useActionState(
    resubmitRevisionAction,
    INITIAL
  );
  const [draftFeedback, setDraftFeedback] = React.useState<RequestActionResult>({});
  const [submittingDraftId, setSubmittingDraftId] = React.useState<string | null>(null);

  const selectedProc = React.useMemo(
    () => procedures.find((p) => p.id === selectedId) ?? procedures[0] ?? null,
    [procedures, selectedId]
  );

  const vietQrInfo = React.useMemo(() => {
    if (!selectedProc || selectedProc.feeAmount <= 0) return null;
    return buildSimulatedVietQrContent({
      orgShortName,
      procedureCode: selectedProc.code,
      studentCode,
      amount: selectedProc.feeAmount,
    });
  }, [selectedProc, orgShortName, studentCode]);

  React.useEffect(() => {
    let active = true;
    setFeeConfirmed(false);
    if (!vietQrInfo) {
      setVietQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(vietQrInfo.qrPayload, { margin: 1, width: 150 })
      .then((url) => {
        if (active) setVietQrDataUrl(url);
      })
      .catch(() => {
        if (active) setVietQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [vietQrInfo]);

  React.useEffect(() => {
    if (createState.ok) {
      setAttachments([]);
      setFeeConfirmed(false);
    }
  }, [createState]);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onUploaded: (att: UploadedAttachment) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    const check = validateEvidenceFileMeta({
      size: file.size,
      type: file.type,
      name: file.name,
      maxMb: maxUploadMb,
    });
    if (!check.ok) {
      setUploadError(check.error);
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/uploads/evidence", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setUploadError(json.error ?? "Tải tệp thất bại.");
      } else if (json.attachment) {
        onUploaded(json.attachment as UploadedAttachment);
      }
    } catch {
      setUploadError("Không thể kết nối máy chủ tải tệp.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmitDraft = async (reqId: string) => {
    setSubmittingDraftId(reqId);
    setDraftFeedback({});
    const res = await submitDraftRequestAction(reqId);
    setDraftFeedback(res);
    setSubmittingDraftId(null);
  };

  return (
    <div className="space-y-6">
      {/* New Request Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FilePlus2 className="size-4 text-primary" aria-hidden="true" />
            Nộp hồ sơ hành chính một cửa trực tuyến
          </CardTitle>
          <CardDescription>
            Chọn loại thủ tục để sinh biểu mẫu động tương ứng, đính kèm minh chứng (≤ {maxUploadMb}MB) và theo dõi tiến độ theo thời gian thực.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {procedures.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Tổ chức chưa mở thủ tục hành chính nào.
            </p>
          ) : (
            <form action={createAction} className="space-y-5">
              <ActionFeedback state={createState} />
              <input type="hidden" name="attachmentsJson" value={JSON.stringify(attachments)} />
              <input type="hidden" name="feeConfirmed" value={feeConfirmed ? "true" : "false"} />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="req-template">Loại thủ tục hành chính *</Label>
                  <Select
                    id="req-template"
                    name="templateId"
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                  >
                    {procedures.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.code}] {p.name} (SLA {p.slaHours}h)
                      </option>
                    ))}
                  </Select>
                </div>

                {selectedProc ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-slate-50 px-4 py-2.5 text-xs">
                    <Badge variant="brand">SLA {selectedProc.slaHours} giờ</Badge>
                    {selectedProc.requiresAdvisor ? (
                      <Badge variant="warning">Cần CVHT sơ duyệt</Badge>
                    ) : (
                      <Badge variant="secondary">Không cần CVHT</Badge>
                    )}
                    <Badge variant={selectedProc.feeAmount > 0 ? "info" : "success"}>
                      {selectedProc.feeAmount > 0
                        ? `Lệ phí: ${new Intl.NumberFormat("vi-VN").format(selectedProc.feeAmount)} đ`
                        : "Miễn phí"}
                    </Badge>
                  </div>
                ) : null}
              </div>

              {selectedProc?.description ? (
                <p className="text-xs text-muted-foreground">{selectedProc.description}</p>
              ) : null}

              {/* Dynamic fields */}
              {selectedProc ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {selectedProc.fields.map((field) => (
                    <div
                      key={field.name}
                      className={field.type === "textarea" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}
                    >
                      <Label htmlFor={`field-${field.name}`}>
                        {field.label} {field.required ? "*" : ""}
                      </Label>
                      {field.type === "textarea" ? (
                        <Textarea
                          id={`field-${field.name}`}
                          name={`field_${field.name}`}
                          placeholder={field.placeholder}
                          required={field.required}
                        />
                      ) : field.type === "select" ? (
                        <Select
                          id={`field-${field.name}`}
                          name={`field_${field.name}`}
                          required={field.required}
                        >
                          {(field.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Input
                          id={`field-${field.name}`}
                          name={`field_${field.name}`}
                          type={field.type === "date" ? "date" : "text"}
                          placeholder={field.placeholder}
                          required={field.required}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Evidence Upload */}
              <div className="space-y-2 rounded-lg border border-dashed border-input bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="evidence-file" className="flex items-center gap-1.5 text-sm">
                    <Upload className="size-4 text-primary" aria-hidden="true" />
                    Tải tệp minh chứng (PDF / PNG / JPG ≤ {maxUploadMb}MB)
                  </Label>
                  {uploading ? (
                    <span className="inline-flex items-center gap-1 text-xs text-primary">
                      <Loader2 className="size-3.5 animate-spin" /> Đang tải lên...
                    </span>
                  ) : null}
                </div>
                <Input
                  id="evidence-file"
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  disabled={uploading}
                  onChange={(e) =>
                    handleFileUpload(e, (att) =>
                      setAttachments((prev) => [...prev, att])
                    )
                  }
                />
                {uploadError ? (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {uploadError}
                  </p>
                ) : null}
                {attachments.length > 0 ? (
                  <ul className="flex flex-wrap gap-2 pt-1">
                    {attachments.map((att, idx) => (
                      <li
                        key={att.path}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs"
                      >
                        <Paperclip className="size-3 text-muted-foreground" />
                        <span>{att.name}</span>
                        <button
                          type="button"
                          className="ml-1 text-red-600 hover:underline"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {/* Simulated VietQR payment block if fee > 0 */}
              {vietQrInfo && selectedProc ? (
                <div className="flex flex-col gap-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row sm:items-center">
                  {vietQrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={vietQrDataUrl}
                      alt="Mã VietQR mô phỏng"
                      className="size-32 shrink-0 rounded-lg border border-sky-200 bg-white p-1"
                    />
                  ) : null}
                  <div className="space-y-1.5 text-xs">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-sky-950">
                      <QrCode className="size-4" aria-hidden="true" />
                      Thanh toán lệ phí VietQR (Giả lập):{" "}
                      {new Intl.NumberFormat("vi-VN").format(selectedProc.feeAmount)} đ
                    </p>
                    <p className="text-sky-900">
                      Ngân hàng: <strong>{vietQrInfo.bankName}</strong> · STK:{" "}
                      <span className="font-mono font-semibold">{vietQrInfo.accountNo}</span>
                    </p>
                    <p className="text-sky-900">
                      Nội dung CK:{" "}
                      <span className="font-mono font-semibold">{vietQrInfo.transferNote}</span>
                    </p>
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-2 pt-1 font-medium text-sky-950">
                      <input
                        type="checkbox"
                        checked={feeConfirmed}
                        onChange={(e) => setFeeConfirmed(e.target.checked)}
                        className="size-4 accent-[color:var(--brand-primary)]"
                      />
                      Tôi xác nhận đã hoàn tất thanh toán lệ phí (mô phỏng)
                    </label>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" name="intent" value="SUBMITTED" disabled={isCreating || uploading}>
                  {isCreating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" aria-hidden="true" />
                  )}
                  Nộp hồ sơ ngay
                </Button>
                <Button
                  type="submit"
                  name="intent"
                  value="DRAFT"
                  variant="outline"
                  disabled={isCreating || uploading}
                >
                  Lưu bản nháp
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Request History & Realtime Tracking */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">
          Hồ sơ của tôi ({requests.length})
        </h3>
        <ActionFeedback state={draftFeedback} />
        <ActionFeedback state={reviseState} />

        {requests.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Bạn chưa nộp hồ sơ hành chính nào.
            </CardContent>
          </Card>
        ) : (
          requests.map((req) => {
            const sla = computeSlaStatus(req.dueAt, req.status);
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
                      </div>
                      <CardTitle className="mt-1.5 text-base">
                        [{req.procedureCode}] {req.procedureName}
                      </CardTitle>
                      <CardDescription>
                        Tạo ngày {formatDateVi(req.createdAt)} · Hạn SLA {formatDateVi(req.dueAt)}
                      </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {req.status === "DRAFT" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={submittingDraftId === req.id}
                          onClick={() => handleSubmitDraft(req.id)}
                        >
                          {submittingDraftId === req.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Send className="size-3.5" aria-hidden="true" />
                          )}
                          Nộp chính thức
                        </Button>
                      ) : null}

                      {req.status === "ISSUED" && req.issuedDocumentCode ? (
                        <>
                          <Button asChild size="sm">
                            <a
                              href={`/api/documents/${req.id}/pdf`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <FileDown className="size-3.5" aria-hidden="true" />
                              Tải PDF
                            </a>
                          </Button>
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/verify/${req.issuedDocumentCode}`} target="_blank">
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              Xác thực QR
                              <ExternalLink className="size-3" aria-hidden="true" />
                            </Link>
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Revision box when NEED_REVISION */}
                  {req.status === "NEED_REVISION" ? (
                    <RevisionForm
                      requestId={req.id}
                      action={reviseAction}
                      isPending={isRevising}
                      maxUploadMb={maxUploadMb}
                      onUpload={handleFileUpload}
                      uploading={uploading}
                    />
                  ) : null}

                  {/* Audit Log Timeline */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Lịch sử xử lý (Audit Log)
                    </p>
                    <ol className="space-y-1.5 text-xs">
                      {req.auditLogs.map((log) => (
                        <li
                          key={log.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 rounded-md bg-slate-50 px-3 py-1.5"
                        >
                          <span>
                            <strong className="text-foreground">{log.actorName}</strong>{" "}
                            → <span className="font-mono font-semibold">{log.toStatus}</span>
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
    </div>
  );
}

function RevisionForm({
  requestId,
  action,
  isPending,
  maxUploadMb,
  onUpload,
  uploading,
}: {
  requestId: string;
  action: (payload: FormData) => void;
  isPending: boolean;
  maxUploadMb: number;
  onUpload: (
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (att: UploadedAttachment) => void
  ) => void;
  uploading: boolean;
}) {
  const [extraAtts, setExtraAtts] = React.useState<UploadedAttachment[]>([]);

  return (
    <form
      action={action}
      className="space-y-3 rounded-lg border border-amber-300 bg-amber-50/70 p-4"
    >
      <p className="text-sm font-semibold text-amber-950">
        Hồ sơ cần bổ sung thông tin / minh chứng
      </p>
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="attachmentsJson" value={JSON.stringify(extraAtts)} />
      <div className="space-y-1">
        <Label htmlFor={`rev-note-${requestId}`} className="text-xs">
          Nội dung giải trình / bổ sung
        </Label>
        <Textarea
          id={`rev-note-${requestId}`}
          name="revisionNote"
          rows={2}
          placeholder="Nhập nội dung đã bổ sung theo yêu cầu cán bộ..."
          required
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`rev-file-${requestId}`} className="text-xs">
          Đính kèm bổ sung (≤ {maxUploadMb}MB, tùy chọn)
        </Label>
        <Input
          id={`rev-file-${requestId}`}
          type="file"
          accept=".pdf,image/png,image/jpeg,image/webp"
          disabled={uploading}
          onChange={(e) =>
            onUpload(e, (att) => setExtraAtts((prev) => [...prev, att]))
          }
        />
        {extraAtts.length > 0 ? (
          <p className="text-xs text-amber-900">
            Đã tải lên {extraAtts.length} tệp bổ sung:{" "}
            {extraAtts.map((a) => a.name).join(", ")}
          </p>
        ) : null}
      </div>
      <Button type="submit" size="sm" disabled={isPending || uploading}>
        {isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <RefreshCw className="size-3.5" aria-hidden="true" />
        )}
        Gửi bổ sung hồ sơ
      </Button>
    </form>
  );
}