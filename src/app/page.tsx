import {
  Building2,
  FileCheck2,
  GraduationCap,
  Radar,
  ShieldCheck,
} from "lucide-react";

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

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <header className="mb-14 text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1 text-sm font-medium text-blue-700">
          <ShieldCheck className="h-4 w-4" />
          Nền tảng Multi-Tenant — Next.js + Supabase + Prisma
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          AcadeOS
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-lg text-slate-600">
          Hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề
          nghiệp — sẵn sàng triển khai linh hoạt cho nhiều tổ chức đào tạo.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        {MODULES.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <Icon className="mb-3 h-7 w-7 text-blue-700" />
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
