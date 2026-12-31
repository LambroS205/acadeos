"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";

export interface ProcedureSummaryRow {
  id: string;
  code: string;
  name: string;
  slaHours: number;
  requiresAdvisor: boolean;
  feeAmount: number;
  isActive: boolean;
}

export function ProceduresOverviewTable({
  rows,
  caption = "Danh mục thủ tục hành chính một cửa của tổ chức",
}: {
  rows: ProcedureSummaryRow[];
  caption?: string;
}) {
  const columns: DataTableColumn<ProcedureSummaryRow>[] = [
    {
      key: "code",
      header: "Mã thủ tục",
      cell: (row) => (
        <span className="font-mono text-xs font-semibold text-foreground">
          {row.code}
        </span>
      ),
    },
    {
      key: "name",
      header: "Tên thủ tục",
      cell: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: "sla",
      header: "Hạn SLA",
      cell: (row) => <Badge variant="brand">{row.slaHours} giờ</Badge>,
    },
    {
      key: "advisor",
      header: "Sơ duyệt CVHT",
      cell: (row) =>
        row.requiresAdvisor ? (
          <Badge variant="warning">Yêu cầu</Badge>
        ) : (
          <Badge variant="secondary">Không</Badge>
        ),
    },
    {
      key: "fee",
      header: "Lệ phí",
      cell: (row) =>
        row.feeAmount > 0 ? (
          <span className="font-medium">
            {new Intl.NumberFormat("vi-VN").format(row.feeAmount)} đ
          </span>
        ) : (
          <span className="text-muted-foreground">Miễn phí</span>
        ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (row) => <StatusBadge kind="active" value={row.isActive} />,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={rows}
      rowKey={(row) => row.id}
      caption={caption}
      searchable
      searchPlaceholder="Tìm theo mã hoặc tên thủ tục..."
      searchFilter={(row, q) =>
        row.code.toLowerCase().includes(q) || row.name.toLowerCase().includes(q)
      }
      emptyMessage="Tổ chức chưa cấu hình thủ tục hành chính nào."
    />
  );
}

export interface OrganizationSummaryRow {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  isActive: boolean;
  usersCount: number;
  departmentsCount: number;
  proceduresCount: number;
}

export function OrganizationsOverviewTable({
  rows,
}: {
  rows: OrganizationSummaryRow[];
}) {
  const columns: DataTableColumn<OrganizationSummaryRow>[] = [
    {
      key: "org",
      header: "Tổ chức",
      cell: (row) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-3 shrink-0 rounded-full ring-1 ring-slate-300"
              style={{ backgroundColor: row.primaryColor }}
            />
            <span className="font-semibold text-foreground">{row.name}</span>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            /{row.slug} · {row.shortName}
          </p>
        </div>
      ),
    },
    {
      key: "palette",
      header: "Nhận diện màu",
      cell: (row) => (
        <div className="flex items-center gap-2 font-mono text-xs">
          <span
            className="inline-block size-4 rounded border border-slate-200"
            style={{ backgroundColor: row.primaryColor }}
            title={row.primaryColor}
          />
          <span>{row.primaryColor}</span>
          <span
            className="inline-block size-4 rounded border border-slate-200"
            style={{ backgroundColor: row.secondaryColor }}
            title={row.secondaryColor}
          />
        </div>
      ),
    },
    {
      key: "counts",
      header: "Quy mô dữ liệu",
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
      key: "portal",
      header: "Cổng White-Label",
      cell: (row) => (
        <Link
          href={`/org/${row.slug}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Mở /org/{row.slug}
          <ExternalLink className="size-3" aria-hidden="true" />
        </Link>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={rows}
      rowKey={(row) => row.id}
      caption="Danh sách tổ chức đang vận hành trên nền tảng AcadeOS"
      searchable
      searchPlaceholder="Tìm theo tên hoặc slug tổ chức..."
      searchFilter={(row, q) =>
        row.name.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q) ||
        row.shortName.toLowerCase().includes(q)
      }
      emptyMessage="Chưa có tổ chức nào được khởi tạo."
    />
  );
}