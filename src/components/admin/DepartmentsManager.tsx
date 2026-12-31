"use client";

import * as React from "react";
import { Building2, Loader2, Pencil, Trash2 } from "lucide-react";
import {
  deleteDepartmentAction,
  upsertDepartmentAction,
  type AdminActionResult,
} from "@/actions/admin";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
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

export interface DepartmentRow {
  id: string;
  code: string;
  name: string;
  classesCount: number;
  coursesCount: number;
  usersCount: number;
}

const INITIAL: AdminActionResult = {};

export function DepartmentsManager({
  departments,
}: {
  departments: DepartmentRow[];
}) {
  const [state, action, isPending] = React.useActionState(
    upsertDepartmentAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<DepartmentRow | null>(null);
  const [delFeedback, setDelFeedback] = React.useState<AdminActionResult>({});
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const handleDelete = async (row: DepartmentRow) => {
    setDeletingId(row.id);
    setDelFeedback({});
    const res = await deleteDepartmentAction(row.id);
    setDelFeedback(res);
    setDeletingId(null);
  };

  const columns: DataTableColumn<DepartmentRow>[] = [
    {
      key: "code",
      header: "Mã khoa",
      cell: (row) => <span className="font-mono font-semibold">{row.code}</span>,
    },
    {
      key: "name",
      header: "Tên khoa / đơn vị",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: "stats",
      header: "Trực thuộc",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {row.classesCount} lớp · {row.coursesCount} học phần · {row.usersCount} tài khoản
        </span>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditing(row)}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            Sửa
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={deletingId === row.id}
            onClick={() => handleDelete(row)}
            className="text-red-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            {deletingId === row.id ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="size-3.5" aria-hidden="true" />
            )}
            Xóa
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="size-4 text-primary" aria-hidden="true" />
            {editing ? `Chỉnh sửa khoa ${editing.code}` : "Thêm Khoa / Viện mới"}
          </CardTitle>
          <CardDescription>
            Mã khoa là duy nhất trong phạm vi tổ chức của bạn.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={editing?.id ?? "new"} action={action} className="space-y-4">
            <ActionFeedback state={state} />
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div className="space-y-1.5">
              <Label htmlFor="dept-code">Mã khoa *</Label>
              <Input
                id="dept-code"
                name="code"
                defaultValue={editing?.code ?? ""}
                placeholder="VD: CNTT"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dept-name">Tên khoa / viện *</Label>
              <Input
                id="dept-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="VD: Khoa Công nghệ thông tin"
                required
              />
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Lưu thay đổi" : "Thêm khoa"}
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
          <CardTitle>Danh mục Khoa / Đơn vị ({departments.length})</CardTitle>
          <CardDescription>
            Toàn bộ dữ liệu được cô lập chặt chẽ theo tổ chức hiện tại.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={delFeedback} />
          <DataTable
            columns={columns}
            data={departments}
            rowKey={(r) => r.id}
            caption="Danh sách khoa và đơn vị đào tạo"
            searchable
            searchPlaceholder="Tìm mã hoặc tên khoa..."
            searchFilter={(r, q) =>
              r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}