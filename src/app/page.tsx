import Link from "next/link";
import {
  ArrowRight,
  Building2,
  FileCheck2,
  GraduationCap,
  LogIn,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { OrganizationBrandingSchema } from "@/lib/tenant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const MODULES = [
  {
    icon: Building2,
    title: "Kiến trúc Đa tổ chức (Multi-Tenant)",
    description:
      "Một mã nguồn duy nhất cho nhiều trường đại học, tùy biến nhận diện thương hiệu, thể thức PDF, SLA và ngưỡng cảnh báo qua JSONB.",
  },
  {
    icon: FileCheck2,
    title: "Hành chính một cửa số & QR",
    description:
      "Luồng duyệt đa cấp kèm bộ đếm SLA, đồng bộ trạng thái thời gian thực và cấp phát văn bản PDF gắn mã QR xác thực công khai.",
  },
  {
    icon: GraduationCap,
    title: "Học vụ, NCKH & Cảnh báo sớm",
    description:
      "Quản lý bảng điểm học kỳ, tín chỉ tích lũy, đề tài NCKH và tự động phát hiện nguy cơ học vụ theo 3 mức độ rủi ro.",
  },
  {
    icon: Radar,
    title: "Biểu đồ năng lực số & Nghề nghiệp",
    description:
      "Tổng hợp 5 trục năng lực sinh viên trên thang 0–100, xuất Portfolio công khai và gợi ý cơ hội thực tập phù hợp.",
  },
];

export default async function HomePage() {
  const orgs = await prisma.organization
    .findMany({
      where: { isActive: true },
      orderBy: { slug: "asc" },
      select: { id: true, slug: true, name: true, branding: true },
    })
    .catch(() => []);

  return (
    <main className="mx-auto max-w-5xl px-6 py-14 sm:py-16">
      <header className="mb-12 text-center">
        <Badge variant="brand" className="mb-4 gap-2 px-3.5 py-1 text-sm">
          <ShieldCheck className="size-4" aria-hidden="true" />
          Nền tảng Multi-Tenant — Next.js + Supabase + Prisma
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          AcadeOS
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">
          Hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề
          nghiệp — sẵn sàng triển khai linh hoạt cho nhiều tổ chức đào tạo.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/login">
              <LogIn className="size-4" aria-hidden="true" />
              Đăng nhập hệ thống
            </Link>
          </Button>
          {orgs.map((org) => {
            const branding = OrganizationBrandingSchema.parse(org.branding ?? {});
            return (
              <Button key={org.id} asChild variant="outline" size="lg">
                <Link href={`/org/${org.slug}`}>
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: branding.primaryColor }}
                  />
                  Cổng {branding.shortName}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            );
          })}
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        {MODULES.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-sm"
            >
              <Icon className="mb-3 size-7 text-blue-700" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </article>
          );
        })}
      </section>

      <footer className="mt-14 border-t border-slate-200 pt-6 text-center text-sm text-slate-500">
        Khóa luận tốt nghiệp ngành Hệ thống thông tin — Học viện Hành chính và
        Quản trị công
      </footer>
    </main>
  );
}