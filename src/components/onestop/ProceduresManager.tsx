"use client";

import * as React from "react";
import { ClipboardList, Loader2, Pencil, Power } from "lucide-react";
import {
  toggleProcedureActiveAction,
  upsertProcedureTemplateAction,
  type ProcedureActionResult,
} from "@/actions/procedures";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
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
import { Textarea } from "@/components/ui/textarea";

export interface ManagedProcedureRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  slaHours: number;
  requiresAdvisor: boolean;
  feeAmount: number;
  isActive: boolean;
  formSchemaJson: string;
}

const INITIAL: ProcedureActionResult = {};

const SAMPLE_FORM_SCHEMA = JSON.stringify(
  [
    {
      name: "reason",
      label: "Mục đích / Lý do đề nghị",
      type: "textarea",
      required: true,
      placeholder: "Nhập mục đích sử dụng văn bản...",
    },
    {
      name: "receiveCopies",
      label: "Số bản cần cấp",
      type: "select",
      required: true,
      options: ["1 bản", "2 bản", "3 bản"],
    },
  ],
  null,
  2
);

export function ProceduresManager({
  procedures,
  defaultSlaHours,
}: {
  procedures: ManagedProcedureRow[];
  defaultSlaHours: number;
}) {
  const [state, action, isPending] = React.useActionState(
    upsertProcedureTemplateAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<ManagedProcedureRow | null>(null);
  const [toggleState, setToggleState] = React.useState<ProcedureActionResult>({});
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const handleToggle = async (row: ManagedProcedureRow) => {
    setTogglingId(row.id);
    setToggleState({});
    const res = await toggleProcedureActiveAction(row.id, !row.isActive);
    setToggleState(res);
    setTogglingId(null);
  };

  const columns: DataTableColumn<ManagedProcedureRow>[] = [
    {
      key: "code",
      header: "Mã",
      cell: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span>,
    },
    {
      key: "name",
      header: "Tên thủ tục",
      cell: (r) => (
        <div>
          <p className="font-medium text-foreground">{r.name}</p>
          {r.description ? (
            <p className="line-clamp-1 text-xs text-muted-foreground">{r.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "sla",
      header: "SLA",
      cell: (r) => <Badge variant="brand">{r.slaHours}h</Badge>,
    },
    {
      key: "advisor",
      header: "Sơ duyệt CVHT",
      cell: (r) =>
        r.requiresAdvisor ? (
          <Badge variant="warning">Có</Badge>
        ) : (
          <Badge variant="secondary">Không</Badge>
        ),
    },
    {
      key: "fee",
      header: "Lệ phí",
      cell: (r) =>
        r.feeAmount > 0 ? (
          <span className="font-medium">
            {new Intl.NumberFormat("vi-VN").format(r.feeAmount)} đ
          </span>
        ) : (
          <span className="text-muted-foreground">Miễn phí</span>
        ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => <StatusBadge kind="active" value={r.isActive} />,
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(r)}>
            <Pencil className="size-3.5" aria-hidden="true" />
            Sửa
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={togglingId === r.id}
            onClick={() => handleToggle(r)}
          >
            {togglingId === r.id ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Power className="size-3.5" aria-hidden="true" />
            )}
            {r.isActive ? "Ẩn" : "Mở"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="size-4 text-primary" aria-hidden="true" />
            {editing ? `Cập nhật thủ tục ${editing.code}` : "Tạo thủ tục một cửa mới"}
          </CardTitle>
          <CardDescription>
            Cấu hình thời hạn SLA, bước sơ duyệt cố vấn, lệ phí VietQR và biểu mẫu JSON động.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={editing?.id ?? "new"} action={action} className="space-y-4">
            <ActionFeedback state={state} />
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="proc-code">Mã thủ tục *</Label>
                <Input
                  id="proc-code"
                  name="code"
                  defaultValue={editing?.code ?? ""}
                  placeholder="VD: GXNSV"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="proc-sla">Thời hạn SLA (giờ) *</Label>
                <Input
                  id="proc-sla"
                  name="slaHours"
                  type="number"
                  min={4}
                  max={720}
                  defaultValue={editing?.slaHours ?? defaultSlaHours}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proc-name">Tên thủ tục *</Label>
              <Input
                id="proc-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="VD: Giấy xác nhận sinh viên"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proc-desc">Mô tả ngắn / Hướng dẫn minh chứng</Label>
              <Input
                id="proc-desc"
                name="description"
                defaultValue={editing?.description ?? ""}
                placeholder="Yêu cầu đính kèm thẻ sinh viên hoặc đơn liên quan..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="proc-fee">Lệ phí (VNĐ — 0 nếu miễn phí)</Label>
                <Input
                  id="proc-fee"
                  name="feeAmount"
                  type="number"
                  min={0}
                  step={1000}
                  defaultValue={editing?.feeAmount ?? 0}
                  required
                />
              </div>
              <div className="flex flex-col justify-end gap-2 pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    name="requiresAdvisor"
                    defaultChecked={editing?.requiresAdvisor ?? false}
                    className="size-4 accent-[color:var(--brand-primary)]"
                  />
                  Yêu cầu CVHT sơ duyệt
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={editing?.isActive ?? true}
                    className="size-4 accent-[color:var(--brand-primary)]"
                  />
                  Đang mở tiếp nhận
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proc-schema">Biểu mẫu động (JSON — để trống dùng mẫu mặc định)</Label>
              <Textarea
                id="proc-schema"
                name="formSchemaJson"
                rows={5}
                defaultValue={editing?.formSchemaJson ?? ""}
                placeholder={SAMPLE_FORM_SCHEMA}
                className="font-mono text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Lưu thủ tục" : "Tạo thủ tục"}
              </Button>
              {editing ? (
                <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                  Hủy
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Danh mục thủ tục ({procedures.length})</CardTitle>
          <CardDescription>
            Áp dụng riêng cho tổ chức hiện tại.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={toggleState} />
          <DataTable
            columns={columns}
            data={procedures}
            rowKey={(r) => r.id}
            caption="Danh mục thủ tục hành chính một cửa"
            searchable
            searchPlaceholder="Tìm theo mã hoặc tên thủ tục..."
            searchFilter={(r, q) =>
              r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}