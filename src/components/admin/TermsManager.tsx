"use client";

import * as React from "react";
import { Calendar, CheckCircle2, Loader2, Pencil } from "lucide-react";
import {
  setCurrentTermAction,
  upsertAcademicTermAction,
  type AdminActionResult,
} from "@/actions/admin";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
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
import { formatDateVi } from "@/lib/utils";

export interface TermRow {
  id: string;
  code: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isCurrent: boolean;
}

const INITIAL: AdminActionResult = {};

export function TermsManager({ terms }: { terms: TermRow[] }) {
  const [state, action, isPending] = React.useActionState(
    upsertAcademicTermAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<TermRow | null>(null);
  const [currentFeedback, setCurrentFeedback] = React.useState<AdminActionResult>({});
  const [activatingId, setActivatingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const handleSetCurrent = async (row: TermRow) => {
    setActivatingId(row.id);
    setCurrentFeedback({});
    const res = await setCurrentTermAction(row.id);
    setCurrentFeedback(res);
    setActivatingId(null);
  };

  const columns: DataTableColumn<TermRow>[] = [
    {
      key: "code",
      header: "Mã học kỳ",
      cell: (row) => <span className="font-mono font-semibold">{row.code}</span>,
    },
    {
      key: "name",
      header: "Tên học kỳ",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: "range",
      header: "Thời gian",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {formatDateVi(row.startDate)} → {formatDateVi(row.endDate)}
        </span>
      ),
    },
    {
      key: "current",
      header: "Trạng thái",
      cell: (row) =>
        row.isCurrent ? (
          <Badge variant="success">Học kỳ hiện tại</Badge>
        ) : (
          <Badge variant="secondary">Khác</Badge>
        ),
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(row)}>
            <Pencil className="size-3.5" aria-hidden="true" />
            Sửa
          </Button>
          {!row.isCurrent ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={activatingId === row.id}
              onClick={() => handleSetCurrent(row)}
            >
              {activatingId === row.id ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
              )}
              Đặt hiện tại
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="size-4 text-primary" aria-hidden="true" />
            {editing ? `Cập nhật ${editing.code}` : "Thêm học kỳ mới"}
          </CardTitle>
          <CardDescription>
            Mỗi tổ chức chỉ có 1 học kỳ hiện tại (tự động chuyển đổi nguyên tử).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={editing?.id ?? "new"} action={action} className="space-y-4">
            <ActionFeedback state={state} />
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div className="space-y-1.5">
              <Label htmlFor="term-code">Mã học kỳ *</Label>
              <Input
                id="term-code"
                name="code"
                defaultValue={editing?.code ?? ""}
                placeholder="2026-2027-HK2"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="term-name">Tên học kỳ *</Label>
              <Input
                id="term-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="Học kỳ 2 năm học 2026 - 2027"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="term-start">Ngày bắt đầu *</Label>
                <Input
                  id="term-start"
                  name="startDate"
                  type="date"
                  defaultValue={editing?.startDate ?? "2027-02-01"}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="term-end">Ngày kết thúc *</Label>
                <Input
                  id="term-end"
                  name="endDate"
                  type="date"
                  defaultValue={editing?.endDate ?? "2027-06-15"}
                  required
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                name="isCurrent"
                defaultChecked={editing?.isCurrent ?? false}
                className="size-4 rounded border-input accent-[color:var(--brand-primary)]"
              />
              Đánh dấu là học kỳ hiện tại
            </label>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Lưu học kỳ" : "Thêm học kỳ"}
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

      <Card className="lg:col-span-8">
        <CardHeader>
          <CardTitle>Danh sách học kỳ ({terms.length})</CardTitle>
          <CardDescription>
            Học kỳ hiện tại được dùng làm mặc định cho nhập điểm và cảnh báo sớm.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={currentFeedback} />
          <DataTable
            columns={columns}
            data={terms}
            rowKey={(r) => r.id}
            caption="Danh sách học kỳ đào tạo"
          />
        </CardContent>
      </Card>
    </div>
  );
}