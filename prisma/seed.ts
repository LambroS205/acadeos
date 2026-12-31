import {
  CompetencyPillar,
  OpportunityType,
  PrismaClient,
} from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_SETTINGS = {
  defaultSlaHours: 48,
  maxUploadMb: 5,
  competencyWeights: {
    FOUNDATION: 1.0,
    MAJOR: 1.0,
    PUBLIC_ADMIN: 1.0,
    DIGITAL_SKILL: 1.0,
    RESEARCH_INTEGRATION: 1.0,
  },
  researchPoints: {
    PAPER_OR_PROJECT: 25,
    AWARD: 20,
    CERTIFICATE: 15,
    INTERNSHIP: 20,
  },
  earlyWarning: {
    lowGpaDrop: 0.3,
    mediumGpaDrop: 0.6,
    criticalCumulativeGpa4: 2.0,
    lowAbsencePct: 10,
    mediumAbsencePct: 15,
    criticalAbsencePct: 20,
    mediumFailedCredits: 6,
    criticalFailedCredits: 12,
  },
};

const ORGANIZATIONS = [
  {
    slug: "apag",
    name: "Học viện Hành chính và Quản trị công",
    branding: {
      primaryColor: "#1d4ed8",
      secondaryColor: "#0f172a",
      logoUrl: "/logos/apag-logo.png",
      governingBody: "HỌC VIỆN CHÍNH TRỊ QUỐC GIA HỒ CHÍ MINH",
      institutionName: "HỌC VIỆN HÀNH CHÍNH VÀ QUẢN TRỊ CÔNG",
      shortName: "APAG",
      pdfFooterText: "Văn bản điện tử xác thực qua hệ sinh thái AcadeOS",
      address: "77 Nguyễn Chí Thanh, Đống Đa, Hà Nội",
      website: "https://apag.edu.vn",
    },
    department: { code: "KHLNNTH", name: "Khoa Khoa học liên ngành - Ngoại ngữ - Tin học" },
    term: {
      code: "2026-2027-HK1",
      name: "Học kỳ 1 năm học 2026 - 2027",
      startDate: new Date("2026-09-01"),
      endDate: new Date("2027-01-15"),
    },
    courses: [
      { code: "CS101", name: "Cơ sở dữ liệu", credits: 3, pillar: CompetencyPillar.FOUNDATION },
      { code: "IS301", name: "Phân tích thiết kế hệ thống thông tin", credits: 3, pillar: CompetencyPillar.MAJOR },
      { code: "PA201", name: "Quản lý hành chính nhà nước và công vụ số", credits: 3, pillar: CompetencyPillar.PUBLIC_ADMIN },
      { code: "DS202", name: "Phát triển ứng dụng web hiện đại", credits: 3, pillar: CompetencyPillar.DIGITAL_SKILL },
      { code: "RS401", name: "Phương pháp nghiên cứu khoa học ngành HTTT", credits: 2, pillar: CompetencyPillar.RESEARCH_INTEGRATION },
    ],
    procedures: [
      { code: "GXNSV", name: "Giấy xác nhận sinh viên", slaHours: 24, requiresAdvisor: false, feeAmount: 0 },
      { code: "GVVNH", name: "Giấy xác nhận vay vốn ngân hàng", slaHours: 48, requiresAdvisor: false, feeAmount: 0 },
      { code: "GGTTH", name: "Giấy giới thiệu thực tập", slaHours: 48, requiresAdvisor: true, feeAmount: 0 },
      { code: "PKD", name: "Đơn phúc khảo điểm học phần", slaHours: 72, requiresAdvisor: false, feeAmount: 20000 },
    ],
    opportunity: {
      title: "Thực tập sinh Phân tích Nghiệp vụ & GovTech",
      companyName: "Trung tâm Chuyển đổi số Khối công",
      type: OpportunityType.INTERNSHIP,
      targetPillar: CompetencyPillar.PUBLIC_ADMIN,
      minScore: 70,
      location: "Hà Nội",
    },
  },
  {
    slug: "demo-uni",
    name: "Trường Đại học Công nghệ Mẫu",
    branding: {
      primaryColor: "#047857",
      secondaryColor: "#064e3b",
      logoUrl: "/logos/demo-uni-logo.png",
      governingBody: "BỘ GIÁO DỤC VÀ ĐÀO TẠO",
      institutionName: "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ MẪU",
      shortName: "DEMO-UNI",
      pdfFooterText: "Xác thực văn bản điện tử qua cổng AcadeOS Multi-Tenant",
      address: "Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội",
      website: "https://demo-uni.example.edu.vn",
    },
    department: { code: "FIT", name: "Khoa Công nghệ thông tin" },
    term: {
      code: "2026-2027-HK1",
      name: "Học kỳ 20261",
      startDate: new Date("2026-09-07"),
      endDate: new Date("2027-01-20"),
    },
    courses: [
      { code: "IT101", name: "Cấu trúc dữ liệu và giải thuật", credits: 4, pillar: CompetencyPillar.FOUNDATION },
      { code: "SE301", name: "Kỹ nghệ phần mềm", credits: 3, pillar: CompetencyPillar.MAJOR },
      { code: "MG201", name: "Quản trị dự án công nghệ số", credits: 3, pillar: CompetencyPillar.PUBLIC_ADMIN },
      { code: "AI305", name: "Kỹ năng dữ liệu và điện toán đám mây", credits: 3, pillar: CompetencyPillar.DIGITAL_SKILL },
      { code: "RM401", name: "Đồ án nghiên cứu ứng dụng", credits: 2, pillar: CompetencyPillar.RESEARCH_INTEGRATION },
    ],
    procedures: [
      { code: "GXNSV", name: "Xác nhận đang theo học", slaHours: 24, requiresAdvisor: false, feeAmount: 0 },
      { code: "GGTTH", name: "Cấp giấy giới thiệu thực tập doanh nghiệp", slaHours: 36, requiresAdvisor: true, feeAmount: 0 },
    ],
    opportunity: {
      title: "Thực tập sinh Full-stack Next.js & Supabase",
      companyName: "Công ty Giải pháp Số Mẫu",
      type: OpportunityType.INTERNSHIP,
      targetPillar: CompetencyPillar.DIGITAL_SKILL,
      minScore: 72,
      location: "Hà Nội / Remote",
    },
  },
];

async function main() {
  for (const cfg of ORGANIZATIONS) {
    const org = await prisma.organization.upsert({
      where: { slug: cfg.slug },
      update: {
        name: cfg.name,
        branding: cfg.branding,
        settings: DEFAULT_SETTINGS,
        isActive: true,
      },
      create: {
        slug: cfg.slug,
        name: cfg.name,
        branding: cfg.branding,
        settings: DEFAULT_SETTINGS,
        isActive: true,
      },
    });

    const dept = await prisma.department.upsert({
      where: {
        organizationId_code: { organizationId: org.id, code: cfg.department.code },
      },
      update: { name: cfg.department.name },
      create: {
        organizationId: org.id,
        code: cfg.department.code,
        name: cfg.department.name,
      },
    });

    await prisma.academicTerm.upsert({
      where: {
        organizationId_code: { organizationId: org.id, code: cfg.term.code },
      },
      update: {
        name: cfg.term.name,
        startDate: cfg.term.startDate,
        endDate: cfg.term.endDate,
        isCurrent: true,
      },
      create: {
        organizationId: org.id,
        code: cfg.term.code,
        name: cfg.term.name,
        startDate: cfg.term.startDate,
        endDate: cfg.term.endDate,
        isCurrent: true,
      },
    });

    for (const c of cfg.courses) {
      await prisma.course.upsert({
        where: {
          organizationId_code: { organizationId: org.id, code: c.code },
        },
        update: { name: c.name, credits: c.credits, pillar: c.pillar, departmentId: dept.id },
        create: {
          organizationId: org.id,
          departmentId: dept.id,
          code: c.code,
          name: c.name,
          credits: c.credits,
          pillar: c.pillar,
        },
      });
    }

    for (const proc of cfg.procedures) {
      await prisma.procedureTemplate.upsert({
        where: {
          organizationId_code: { organizationId: org.id, code: proc.code },
        },
        update: {
          name: proc.name,
          slaHours: proc.slaHours,
          requiresAdvisor: proc.requiresAdvisor,
          feeAmount: proc.feeAmount,
          isActive: true,
        },
        create: {
          organizationId: org.id,
          code: proc.code,
          name: proc.name,
          slaHours: proc.slaHours,
          requiresAdvisor: proc.requiresAdvisor,
          feeAmount: proc.feeAmount,
          isActive: true,
        },
      });
    }

    const existingOpp = await prisma.careerOpportunity.findFirst({
      where: { organizationId: org.id, title: cfg.opportunity.title },
    });
    if (!existingOpp) {
      await prisma.careerOpportunity.create({
        data: {
          organizationId: org.id,
          title: cfg.opportunity.title,
          companyName: cfg.opportunity.companyName,
          type: cfg.opportunity.type,
          targetPillar: cfg.opportunity.targetPillar,
          minScore: cfg.opportunity.minScore,
          location: cfg.opportunity.location,
          isActive: true,
        },
      });
    }

    console.log(`Seeded organization: ${org.slug} (${org.id})`);
  }
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
