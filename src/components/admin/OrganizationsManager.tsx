"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  ExternalLink,
  Loader2,
  Power,
  UserPlus,
} from "lucide-react";
import {
  createOrganizationAction,
  provisionOrgAdminAction,
  toggleOrganizationActiveAction,
  type ActionResult,
} from "@/actions/organizations";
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

export interface ManagedOrganizationRow {
  id: string;
  slug: string;
  name: string;
  customDomain: string | null;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  isActive: boolean;
  usersCount: number;
  departmentsCount: number;
  proceduresCount: number;
}

const INITIAL: ActionResult = {};

export function OrganizationsManager({
  organizations,
}: {
  organizations: ManagedOrganizationRow[];
}) {
  const [createState, createAction, isCreating] = React.useActionState(
    createOrganizationAction,
    INITIAL
  );
  const [adminState, adminAction, isProvisioning] = React.useActionState(
    provisionOrgAdminAction,
    INITIAL
  );
  const [toggleFeedback, setToggleFeedback] = React.useState<ActionResult>({});
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [previewPrimary, setPreviewPrimary] = React.useState("#0284c7");
  const [previewSecondary, setPreviewSecondary] = React.useState("#0f172a");

  const handleToggle = async (org: ManagedOrganizationRow) => {
    setTogglingId(org.id);
    setToggleFeedback({});
    const res = await toggleOrganizationActiveAction(org.id, !org.isActive);
    setToggleFeedback(res);
    setTogglingId(null);
  };

  const columns: DataTableColumn<ManagedOrganizationRow>[] = [
    {
      key: "org",
      header: "Tổ chức",
      cell: (row) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-full ring-1 ring-slate-300"
              style={{ backgroundColor: row.primaryColor }}
            />
            <span className="font-semibold text-foreground">{row.name}</span>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            /{row.slug} · {row.shortName}
            {row.customDomain ? ` · ${row.customDomain}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "counts",
      header: "Dữ liệu",
      cell: (row) => (
        <span className="text-xs text-muted-foreground">
          {row.usersCount} tài khoản · {row.departmentsCount} khoa · {row.proceduresCount} thủ tục
        </span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (row) => <StatusBadge kind="active" value={row.isActive} />,
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/org/${row.slug}`}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
          >
            /org/{row.slug}
            <ExternalLink className="size-3" aria-hidden="true" />
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={togglingId === row.id}
            onClick={() => handleToggle(row)}
          >
            {togglingId === row.id ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Power className="size-3.5" aria-hidden="true" />
            )}
            {row.isActive ? "Tạm ngưng" : "Kích hoạt"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live Organizations Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách tổ chức ({organizations.length})</CardTitle>
          <CardDescription>
            Quản lý trạng thái hoạt động và kiểm tra trực tiếp cổng White-Label của từng đơn vị.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={toggleFeedback} />
          <DataTable
            columns={columns}
            data={organizations}
            rowKey={(r) => r.id}
            caption="Danh sách tổ chức Multi-Tenant"
            searchable
            searchPlaceholder="Tìm tổ chức theo tên hoặc slug..."
            searchFilter={(row, q) =>
              row.name.toLowerCase().includes(q) ||
              row.slug.toLowerCase().includes(q) ||
              row.shortName.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Onboarding Wizard: Create Organization */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              Khởi tạo tổ chức mới (Onboarding không cần sửa code)
            </CardTitle>
            <CardDescription>
              Tạo bản ghi Multi-Tenant kèm màu thương hiệu, thể thức văn bản PDF và SLA mặc định.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createAction} className="space-y-4">
              <ActionFeedback state={createState} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="org-slug">Mã định danh URL (slug) *</Label>
                  <Input
                    id="org-slug"
                    name="slug"
                    placeholder="vd: hutech-demo"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-short">Tên viết tắt *</Label>
                  <Input
                    id="org-short"
                    name="shortName"
                    placeholder="vd: HUTECH"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="org-name">Tên đầy đủ của trường / học viện *</Label>
                <Input
                  id="org-name"
                  name="name"
                  placeholder="vd: Trường Đại học Công nghệ TP.HCM"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="org-gov">Cơ quan chủ quản (tiêu đề PDF) *</Label>
                  <Input
                    id="org-gov"
                    name="governingBody"
                    defaultValue="BỘ GIÁO DỤC VÀ ĐÀO TẠO"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-inst">Tên in hoa trên văn bản PDF *</Label>
                  <Input
                    id="org-inst"
                    name="institutionName"
                    placeholder="TRƯỜNG ĐẠI HỌC..."
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="org-primary">Màu chủ đạo *</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Chọn màu chủ đạo"
                      value={previewPrimary}
                      onChange={(e) => setPreviewPrimary(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded border border-input bg-card p-1"
                    />
                    <Input
                      id="org-primary"
                      name="primaryColor"
                      value={previewPrimary}
                      onChange={(e) => setPreviewPrimary(e.target.value)}
                      className="font-mono"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-secondary">Màu phụ *</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Chọn màu phụ"
                      value={previewSecondary}
                      onChange={(e) => setPreviewSecondary(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded border border-input bg-card p-1"
                    />
                    <Input
                      id="org-secondary"
                      name="secondaryColor"
                      value={previewSecondary}
                      onChange={(e) => setPreviewSecondary(e.target.value)}
                      className="font-mono"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-sla">SLA mặc định (giờ)</Label>
                  <Input
                    id="org-sla"
                    name="defaultSlaHours"
                    type="number"
                    min={4}
                    max={720}
                    defaultValue={48}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="org-domain">Tên miền tùy chỉnh (tùy chọn)</Label>
                  <Input
                    id="org-domain"
                    name="customDomain"
                    placeholder="portal.truong.edu.vn"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-logo">URL Logo (tùy chọn)</Label>
                  <Input
                    id="org-logo"
                    name="logoUrl"
                    placeholder="/logos/demo-uni-logo.png"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="org-address">Địa chỉ</Label>
                  <Input id="org-address" name="address" placeholder="Hà Nội / TP.HCM" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-website">Website</Label>
                  <Input id="org-website" name="website" placeholder="https://example.edu.vn" />
                </div>
              </div>

              <Button type="submit" disabled={isCreating}>
                {isCreating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Đang khởi tạo...
                  </>
                ) : (
                  <>
                    <Building2 className="size-4" aria-hidden="true" />
                    Tạo tổ chức mới
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Provision First ORG_ADMIN */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="size-4 text-primary" aria-hidden="true" />
              Cấp tài khoản ORG_ADMIN
            </CardTitle>
            <CardDescription>
              Tạo tài khoản quản trị đầu tiên cho tổ chức trên Supabase Auth và liên kết vào bảng <code>profiles</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={adminAction} className="space-y-4">
              <ActionFeedback state={adminState} />

              <div className="space-y-1.5">
                <Label htmlFor="prov-org">Chọn tổ chức *</Label>
                <Select id="prov-org" name="organizationId" required defaultValue={organizations[0]?.id ?? ""}>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} (/{org.slug})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prov-name">Họ và tên *</Label>
                <Input
                  id="prov-name"
                  name="fullName"
                  placeholder="Nguyễn Văn Quản Trị"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prov-code">Mã cán bộ *</Label>
                  <Input
                    id="prov-code"
                    name="userCode"
                    placeholder="ADM-001"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prov-pass">Mật khẩu tạm *</Label>
                  <Input
                    id="prov-pass"
                    name="password"
                    type="password"
                    minLength={8}
                    defaultValue="AcadeOS@2027"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prov-email">Email đăng nhập *</Label>
                <Input
                  id="prov-email"
                  name="email"
                  type="email"
                  placeholder="admin@truong-moi.edu.vn"
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={isProvisioning}>
                {isProvisioning ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Đang cấp tài khoản...
                  </>
                ) : (
                  <>
                    <UserPlus className="size-4" aria-hidden="true" />
                    Cấp tài khoản ORG_ADMIN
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