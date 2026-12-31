"use client";

import * as React from "react";
import { BookOpen, Loader2, Pencil, Trash2 } from "lucide-react";
import {
  deleteCourseAction,
  upsertCourseAction,
  type AdminActionResult,
} from "@/actions/admin";
import {
  COMPETENCY_PILLARS,
  PILLAR_LABELS,
  type CompetencyPillarValue,
} from "@/lib/admin-schemas";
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

export interface CourseRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  departmentId: string | null;
  departmentCode: string;
  pillar: CompetencyPillarValue;
}

const INITIAL: AdminActionResult = {};

export function CoursesManager({
  courses,
  departments,
}: {
  courses: CourseRow[];
  departments: Array<{ id: string; label: string }>;
}) {
  const [state, action, isPending] = React.useActionState(
    upsertCourseAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<CourseRow | null>(null);
  const [delFeedback, setDelFeedback] = React.useState<AdminActionResult>({});
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const handleDelete = async (row: CourseRow) => {
    setDeletingId(row.id);
    setDelFeedback({});
    const res = await deleteCourseAction(row.id);
    setDelFeedback(res);
    setDeletingId(null);
  };

  const columns: DataTableColumn<CourseRow>[] = [
    {
      key: "code",
      header: "Mã HP",
      cell: (row) => <span className="font-mono font-semibold">{row.code}</span>,
    },
    {
      key: "name",
      header: "Tên học phần",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: "credits",
      header: "TC",
      cell: (row) => <Badge variant="secondary">{row.credits} TC</Badge>,
    },
    {
      key: "dept",
      header: "Khoa",
      cell: (row) => <span className="font-mono text-xs">{row.departmentCode}</span>,
    },
    {
      key: "pillar",
      header: "Trục năng lực số",
      cell: (row) => <Badge variant="brand">{PILLAR_LABELS[row.pillar]}</Badge>,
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
            <BookOpen className="size-4 text-primary" aria-hidden="true" />
            {editing ? `Cập nhật ${editing.code}` : "Thêm học phần mới"}
          </CardTitle>
          <CardDescription>
            Mỗi học phần được ánh xạ vào 1 trong 5 trục của Biểu đồ năng lực số.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={editing?.id ?? "new"} action={action} className="space-y-4">
            <ActionFeedback state={state} />
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-code">Mã học phần *</Label>
                <Input
                  id="course-code"
                  name="code"
                  defaultValue={editing?.code ?? ""}
                  placeholder="IS302"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-credits">Số tín chỉ *</Label>
                <Input
                  id="course-credits"
                  name="credits"
                  type="number"
                  min={1}
                  max={15}
                  defaultValue={editing?.credits ?? 3}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-name">Tên học phần *</Label>
              <Input
                id="course-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="An toàn bảo mật hệ thống thông tin"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-dept">Khoa phụ trách *</Label>
              <Select
                id="course-dept"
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
              <Label htmlFor="course-pillar">Trục Biểu đồ năng lực số *</Label>
              <Select
                id="course-pillar"
                name="pillar"
                defaultValue={editing?.pillar ?? "MAJOR"}
                required
              >
                {COMPETENCY_PILLARS.map((p) => (
                  <option key={p} value={p}>
                    {PILLAR_LABELS[p]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isPending || departments.length === 0}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Lưu học phần" : "Thêm học phần"}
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
          <CardTitle>Danh mục học phần ({courses.length})</CardTitle>
          <CardDescription>
            Điểm học phần sẽ tự động tổng hợp vào trục năng lực tương ứng của sinh viên.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={delFeedback} />
          <DataTable
            columns={columns}
            data={courses}
            rowKey={(r) => r.id}
            caption="Danh sách học phần theo 5 trục năng lực"
            searchable
            searchPlaceholder="Tìm mã hoặc tên học phần..."
            searchFilter={(r, q) =>
              r.code.toLowerCase().includes(q) ||
              r.name.toLowerCase().includes(q) ||
              PILLAR_LABELS[r.pillar].toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}