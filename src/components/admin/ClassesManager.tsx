"use client";

import * as React from "react";
import { Loader2, Pencil, Trash2, Users } from "lucide-react";
import {
  deleteAcademicClassAction,
  upsertAcademicClassAction,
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
import { Select } from "@/components/ui/select";

export interface ClassRow {
  id: string;
  code: string;
  cohort: string;
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  advisorId: string | null;
  advisorName: string | null;
  studentsCount: number;
}

export interface SimpleOption {
  id: string;
  label: string;
}

const INITIAL: AdminActionResult = {};

export function ClassesManager({
  classes,
  departments,
  advisors,
}: {
  classes: ClassRow[];
  departments: SimpleOption[];
  advisors: SimpleOption[];
}) {
  const [state, action, isPending] = React.useActionState(
    upsertAcademicClassAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<ClassRow | null>(null);
  const [delFeedback, setDelFeedback] = React.useState<AdminActionResult>({});
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const handleDelete = async (row: ClassRow) => {
    setDeletingId(row.id);
    setDelFeedback({});
    const res = await deleteAcademicClassAction(row.id);
    setDelFeedback(res);
    setDeletingId(null);
  };

  const columns: DataTableColumn<ClassRow>[] = [
    {
      key: "code",
      header: "Mã lớp",
      cell: (row) => (
        <div>
          <p className="font-mono font-semibold">{row.code}</p>
          <p className="text-xs text-muted-foreground">Khóa {row.cohort}</p>
        </div>
      ),
    },
    {
      key: "dept",
      header: "Khoa quản lý",
      cell: (row) => (
        <span className="text-sm">
          <span className="font-mono text-xs text-muted-foreground">{row.departmentCode}</span> · {row.departmentName}
        </span>
      ),
    },
    {
      key: "advisor",
      header: "Cố vấn học tập",
      cell: (row) =>
        row.advisorName ? (
          <Badge variant="brand">{row.advisorName}</Badge>
        ) : (
          <Badge variant="secondary">Chưa phân công</Badge>
        ),
    },
    {
      key: "students",
      header: "Sĩ số",
      cell: (row) => <span className="font-medium">{row.studentsCount} SV</span>,
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(row)}>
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
            <Users className="size-4 text-primary" aria-hidden="true" />
            {editing ? `Cập nhật lớp ${editing.code}` : "Tạo lớp & Phân công Cố vấn"}
          </CardTitle>
          <CardDescription>
            Gắn lớp hành chính vào khoa và phân công Cố vấn học tập thuộc tổ chức.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={editing?.id ?? "new"} action={action} className="space-y-4">
            <ActionFeedback state={state} />
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cls-code">Mã lớp *</Label>
                <Input
                  id="cls-code"
                  name="code"
                  defaultValue={editing?.code ?? ""}
                  placeholder="2305HTTB"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cls-cohort">Khóa *</Label>
                <Input
                  id="cls-cohort"
                  name="cohort"
                  defaultValue={editing?.cohort ?? "K23"}
                  placeholder="K23"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cls-dept">Khoa quản lý *</Label>
              <Select
                id="cls-dept"
                name="departmentId"
                defaultValue={editing?.departmentId ?? departments[0]?.id ?? ""}
                required
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cls-advisor">Cố vấn học tập (ADVISOR)</Label>
              <Select
                id="cls-advisor"
                name="advisorId"
                defaultValue={editing?.advisorId ?? ""}
              >
                <option value="">-- Chưa phân công --</option>
                {advisors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isPending || departments.length === 0}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Lưu lớp" : "Tạo lớp"}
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
          <CardTitle>Danh sách lớp hành chính ({classes.length})</CardTitle>
          <CardDescription>
            Theo dõi phân công cố vấn học tập và sĩ số sinh viên theo từng lớp.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={delFeedback} />
          <DataTable
            columns={columns}
            data={classes}
            rowKey={(r) => r.id}
            caption="Danh sách lớp hành chính"
            searchable
            searchPlaceholder="Tìm mã lớp, khóa hoặc cố vấn..."
            searchFilter={(r, q) =>
              r.code.toLowerCase().includes(q) ||
              r.cohort.toLowerCase().includes(q) ||
              (r.advisorName ?? "").toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}