"use client";

import * as React from "react";
import type { OpportunityType } from "@prisma/client";
import { Briefcase, Loader2, Pencil, Power } from "lucide-react";
import {
  toggleOpportunityActiveAction,
  upsertCareerOpportunityAction,
  type AcademicActionResult,
} from "@/actions/academics";
import { OPPORTUNITY_TYPE_LABELS, OPPORTUNITY_TYPES } from "@/lib/academics";
import {
  COMPETENCY_PILLARS,
  PILLAR_LABELS,
  type CompetencyPillarValue,
} from "@/lib/admin-schemas";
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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export interface ManagedOpportunityRow {
  id: string;
  title: string;
  companyName: string;
  type: OpportunityType;
  targetPillar: CompetencyPillarValue;
  minScore: number;
  location: string | null;
  applyUrl: string | null;
  description: string | null;
  deadline: string | null;
  isActive: boolean;
}

const INITIAL: AcademicActionResult = {};

export function StaffOpportunitiesManager({
  opportunities,
}: {
  opportunities: ManagedOpportunityRow[];
}) {
  const [state, action, isPending] = React.useActionState(
    upsertCareerOpportunityAction,
    INITIAL
  );
  const [editing, setEditing] = React.useState<ManagedOpportunityRow | null>(null);
  const [toggleState, setToggleState] = React.useState<AcademicActionResult>({});
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.ok) setEditing(null);
  }, [state]);

  const handleToggle = async (row: ManagedOpportunityRow) => {
    setTogglingId(row.id);
    setToggleState({});
    const res = await toggleOpportunityActiveAction(row.id, !row.isActive);
    setToggleState(res);
    setTogglingId(null);
  };

  const columns: DataTableColumn<ManagedOpportunityRow>[] = [
    {
      key: "title",
      header: "Vị trí / Doanh nghiệp",
      cell: (r) => (
        <div>
          <p className="font-semibold text-foreground">{r.title}</p>
          <p className="text-xs text-muted-foreground">
            {r.companyName} {r.location ? `· ${r.location}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Hình thức",
      cell: (r) => <Badge variant="outline">{OPPORTUNITY_TYPE_LABELS[r.type]}</Badge>,
    },
    {
      key: "pillar",
      header: "Trục mục tiêu",
      cell: (r) => (
        <Badge variant="brand">
          {PILLAR_LABELS[r.targetPillar]} ≥ {r.minScore}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (r) => <StatusBadge kind="active" value={r.isActive} activeLabel="Đang mở" inactiveLabel="Đã đóng" />,
    },
    {
      key: "actions",
      header: "Thao tác",
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(r)}>
            <Pencil className="size-3.5" />
            Sửa
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={togglingId === r.id}
            onClick={() => handleToggle(r)}
          >
            {togglingId === r.id ? <Loader2 className="size-3.5 animate-spin" /> : <Power className="size-3.5" />}
            {r.isActive ? "Đóng" : "Mở"}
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
            <Briefcase className="size-4 text-primary" />
            {editing ? "Cập nhật cơ hội nghề nghiệp" : "Đăng tin thực tập / việc làm mới"}
          </CardTitle>
          <CardDescription>
            Gắn trục năng lực và điểm sàn để hệ thống tự tính độ phù hợp (Match %) cho sinh viên.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form key={editing?.id ?? "new"} action={action} className="space-y-4">
            <ActionFeedback state={state} />
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div className="space-y-1.5">
              <Label htmlFor="opp-title">Tiêu đề vị trí *</Label>
              <Input
                id="opp-title"
                name="title"
                defaultValue={editing?.title ?? ""}
                placeholder="VD: Thực tập sinh Phân tích Dữ liệu & GovTech"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="opp-company">Đơn vị tuyển dụng *</Label>
                <Input
                  id="opp-company"
                  name="companyName"
                  defaultValue={editing?.companyName ?? ""}
                  placeholder="Tên cơ quan / doanh nghiệp"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="opp-type">Loại cơ hội *</Label>
                <Select id="opp-type" name="type" defaultValue={editing?.type ?? "INTERNSHIP"}>
                  {OPPORTUNITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {OPPORTUNITY_TYPE_LABELS[t]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="opp-pillar">Trục năng lực mục tiêu *</Label>
                <Select
                  id="opp-pillar"
                  name="targetPillar"
                  defaultValue={editing?.targetPillar ?? "DIGITAL_SKILL"}
                >
                  {COMPETENCY_PILLARS.map((p) => (
                    <option key={p} value={p}>
                      {PILLAR_LABELS[p]}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="opp-min">Điểm trục tối thiểu (0–100) *</Label>
                <Input
                  id="opp-min"
                  name="minScore"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={editing?.minScore ?? 65}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="opp-loc">Địa điểm</Label>
                <Input id="opp-loc" name="location" defaultValue={editing?.location ?? "Hà Nội"} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="opp-deadline">Hạn nộp hồ sơ</Label>
                <Input id="opp-deadline" name="deadline" type="date" defaultValue={editing?.deadline ?? ""} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="opp-url">Liên kết ứng tuyển (tùy chọn)</Label>
              <Input id="opp-url" name="applyUrl" type="url" defaultValue={editing?.applyUrl ?? ""} placeholder="https://..." />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="opp-desc">Mô tả công việc & yêu cầu</Label>
              <Textarea id="opp-desc" name="description" rows={3} defaultValue={editing?.description ?? ""} />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={editing?.isActive ?? true}
                className="size-4 accent-[color:var(--brand-primary)]"
              />
              Hiển thị công khai cho sinh viên trong tổ chức
            </label>

            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {editing ? "Lưu thay đổi" : "Đăng cơ hội"}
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
          <CardTitle>Danh sách tin tuyển dụng & thực tập ({opportunities.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ActionFeedback state={toggleState} />
          <DataTable
            columns={columns}
            data={opportunities}
            rowKey={(r) => r.id}
            caption="Cơ hội nghề nghiệp của tổ chức"
            searchable
            searchPlaceholder="Tìm vị trí hoặc doanh nghiệp..."
            searchFilter={(r, q) =>
              r.title.toLowerCase().includes(q) || r.companyName.toLowerCase().includes(q)
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}