import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@prisma/client";

interface SeedUserSpec {
  email: string;
  fullName: string;
  userCode: string;
  role: UserRole;
  orgSlug: "apag" | "demo-uni";
  assignDepartment?: boolean;
  assignClass?: boolean;
  isAdvisorOfClass?: boolean;
}

const SEED_USERS: SeedUserSpec[] = [
  {
    email: "superadmin@acadeos.vn",
    fullName: "Quản trị Hệ thống AcadeOS",
    userCode: "SA-0001",
    role: "SUPER_ADMIN",
    orgSlug: "apag",
  },
  {
    email: "admin@apag.edu.vn",
    fullName: "Nguyễn Văn Quản Trị (APAG)",
    userCode: "APAG-ADM01",
    role: "ORG_ADMIN",
    orgSlug: "apag",
    assignDepartment: true,
  },
  {
    email: "staff@apag.edu.vn",
    fullName: "Trần Thị Chuyên Viên",
    userCode: "APAG-STF01",
    role: "STAFF",
    orgSlug: "apag",
    assignDepartment: true,
  },
  {
    email: "advisor@apag.edu.vn",
    fullName: "TS. Lê Minh Cố Vấn",
    userCode: "APAG-ADV01",
    role: "ADVISOR",
    orgSlug: "apag",
    assignDepartment: true,
    isAdvisorOfClass: true,
  },
  {
    email: "student@apag.edu.vn",
    fullName: "Phạm Hoàng Sinh Viên",
    userCode: "2305HTTT001",
    role: "STUDENT",
    orgSlug: "apag",
    assignDepartment: true,
    assignClass: true,
  },
  {
    email: "admin@demo-uni.edu.vn",
    fullName: "Lê Thị Quản Trị (DEMO-UNI)",
    userCode: "DU-ADM01",
    role: "ORG_ADMIN",
    orgSlug: "demo-uni",
    assignDepartment: true,
  },
  {
    email: "student@demo-uni.edu.vn",
    fullName: "Vũ Đức Anh (DEMO-UNI)",
    userCode: "DU23IT001",
    role: "STUDENT",
    orgSlug: "demo-uni",
    assignDepartment: true,
    assignClass: true,
  },
];

async function findAuthUserIdByEmail(
  supabaseAdmin: SupabaseClient,
  email: string
): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (error) throw error;
  const match = data.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );
  return match?.id ?? null;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const demoPassword = process.env.SEED_USER_PASSWORD ?? "AcadeOS@2027";

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong môi trường."
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: orgs, error: orgError } = await supabaseAdmin
    .from("organizations")
    .select("id, slug, name")
    .in("slug", ["apag", "demo-uni"]);
  if (orgError || !orgs) throw orgError ?? new Error("Không tải được organizations.");

  const { data: departments, error: deptError } = await supabaseAdmin
    .from("departments")
    .select("id, organization_id, code");
  if (deptError || !departments) throw deptError ?? new Error("Không tải được departments.");

  const orgBySlug = new Map(orgs.map((o) => [o.slug, o]));
  const deptByOrgId = new Map<string, string>();
  for (const d of departments) {
    if (!deptByOrgId.has(d.organization_id)) {
      deptByOrgId.set(d.organization_id, d.id);
    }
  }

  // Ensure 1 sample academic class per organization
  const classBySlug = new Map<string, string>();
  for (const slug of ["apag", "demo-uni"] as const) {
    const org = orgBySlug.get(slug);
    if (!org) throw new Error(`Không tìm thấy tổ chức "${slug}".`);
    const deptId = deptByOrgId.get(org.id);
    if (!deptId) throw new Error(`Tổ chức "${slug}" chưa có khoa nào.`);

    const classCode = slug === "apag" ? "2305HTTA" : "DU23IT01";
    const { data: existingClass } = await supabaseAdmin
      .from("academic_classes")
      .select("id")
      .eq("organization_id", org.id)
      .eq("code", classCode)
      .maybeSingle();

    if (existingClass?.id) {
      classBySlug.set(slug, existingClass.id);
    } else {
      const { data: createdClass, error: createClassErr } = await supabaseAdmin
        .from("academic_classes")
        .insert({
          id: crypto.randomUUID(),
          organization_id: org.id,
          department_id: deptId,
          code: classCode,
          cohort: "K23",
        })
        .select("id")
        .single();
      if (createClassErr || !createdClass) throw createClassErr;
      classBySlug.set(slug, createdClass.id);
    }
  }

  for (const spec of SEED_USERS) {
    const org = orgBySlug.get(spec.orgSlug);
    if (!org) throw new Error(`Thiếu tổ chức ${spec.orgSlug}`);

    let userId = await findAuthUserIdByEmail(supabaseAdmin, spec.email);
    if (!userId) {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: spec.email,
        password: demoPassword,
        email_confirm: true,
        app_metadata: {
          role: spec.role,
          org_slug: spec.orgSlug,
        },
        user_metadata: {
          full_name: spec.fullName,
        },
      });
      if (error || !data.user) {
        throw new Error(`Lỗi tạo Auth user ${spec.email}: ${error?.message}`);
      }
      userId = data.user.id;
      console.log(`+ Created Auth user: ${spec.email} (${spec.role})`);
    } else {
      console.log(`= Existing Auth user: ${spec.email} (${spec.role})`);
    }

    const deptId = spec.assignDepartment ? (deptByOrgId.get(org.id) ?? null) : null;
    const classId = spec.assignClass ? (classBySlug.get(spec.orgSlug) ?? null) : null;

    const { error: upsertErr } = await supabaseAdmin.from("profiles").upsert(
      {
        id: userId,
        organization_id: org.id,
        department_id: deptId,
        class_id: classId,
        user_code: spec.userCode,
        email: spec.email,
        full_name: spec.fullName,
        role: spec.role,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    if (upsertErr) {
      throw new Error(`Lỗi upsert profile ${spec.email}: ${upsertErr.message}`);
    }

    if (spec.isAdvisorOfClass) {
      const advisedClassId = classBySlug.get(spec.orgSlug);
      if (advisedClassId) {
        await supabaseAdmin
          .from("academic_classes")
          .update({ advisor_id: userId })
          .eq("id", advisedClassId);
      }
    }
  }

  console.log("Hoàn tất khởi tạo 7 tài khoản kiểm thử (5 vai trò APAG + 2 vai trò DEMO-UNI).");
}

main().catch((err) => {
  console.error("Seed users thất bại:", err);
  process.exit(1);
});