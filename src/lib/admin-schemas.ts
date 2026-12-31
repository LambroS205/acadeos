import { z } from "zod";

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CODE_RE = /^[A-Za-z0-9._-]+$/;

export const COMPETENCY_PILLARS = [
  "FOUNDATION",
  "MAJOR",
  "PUBLIC_ADMIN",
  "DIGITAL_SKILL",
  "RESEARCH_INTEGRATION",
] as const;

export type CompetencyPillarValue = (typeof COMPETENCY_PILLARS)[number];

export const PILLAR_LABELS: Record<CompetencyPillarValue, string> = {
  FOUNDATION: "Kiến thức nền tảng",
  MAJOR: "Chuyên ngành",
  PUBLIC_ADMIN: "Hành chính & Quản trị công",
  DIGITAL_SKILL: "Kỹ năng số & Công nghệ",
  RESEARCH_INTEGRATION: "NCKH & Hội nhập",
};

export const ORG_MANAGEABLE_ROLES = [
  "ORG_ADMIN",
  "STAFF",
  "ADVISOR",
  "STUDENT",
] as const;

export type OrgManageableRole = (typeof ORG_MANAGEABLE_ROLES)[number];

// --- SUPER ADMIN: Organizations ---

export const CreateOrganizationSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug phải có ít nhất 2 ký tự.")
    .max(40, "Slug tối đa 40 ký tự.")
    .regex(SLUG_RE, "Slug chỉ gồm chữ thường, số và dấu gạch ngang (vd: hutech-demo)."),
  name: z.string().trim().min(3, "Tên tổ chức phải có ít nhất 3 ký tự.").max(160),
  customDomain: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .or(z.literal("")),
  shortName: z.string().trim().min(2, "Tên viết tắt tối thiểu 2 ký tự.").max(24),
  governingBody: z.string().trim().min(2, "Vui lòng nhập cơ quan chủ quản.").max(160),
  institutionName: z.string().trim().min(2, "Vui lòng nhập tên in trên văn bản.").max(160),
  primaryColor: z.string().trim().regex(HEX_COLOR_RE, "Màu chủ đạo phải là mã HEX hợp lệ."),
  secondaryColor: z.string().trim().regex(HEX_COLOR_RE, "Màu phụ phải là mã HEX hợp lệ."),
  logoUrl: z.string().trim().optional().or(z.literal("")),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  defaultSlaHours: z.coerce.number().int().min(4).max(720).default(48),
});

export const ProvisionOrgAdminSchema = z.object({
  organizationId: z.string().uuid("ID tổ chức không hợp lệ."),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ."),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  userCode: z
    .string()
    .trim()
    .min(2, "Mã người dùng tối thiểu 2 ký tự.")
    .max(32)
    .regex(CODE_RE, "Mã chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang."),
  password: z.string().min(8, "Mật khẩu tạm phải có ít nhất 8 ký tự.").max(72),
});

// --- ORG ADMIN: Settings (Branding + Settings JSONB) ---

export const UpdateOrgSettingsSchema = z.object({
  name: z.string().trim().min(3, "Tên tổ chức tối thiểu 3 ký tự.").max(160),
  primaryColor: z.string().trim().regex(HEX_COLOR_RE, "Mã màu chủ đạo không hợp lệ."),
  secondaryColor: z.string().trim().regex(HEX_COLOR_RE, "Mã màu phụ không hợp lệ."),
  logoUrl: z.string().trim().optional().or(z.literal("")),
  governingBody: z.string().trim().min(2).max(160),
  institutionName: z.string().trim().min(2).max(160),
  shortName: z.string().trim().min(2).max(24),
  pdfFooterText: z.string().trim().min(2).max(200),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  defaultSlaHours: z.coerce.number().int().min(4).max(720),
  maxUploadMb: z.coerce.number().int().min(1).max(20),
  weightFoundation: z.coerce.number().min(0.1).max(5),
  weightMajor: z.coerce.number().min(0.1).max(5),
  weightPublicAdmin: z.coerce.number().min(0.1).max(5),
  weightDigitalSkill: z.coerce.number().min(0.1).max(5),
  weightResearch: z.coerce.number().min(0.1).max(5),
  lowGpaDrop: z.coerce.number().min(0.1).max(4),
  mediumGpaDrop: z.coerce.number().min(0.1).max(4),
  criticalCumulativeGpa4: z.coerce.number().min(0.5).max(4),
  lowAbsencePct: z.coerce.number().min(1).max(100),
  mediumAbsencePct: z.coerce.number().min(1).max(100),
  criticalAbsencePct: z.coerce.number().min(1).max(100),
  mediumFailedCredits: z.coerce.number().int().min(1).max(60),
  criticalFailedCredits: z.coerce.number().int().min(1).max(60),
});

// --- ORG ADMIN: Departments ---

export const DepartmentInputSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Mã khoa tối thiểu 2 ký tự.")
    .max(24)
    .regex(CODE_RE, "Mã khoa chỉ gồm chữ, số và dấu - / _."),
  name: z.string().trim().min(3, "Tên khoa/đơn vị tối thiểu 3 ký tự.").max(160),
});

// --- ORG ADMIN: Academic Classes ---

export const AcademicClassInputSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Mã lớp tối thiểu 2 ký tự.")
    .max(32)
    .regex(CODE_RE, "Mã lớp không hợp lệ."),
  cohort: z.string().trim().min(2, "Khóa học tối thiểu 2 ký tự.").max(24),
  departmentId: z.string().uuid("Vui lòng chọn khoa quản lý."),
  advisorId: z.string().uuid().optional().or(z.literal("")),
});

// --- ORG ADMIN: Academic Terms ---

export const AcademicTermInputSchema = z
  .object({
    id: z.string().uuid().optional().or(z.literal("")),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, "Mã học kỳ tối thiểu 3 ký tự.")
      .max(32)
      .regex(CODE_RE, "Mã học kỳ không hợp lệ."),
    name: z.string().trim().min(3, "Tên học kỳ tối thiểu 3 ký tự.").max(120),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày bắt đầu không hợp lệ."),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày kết thúc không hợp lệ."),
    isCurrent: z.boolean().default(false),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: "Ngày kết thúc phải sau ngày bắt đầu.",
    path: ["endDate"],
  });

// --- ORG ADMIN: Courses ---

export const CourseInputSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Mã học phần tối thiểu 2 ký tự.")
    .max(24)
    .regex(CODE_RE, "Mã học phần không hợp lệ."),
  name: z.string().trim().min(3, "Tên học phần tối thiểu 3 ký tự.").max(160),
  credits: z.coerce.number().int().min(1, "Số tín chỉ từ 1 đến 15.").max(15),
  departmentId: z.string().uuid("Vui lòng chọn khoa phụ trách."),
  pillar: z.enum(COMPETENCY_PILLARS, {
    message: "Vui lòng chọn 1 trong 5 trục năng lực số.",
  }),
});

// --- ORG ADMIN: Users & CSV Student Import ---

export const CreateOrgUserSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ."),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  userCode: z
    .string()
    .trim()
    .min(2, "Mã sinh viên/cán bộ tối thiểu 2 ký tự.")
    .max(32)
    .regex(CODE_RE, "Mã chỉ gồm chữ, số và dấu - / _ / ."),
  role: z.enum(ORG_MANAGEABLE_ROLES, {
    message: "Vai trò không hợp lệ trong phạm vi tổ chức.",
  }),
  password: z.string().min(8, "Mật khẩu tạm phải có ít nhất 8 ký tự.").max(72),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  classId: z.string().uuid().optional().or(z.literal("")),
});

export const UpdateOrgUserSchema = z.object({
  userId: z.string().uuid("ID người dùng không hợp lệ."),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  userCode: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(CODE_RE, "Mã người dùng không hợp lệ."),
  role: z.enum(ORG_MANAGEABLE_ROLES),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  classId: z.string().uuid().optional().or(z.literal("")),
});

export const CsvStudentRowSchema = z.object({
  userCode: z.string().trim().min(2).max(32).regex(CODE_RE, "MSSV không hợp lệ."),
  fullName: z.string().trim().min(2, "Thiếu họ tên.").max(120),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ."),
  departmentCode: z.string().trim().toUpperCase().optional().or(z.literal("")),
  classCode: z.string().trim().toUpperCase().optional().or(z.literal("")),
  password: z.string().min(8).max(72).optional().or(z.literal("")),
});

export type CsvStudentRow = z.infer<typeof CsvStudentRowSchema>;

export interface ParsedCsvResult {
  rows: Array<{ line: number; data: CsvStudentRow }>;
  errors: Array<{ line: number; message: string }>;
}

/**
 * Pure RFC-4180-friendly CSV parser for student bulk import.
 * Expected header (case-insensitive): user_code,full_name,email,department_code,class_code[,password]
 */
export function parseStudentsCsv(rawText: string, maxRows = 200): ParsedCsvResult {
  const cleaned = rawText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    return { rows: [], errors: [{ line: 1, message: "Nội dung CSV trống." }] };
  }

  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          message: "Tệp CSV phải có dòng tiêu đề và ít nhất 1 dòng sinh viên.",
        },
      ],
    };
  }

  const splitCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxCode = headers.indexOf("user_code");
  const idxName = headers.indexOf("full_name");
  const idxEmail = headers.indexOf("email");
  const idxDept = headers.indexOf("department_code");
  const idxClass = headers.indexOf("class_code");
  const idxPass = headers.indexOf("password");

  if (idxCode === -1 || idxName === -1 || idxEmail === -1) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          message:
            "Thiếu cột bắt buộc. Tiêu đề chuẩn: user_code,full_name,email,department_code,class_code",
        },
      ],
    };
  }

  const rows: Array<{ line: number; data: CsvStudentRow }> = [];
  const errors: Array<{ line: number; message: string }> = [];

  const dataLines = lines.slice(1);
  if (dataLines.length > maxRows) {
    return {
      rows: [],
      errors: [
        {
          line: 1,
          message: `Vượt quá giới hạn tối đa ${maxRows} sinh viên mỗi lần nhập.`,
        },
      ],
    };
  }

  const seenEmails = new Set<string>();
  dataLines.forEach((rawLine, index) => {
    const lineNum = index + 2;
    const cols = splitCsvLine(rawLine);
    const candidate = {
      userCode: cols[idxCode] ?? "",
      fullName: cols[idxName] ?? "",
      email: cols[idxEmail] ?? "",
      departmentCode: idxDept >= 0 ? (cols[idxDept] ?? "") : "",
      classCode: idxClass >= 0 ? (cols[idxClass] ?? "") : "",
      password: idxPass >= 0 ? (cols[idxPass] ?? "") : "",
    };

    const parsed = CsvStudentRowSchema.safeParse(candidate);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join("; ");
      errors.push({ line: lineNum, message: msg });
      return;
    }

    if (seenEmails.has(parsed.data.email)) {
      errors.push({
        line: lineNum,
        message: `Email trùng lặp trong tệp CSV: ${parsed.data.email}`,
      });
      return;
    }

    seenEmails.add(parsed.data.email);
    rows.push({ line: lineNum, data: parsed.data });
  });

  return { rows, errors };
}