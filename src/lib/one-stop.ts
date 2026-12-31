import type { RequestStatus, UserRole } from "@prisma/client";
import { z } from "zod";

// ============================================================
// 1. STRICT STATE MACHINE (acadeos-invariants.md)
// ============================================================

export const TERMINAL_REQUEST_STATUSES: readonly RequestStatus[] = [
  "ISSUED",
  "REJECTED",
];

export const ALLOWED_TRANSITIONS: Record<RequestStatus, readonly RequestStatus[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["IN_REVIEW"],
  IN_REVIEW: ["NEED_REVISION", "APPROVED", "REJECTED"],
  NEED_REVISION: ["SUBMITTED"],
  APPROVED: ["ISSUED"],
  ISSUED: [],
  REJECTED: [],
};

export function isTerminalStatus(status: RequestStatus): boolean {
  return TERMINAL_REQUEST_STATUSES.includes(status);
}

export function canTransitionStatus(params: {
  from: RequestStatus;
  to: RequestStatus;
  role: UserRole;
  note?: string | null;
}): { ok: true } | { ok: false; reason: string } {
  const { from, to, role, note } = params;

  if (isTerminalStatus(from)) {
    return {
      ok: false,
      reason: "Hồ sơ đã phát hành hoặc đã từ chối không thể chỉnh sửa hay chuyển trạng thái.",
    };
  }

  const allowedTargets = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowedTargets.includes(to)) {
    return {
      ok: false,
      reason: `Không cho phép chuyển trạng thái từ ${from} sang ${to}.`,
    };
  }

  // Role constraints per transition
  if ((from === "DRAFT" || from === "NEED_REVISION") && to === "SUBMITTED") {
    if (role !== "STUDENT") {
      return { ok: false, reason: "Chỉ sinh viên chủ hồ sơ mới được nộp hoặc bổ sung hồ sơ." };
    }
  }

  if (from === "SUBMITTED" && to === "IN_REVIEW") {
    if (!["STAFF", "ADVISOR", "ORG_ADMIN"].includes(role)) {
      return { ok: false, reason: "Bạn không có quyền tiếp nhận thẩm định hồ sơ." };
    }
  }

  if (from === "IN_REVIEW" && to === "NEED_REVISION") {
    if (!["STAFF", "ADVISOR", "ORG_ADMIN"].includes(role)) {
      return { ok: false, reason: "Bạn không có quyền yêu cầu bổ sung hồ sơ." };
    }
    if (!note || note.trim().length < 5) {
      return {
        ok: false,
        reason: "Bắt buộc nhập lý do yêu cầu bổ sung (tối thiểu 5 ký tự).",
      };
    }
  }

  if (from === "IN_REVIEW" && (to === "APPROVED" || to === "REJECTED")) {
    if (!["STAFF", "ORG_ADMIN"].includes(role)) {
      return {
        ok: false,
        reason: "Chỉ Chuyên viên phòng ban hoặc Quản trị tổ chức mới có quyền phê duyệt/từ chối.",
      };
    }
    if (to === "REJECTED" && (!note || note.trim().length < 5)) {
      return {
        ok: false,
        reason: "Bắt buộc nhập lý do từ chối hồ sơ (tối thiểu 5 ký tự).",
      };
    }
  }

  if (from === "APPROVED" && to === "ISSUED") {
    if (!["STAFF", "ORG_ADMIN"].includes(role)) {
      return { ok: false, reason: "Chỉ Chuyên viên phòng ban mới có quyền cấp phát văn bản PDF." };
    }
  }

  return { ok: true };
}

// ============================================================
// 2. SLA CALCULATOR
// ============================================================

export type SlaState = "ON_TIME" | "DUE_SOON" | "OVERDUE" | "COMPLETED";

export interface SlaStatusInfo {
  state: SlaState;
  remainingHours: number;
  label: string;
}

export function computeSlaStatus(
  dueAt: Date | string,
  status: RequestStatus,
  now: Date = new Date()
): SlaStatusInfo {
  if (status === "ISSUED" || status === "REJECTED") {
    return { state: "COMPLETED", remainingHours: 0, label: "Đã hoàn tất" };
  }
  if (status === "DRAFT") {
    return { state: "ON_TIME", remainingHours: 0, label: "Chưa nộp" };
  }

  const due = typeof dueAt === "string" ? new Date(dueAt) : dueAt;
  const diffMs = due.getTime() - now.getTime();
  const diffHours = Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10;

  if (diffMs < 0) {
    const overdueHrs = Math.max(1, Math.ceil(Math.abs(diffHours)));
    return {
      state: "OVERDUE",
      remainingHours: diffHours,
      label: `Quá hạn ${overdueHrs} giờ`,
    };
  }

  if (diffHours <= 6) {
    const leftHrs = Math.max(1, Math.ceil(diffHours));
    return {
      state: "DUE_SOON",
      remainingHours: diffHours,
      label: `Sắp đến hạn (còn ${leftHrs}h)`,
    };
  }

  const leftHrs = Math.ceil(diffHours);
  return {
    state: "ON_TIME",
    remainingHours: diffHours,
    label: `Còn ${leftHrs} giờ`,
  };
}

// ============================================================
// 3. DYNAMIC FORM SCHEMA & UPLOAD VALIDATION
// ============================================================

export const FormFieldDefinitionSchema = z.object({
  name: z.string().trim().min(1).max(40).regex(/^[a-zA-Z0-9_]+$/),
  label: z.string().trim().min(1).max(120),
  type: z.enum(["text", "textarea", "date", "select"]).default("text"),
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(160).optional(),
  options: z.array(z.string().trim().min(1)).optional(),
});

export type FormFieldDefinition = z.infer<typeof FormFieldDefinitionSchema>;

const DEFAULT_FORM_FIELDS: FormFieldDefinition[] = [
  {
    name: "reason",
    label: "Mục đích / Lý do đề nghị",
    type: "textarea",
    required: true,
    placeholder: "Nhập rõ mục đích sử dụng văn bản hoặc nội dung đề nghị...",
  },
  {
    name: "contactPhone",
    label: "Số điện thoại liên hệ",
    type: "text",
    required: false,
    placeholder: "VD: 0912345678",
  },
];

export function parseProcedureFormSchema(raw: unknown): FormFieldDefinition[] {
  if (Array.isArray(raw) && raw.length > 0) {
    const parsed = z.array(FormFieldDefinitionSchema).safeParse(raw);
    if (parsed.success && parsed.data.length > 0) return parsed.data;
  }
  if (
    raw &&
    typeof raw === "object" &&
    "fields" in raw &&
    Array.isArray((raw as { fields: unknown }).fields)
  ) {
    const parsed = z
      .array(FormFieldDefinitionSchema)
      .safeParse((raw as { fields: unknown }).fields);
    if (parsed.success && parsed.data.length > 0) return parsed.data;
  }
  return DEFAULT_FORM_FIELDS;
}

export const ALLOWED_EVIDENCE_MIMES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export function validateEvidenceFileMeta(params: {
  size: number;
  type: string;
  name: string;
  maxMb?: number;
}): { ok: true } | { ok: false; error: string } {
  const maxMb = params.maxMb ?? 5;
  const maxBytes = maxMb * 1024 * 1024;
  if (params.size <= 0) {
    return { ok: false, error: "Tệp minh chứng rỗng." };
  }
  if (params.size > maxBytes) {
    return {
      ok: false,
      error: `Tệp "${params.name}" vượt quá giới hạn tối đa ${maxMb}MB.`,
    };
  }
  if (
    !(ALLOWED_EVIDENCE_MIMES as readonly string[]).includes(params.type)
  ) {
    return {
      ok: false,
      error: "Chỉ chấp nhận tệp định dạng PDF, PNG, JPG hoặc WEBP.",
    };
  }
  return { ok: true };
}

export function generateRequestCode(orgShortName: string): string {
  const prefix = orgShortName.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6) || "ORG";
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-REQ-${ym}-${rand}`;
}

export function generateDocumentCode(orgShortName: string): string {
  const prefix = orgShortName.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 6) || "ORG";
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-DOC-${ym}-${rand}`;
}

export function buildSimulatedVietQrContent(params: {
  orgShortName: string;
  procedureCode: string;
  studentCode: string;
  amount: number;
}): {
  qrPayload: string;
  transferNote: string;
  bankName: string;
  accountNo: string;
  accountName: string;
} {
  const transferNote = `${params.orgShortName} ${params.procedureCode} ${params.studentCode}`.toUpperCase();
  return {
    qrPayload: `VIETQR|DEMO|BIDV|1234567890|${params.amount}|${transferNote}`,
    transferNote,
    bankName: "BIDV (Mô phỏng VietQR AcadeOS)",
    accountNo: "1234 5678 9012",
    accountName: `TAI KHOAN THU LE PHI ${params.orgShortName.toUpperCase()}`,
  };
}

// ============================================================
// 4. ZOD SCHEMAS FOR PROCEDURES & REQUESTS
// ============================================================

export const ProcedureTemplateInputSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Mã thủ tục tối thiểu 2 ký tự.")
    .max(24)
    .regex(/^[A-Z0-9_-]+$/, "Mã thủ tục chỉ gồm chữ hoa, số và dấu - / _."),
  name: z.string().trim().min(3, "Tên thủ tục tối thiểu 3 ký tự.").max(160),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  slaHours: z.coerce.number().int().min(4, "SLA từ 4 đến 720 giờ.").max(720),
  requiresAdvisor: z.boolean().default(false),
  feeAmount: z.coerce.number().min(0, "Lệ phí không được âm.").max(50000000),
  isActive: z.boolean().default(true),
  formSchemaJson: z.string().trim().optional().or(z.literal("")),
});

export const ReviewActionSchema = z.object({
  requestId: z.string().uuid("ID hồ sơ không hợp lệ."),
  nextStatus: z.enum(["IN_REVIEW", "NEED_REVISION", "APPROVED", "REJECTED"]),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});