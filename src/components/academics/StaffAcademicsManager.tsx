"use client";

import * as React from "react";
import { FileSpreadsheet, GraduationCap, Loader2, Save } from "lucide-react";
import {
  importGradesCsvAction,
  upsertEnrollmentAction,
  type AcademicActionResult,
} from "@/actions/academics";
import { PILLAR_LABELS, type CompetencyPillarValue } from "@/lib/admin-schemas";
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
import { Textarea } from "@/components/ui/textarea";
import { score10ToGpa4 } from "@/lib/utils";

export interface EnrollmentRow {
  id: string;
  termCode: string;
  termName: string;
  studentCode: string;
  studentName: string;
  courseCode: string;
  courseName: string;
  credits: number;
  pillar: CompetencyPillarValue;
  score10: number | null;
  absencePct: number;
  isPassed: boolean;
}

const INITIAL: AcademicActionResult = {};

export function StaffAcademicsManager({
  enrollments,
  terms,
  students,
  courses,
}: {
  enrollments: EnrollmentRow[];
  terms: Array<{ id: string; label: string; isCurrent: boolean }>;
  students: Array<{ id: string; code: string; label: string }>;
  courses: Array<{ id: string; code: string; label: string }>;
}) {
  const [gradeState, gradeAction, isSaving] = React.useActionState(
    upsertEnrollmentAction,
    INITIAL
  );
  const [csvState, csvAction, isImporting] = React.useActionState(
    importGradesCsvAction,
    INITIAL
  );

  const defaultTermId =
    terms.find((t) => t.isCurrent)?.id ?? terms[0]?.id ?? "";

  const sampleCsv = [
    "student_code,course_code,score_10,absence_pct",
    `${students[0]?.code ?? "2305HTTT001"},${courses[0]?.code ?? "CS101"},8.5,0`,
    `${students[0]?.code ?? "2305HTTT001"},${courses[1]?.code ?? "IS301"},8.0,5`,
  ].join("\n");

  const columns: DataTableColumn<EnrollmentRow>[] = [
    {
      key: "term",
      header: "Học kỳ",
      cell: (r) => <span className="font-mono text-xs">{r.termCode}</span>,
    },
    {
      key: "student",
      header: "Sinh viên",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.studentName}</p>
          <p className="font-mono text-xs text-muted-foreground">{r.studentCode}</p>
        </div>
      ),
    },
    {
      key: "course",
      header: "Học phần",
      cell: (r) => (
        <div>
          <p className="font-medium">
            [{r.courseCode}] {r.courseName}
          </p>
          <p className="text-xs text-muted-foreground">
            {r.credits} TC · {PILLAR_LABELS[r.pillar]}
          </p>
        </div>
      ),
    },
    {
      key: "score",
      header: "Điểm (10 / 4)",
      cell: (r) =>
        r.score10 !== null ? (
          <span className="font-mono font-semibold">
            {r.score10.toFixed(1)} / {score10ToGpa4(r.score10).toFixed(1)}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "absence",
      header: "Vắng học",
      cell: (r) => (
        <Badge variant={r.absencePct >= 15 ? "destructive" : r.absencePct >= 10 ? "warning" : "secondary"}>
          {r.absencePct}%
        </Badge>
      ),
    },
    {
      key: "passed",
      header: "Kết quả",
      cell: (r) =>
        r.isPassed ? (
          <Badge variant="success">Đạt</Badge>
        ) : (
          <Badge variant="destructive">Chưa đạt</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Manual single grade entry */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="size-4 text-primary" aria-hidden="true" />
              Nhập / Cập nhật điểm học phần
            </CardTitle>
            <CardDescription>
              Lưu điểm sẽ tự động cập nhật Biểu đồ năng lực số 5 trục của sinh viên.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={gradeAction} className="space-y-4">
              <ActionFeedback state={gradeState} />

              <div className="space-y-1.5">
                <Label htmlFor="enr-term">Học kỳ *</Label>
                <Select id="enr-term" name="termId" defaultValue={defaultTermId} required>
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enr-student">Sinh viên *</Label>
                <Select id="enr-student" name="studentId" defaultValue={students[0]?.id ?? ""} required>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enr-course">Học phần *</Label>
                <Select id="enr-course" name="courseId" defaultValue={courses[0]?.id ?? ""} required>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="enr-score">Điểm hệ 10 (0 – 10) *</Label>
                  <Input
                    id="enr-score"
                    name="score10"
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    defaultValue={8.5}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="enr-abs">Tỷ lệ vắng học (%)</Label>
                  <Input
                    id="enr-abs"
                    name="absencePct"
                    type="number"
                    step="1"
                    min={0}
                    max={100}
                    defaultValue={0}
                    required
                  />
                </div>
              </div>

              <Button type="submit" disabled={isSaving || students.length === 0 || courses.length === 0}>
                {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Lưu điểm & Đồng bộ năng lực
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Bulk CSV grades import */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-primary" aria-hidden="true" />
              Nhập bảng điểm hàng loạt từ CSV
            </CardTitle>
            <CardDescription>
              Hỗ trợ tải tệp <code>.csv</code> hoặc dán dữ liệu theo chuẩn <code>student_code,course_code,score_10,absence_pct</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={csvAction} className="space-y-4">
              <ActionFeedback state={csvState} />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="csv-term">Áp dụng cho học kỳ *</Label>
                  <Select id="csv-term" name="termId" defaultValue={defaultTermId} required>
                    {terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="csv-grade-file">Tệp CSV (tùy chọn)</Label>
                  <Input id="csv-grade-file" name="csvFile" type="file" accept=".csv,text/csv" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="csv-grade-text">Hoặc dán nội dung CSV điểm</Label>
                <Textarea
                  id="csv-grade-text"
                  name="csvText"
                  rows={5}
                  placeholder={sampleCsv}
                  className="font-mono text-xs"
                />
              </div>

              <Button type="submit" disabled={isImporting || terms.length === 0}>
                {isImporting ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4" />}
                Nhập bảng điểm CSV
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Recorded enrollments table */}
      <Card>
        <CardHeader>
          <CardTitle>Bảng điểm đã ghi nhận ({enrollments.length})</CardTitle>
          <CardDescription>
            Toàn bộ kết quả học tập trong phạm vi tổ chức hiện tại.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={enrollments}
            rowKey={(r) => r.id}
            caption="Bảng điểm học phần sinh viên"
            searchable
            searchPlaceholder="Tìm theo MSSV, tên sinh viên hoặc mã học phần..."
            searchFilter={(r, q) =>
              r.studentCode.toLowerCase().includes(q) ||
              r.studentName.toLowerCase().includes(q) ||
              r.courseCode.toLowerCase().includes(q) ||
              r.courseName.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}