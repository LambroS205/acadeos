# AcadeOS — Hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề nghiệp

Nền tảng web quản trị đại học số hợp nhất theo kiến trúc **Đa tổ chức (Multi-Tenant)**, cho phép triển khai nhanh cho nhiều trường đại học/học viện trên một mã nguồn duy nhất với hạ tầng **Vercel + Supabase (Free Tier)**.

## Tính năng cốt lõi

- **Đa tổ chức (Multi-Tenant White-Label):** Cô lập dữ liệu chặt chẽ bằng `organization_id` kết hợp **PostgreSQL Row Level Security (RLS)**, tùy biến nhận diện thương hiệu/thể thức PDF và quy chế SLA/cảnh báo sớm qua `JSONB`.
- **Hành chính một cửa số:** Danh mục thủ tục động, luồng duyệt đa cấp (`DRAFT → SUBMITTED → IN_REVIEW → NEED_REVISION / APPROVED → ISSUED / REJECTED`), cập nhật thời gian thực và xác thực PDF gắn mã QR tại `/verify/[code]`.
- **Học vụ, NCKH & Kết nối nghề nghiệp:** Bảng điểm theo học kỳ, Biểu đồ năng lực số 5 trục (`[0–100]`), Portfolio công khai tại `/portfolio/[token]`, cơ hội thực tập/việc làm phù hợp và hệ thống cảnh báo sớm học vụ 3 mức độ.

## Khởi chạy nhanh

1. Cài đặt phụ thuộc: `npm install`
2. Sao chép `.env.example` thành `.env` và điền thông tin Supabase/PostgreSQL.
3. Kiểm tra & đẩy lược đồ CSDL:
   - `npx prisma validate`
   - `npx prisma db push`
   - Chạy `supabase/rls-policies.sql` trong Supabase SQL Editor.
   - `npm run db:seed` (khởi tạo 2 tổ chức mẫu: `apag` và `demo-uni`).
4. Chạy môi trường phát triển: `npm run dev`

## Tài liệu dự án

Xem đầy đủ chỉ mục tại [docs/README.md](docs/README.md), gồm:
- [Kiến trúc Đa tổ chức (Multi-Tenant)](docs/02-ky-thuat/multi-tenant-architecture.md)
- [Sơ đồ UML & ERD (15 bảng)](docs/06-design/acadeos-uml-erd.md)
- [Trình xem sơ đồ trực quan HTML](docs/06-design/acadeos-diagrams.html)
