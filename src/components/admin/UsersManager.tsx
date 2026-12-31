"use client";

import * as React from "react";
import type { UserRole } from "@prisma/client";
import { FileSpreadsheet, Loader2, Pencil, UserPlus } from "lucide-react";
import {
  createOrgUserAction,
  importStudentsCsvAction,
  updateOrgUserRoleAction,
  type AdminActionResult,
} from "@/actions/admin";
import { ORG_MANAGEABLE_ROLES } from "@/lib/admin-schemas";
import { getRoleLabel } from "@/lib/auth-constants";
import { ActionFeedback } from "@/components/admin/ActionFeedback";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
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

export interface OrgUserRow {
  id: string;
  userCode: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: string | null;
  departmentCode: string | null;
  classId: string | null;
  classCode: string | null;
}

const INITIAL: AdminActionResult = {};

export function UsersManager({
  users,
  departments,
  classes,
  sampleDeptCode,
  sampleClassCode,
  orgSlug,
}: {
  users: OrgUserRow[];
  departments: Array<{ id: string; label: string }>;
  classes: Array<{ id: string; label: string }>;
  sampleDeptCode: string;
  sampleClassCode: string;
  orgSlug: string;
}) {
  const [createState, createAction, isCreating] = React.useActionState(
    createOrgUserAction,
    INITIAL
  );
  const [updateState, updateAction, isUpdating] = React.useActionState(
    updateOrgUserRoleAction,
    INITIAL
  );
  const [csvState, csvAction, isImporting] = React.useActionState(
    importStudentsCsvAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<OrgUserRow | null>(null);

  React.useEffect(() => {
    if (updateState.ok) setEditing(null);
  }, [updateState]);

  const sampleCsv = [
    "user_code,full_name,email,department_code,class_code",
    `SV2027001,Nguyễn Minh Anh,sv001@${orgSlug}.edu.vn,${sampleDeptCode},${sampleClassCode}`,
    `SV2027002,Trần Quốc Bảo,sv002@${orgSlug}.edu.vn,${sampleDeptCode},${sampleClassCode}`,
  ].join("\n");

  const columns: DataTableColumn<OrgUserRow>[] = [
    {
      key: "code",
      header: "Mã số",
      cell: (row) => <span className="font-mono text-xs font-semibold">{row.userCode}</span>,
    },
    {
      key: "name",
      header: "Họ tên & Email",
      cell: (row) => (
        <div>
          <p className="font-medium text-foreground">{row.fullName}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Vai trò",
      cell: (row) => <StatusBadge kind="role" value={row.role} />,
    },
    {
      key: "unit",
      header: "Khoa / Lớp",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {row.departmentCode ?? "—"} {row.classCode ? `· ${row.classCode}` : ""}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (row) =>
        row.role === "SUPER_ADMIN" ? (
          <span className="text-xs text-muted-foreground">Hệ thống</span>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(row)}>
            <Pencil className="size-3.5" aria-hidden="true" />
            Phân quyền
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Users table */}
      <Card>
        <CardHeader>
          <CardTitle>Tài khoản trong tổ chức ({users.length})</CardTitle>
          <CardDescription>
            Chỉ hiển thị và cho phép chỉnh sửa người dùng thuộc tổ chức hiện tại.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {editing ? (
            <form
              key={editing.id}
              action={updateAction}
              className="space-y-4 rounded-xl border border-[color:var(--brand-primary-border)] bg-[color:var(--brand-primary-soft)] p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">
                  Chỉnh sửa phân quyền: {editing.fullName} ({editing.email})
                </p>
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                  Đóng
                </Button>
              </div>
              <ActionFeedback state={updateState} />
              <input type="hidden" name="userId" value={editing.id} />

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1">
                  <Label htmlFor="edit-name" className="text-xs">Họ và tên</Label>
                  <Input id="edit-name" name="fullName" defaultValue={editing.fullName} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-code" className="text-xs">Mã số</Label>
                  <Input id="edit-code" name="userCode" defaultValue={editing.userCode} required />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-role" className="text-xs">Vai trò</Label>
                  <Select id="edit-role" name="role" defaultValue={editing.role}>
                    {ORG_MANAGEABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {getRoleLabel(r)}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-dept" className="text-xs">Khoa</Label>
                  <Select id="edit-dept" name="departmentId" defaultValue={editing.departmentId ?? ""}>
                    <option value="">-- Không --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-class" className="text-xs">Lớp</Label>
                  <Select id="edit-class" name="classId" defaultValue={editing.classId ?? ""}>
                    <option value="">-- Không --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <Button type="submit" size="sm" disabled={isUpdating}>
                {isUpdating ? <Loader2 className="size-4 animate-spin" /> : null}
                Lưu phân quyền
              </Button>
            </form>
          ) : (
            <ActionFeedback state={updateState} />
          )}

          <DataTable
            columns={columns}
            data={users}
            rowKey={(r) => r.id}
            caption="Danh sách tài khoản người dùng của tổ chức"
            searchable
            searchPlaceholder="Tìm theo họ tên, MSSV hoặc email..."
            searchFilter={(r, q) =>
              r.fullName.toLowerCase().includes(q) ||
              r.userCode.toLowerCase().includes(q) ||
              r.email.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create single user */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-primary" aria-hidden="true" />
              Cấp tài khoản mới trong tổ chức
            </CardTitle>
            <CardDescription>
              Tạo tài khoản trên Supabase Auth và gán vai trò, khoa, lớp ngay lập tức.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createAction} className="space-y-4">
              <ActionFeedback state={createState} />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="u-name">Họ và tên *</Label>
                  <Input id="u-name" name="fullName" placeholder="Nguyễn Văn A" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="u-code">MSSV / Mã cán bộ *</Label>
                  <Input id="u-code" name="userCode" placeholder="2305HTTT099" required />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="u-email">Email đăng nhập *</Label>
                  <Input id="u-email" name="email" type="email" placeholder={`user@${orgSlug}.edu.vn`} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="u-pass">Mật khẩu tạm *</Label>
                  <Input id="u-pass" name="password" type="password" minLength={8} defaultValue="AcadeOS@2027" required />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="u-role">Vai trò *</Label>
                  <Select id="u-role" name="role" defaultValue="STUDENT">
                    {ORG_MANAGEABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {getRoleLabel(r)}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="u-dept">Khoa</Label>
                  <Select id="u-dept" name="departmentId" defaultValue="">
                    <option value="">-- Không --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="u-class">Lớp (nếu là SV)</Label>
                  <Select id="u-class" name="classId" defaultValue="">
                    <option value="">-- Không --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <Button type="submit" disabled={isCreating}>
                {isCreating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Đang tạo tài khoản...
                  </>
                ) : (
                  <>
                    <UserPlus className="size-4" aria-hidden="true" />
                    Tạo tài khoản
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Bulk CSV Student Import */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-primary" aria-hidden="true" />
              Nhập danh sách sinh viên từ CSV
            </CardTitle>
            <CardDescription>
              Hỗ trợ tải tệp <code>.csv</code> (≤ 2MB, tối đa 200 sinh viên/lần) hoặc dán nội dung trực tiếp.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={csvAction} className="space-y-4">
              <ActionFeedback state={csvState} />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="csv-file">Tải tệp CSV (tùy chọn)</Label>
                  <Input id="csv-file" name="csvFile" type="file" accept=".csv,text/csv" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="csv-pass">Mật khẩu mặc định *</Label>
                  <Input id="csv-pass" name="defaultPassword" type="text" defaultValue="AcadeOS@2027" minLength={8} required />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="csv-text">Hoặc dán nội dung CSV trực tiếp</Label>
                <Textarea
                  id="csv-text"
                  name="csvText"
                  rows={5}
                  placeholder={sampleCsv}
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  Cột chuẩn: <code>user_code,full_name,email,department_code,class_code</code>
                </p>
              </div>

              <Button type="submit" disabled={isImporting}>
                {isImporting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Đang nhập danh sách...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="size-4" aria-hidden="true" />
                    Thực hiện nhập CSV
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}