import * as React from "react";
import type {
  AlertSeverity,
  AlertStatus,
  RequestStatus,
  UserRole,
} from "@prisma/client";
import { Badge, type BadgeProps } from "@/components/ui/badge";

type StatusKind =
  | { kind: "request"; value: RequestStatus }
  | { kind: "alertSeverity"; value: AlertSeverity }
  | { kind: "alertStatus"; value: AlertStatus }
  | { kind: "role"; value: UserRole }
  | { kind: "active"; value: boolean; activeLabel?: string; inactiveLabel?: string };

const REQUEST_STATUS_MAP: Record<
  RequestStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  DRAFT: { label: "Bản nháp", variant: "secondary" },
  SUBMITTED: { label: "Đã nộp", variant: "info" },
  IN_REVIEW: { label: "Đang thẩm định", variant: "brand" },
  NEED_REVISION: { label: "Cần bổ sung", variant: "warning" },
  APPROVED: { label: "Đã phê duyệt", variant: "success" },
  ISSUED: { label: "Đã cấp phát", variant: "success" },
  REJECTED: { label: "Từ chối", variant: "destructive" },
};

const ALERT_SEVERITY_MAP: Record<
  AlertSeverity,
  { label: string; variant: BadgeProps["variant"] }
> = {
  LOW: { label: "Mức thấp", variant: "info" },
  MEDIUM: { label: "Mức trung bình", variant: "warning" },
  CRITICAL: { label: "Mức nghiêm trọng", variant: "destructive" },
};

const ALERT_STATUS_MAP: Record<
  AlertStatus,
  { label: string; variant: BadgeProps["variant"] }
> = {
  OPEN: { label: "Đang mở", variant: "destructive" },
  ACKNOWLEDGED: { label: "Đã tiếp nhận", variant: "warning" },
  RESOLVED: { label: "Đã xử lý", variant: "success" },
};

const ROLE_BADGE_MAP: Record<
  UserRole,
  { label: string; variant: BadgeProps["variant"] }
> = {
  SUPER_ADMIN: { label: "Quản trị hệ thống", variant: "default" },
  ORG_ADMIN: { label: "Quản trị tổ chức", variant: "brand" },
  STAFF: { label: "Chuyên viên", variant: "info" },
  ADVISOR: { label: "Cố vấn học tập", variant: "warning" },
  STUDENT: { label: "Sinh viên", variant: "secondary" },
};

export type StatusBadgeProps = StatusKind & {
  className?: string;
};

export function StatusBadge(props: StatusBadgeProps) {
  let meta: { label: string; variant: BadgeProps["variant"] };

  switch (props.kind) {
    case "request":
      meta = REQUEST_STATUS_MAP[props.value];
      break;
    case "alertSeverity":
      meta = ALERT_SEVERITY_MAP[props.value];
      break;
    case "alertStatus":
      meta = ALERT_STATUS_MAP[props.value];
      break;
    case "role":
      meta = ROLE_BADGE_MAP[props.value];
      break;
    case "active":
      meta = props.value
        ? { label: props.activeLabel ?? "Đang hoạt động", variant: "success" }
        : { label: props.inactiveLabel ?? "Tạm ngưng", variant: "secondary" };
      break;
  }

  return (
    <Badge variant={meta.variant} className={props.className}>
      {meta.label}
    </Badge>
  );
}