# Kiến trúc Đa Tổ chức (Multi-Tenant) cho AcadeOS

> **Mục tiêu:** Cho phép triển khai **AcadeOS** cho nhiều trường đại học, học viện hoặc cơ sở đào tạo khác nhau trên **một mã nguồn duy nhất**, tối ưu hóa chi phí vận hành trên hạ tầng **Vercel + Supabase (Free Tier)**.

---

## 1. Chiến lược cô lập dữ liệu (Data Isolation)

AcadeOS sử dụng mô hình **Shared Database, Shared Schema với `organization_id` kết hợp PostgreSQL Row Level Security (RLS)**:

- **Khóa định danh tổ chức bắt buộc:** Mọi bảng nghiệp vụ (14/14 bảng trừ bảng gốc `organizations`) đều chứa cột `organization_id uuid not null` có khóa ngoại trỏ tới `organizations(id)` và chỉ mục tổng hợp `CREATE INDEX ... ON table (organization_id, ...)`.
- **Cô lập hai tầng (Defense in Depth):**
  1. **Tầng ứng dụng (`Next.js Middleware` + Server Actions):** Đọc `organization_id` và `role` từ hồ sơ phiên đăng nhập hợp lệ, kiểm tra quyền truy cập tuyến đường và luôn truyền `organizationId` vào mọi truy vấn Prisma.
  2. **Tầng cơ sở dữ liệu (`Supabase PostgreSQL RLS`):** Kích hoạt `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` trên toàn bộ 15 bảng, sử dụng hàm trợ giúp `SECURITY DEFINER` đặt trong schema riêng `private` (`private.current_org_id()`, `private.current_role()`) để đảm bảo kể cả khi ứng dụng có lỗi truy vấn thì dữ liệu giữa hai trường vẫn tuyệt đối không thể rò rỉ chéo.
- **Tối ưu hiệu năng RLS:** Mọi chính sách đều bọc lời gọi `auth.uid()` và hàm `private.*()` trong subquery `(select ...)` để PostgreSQL đánh giá một lần duy nhất cho mỗi truy vấn thay vì từng dòng dữ liệu.

---

## 2. Cấu hình White-Label & Quy chế động theo tổ chức (`JSONB`)

Mỗi bản ghi trong bảng `organizations` lưu trữ toàn bộ nhận diện thương hiệu và quy chế đào tạo riêng mà **không cần sửa mã nguồn**:

### 2.1. `branding` (Nhận diện thương hiệu & thể thức văn bản PDF)

```json
{
  "primaryColor": "#1d4ed8",
  "secondaryColor": "#0f172a",
  "logoUrl": "/logos/apag-logo.png",
  "governingBody": "HỌC VIỆN CHÍNH TRỊ QUỐC GIA HỒ CHÍ MINH",
  "institutionName": "HỌC VIỆN HÀNH CHÍNH VÀ QUẢN TRỊ CÔNG",
  "shortName": "APAG",
  "pdfFooterText": "Văn bản điện tử được cấp phát qua hệ thống AcadeOS",
  "address": "77 Nguyễn Chí Thanh, Đống Đa, Hà Nội",
  "website": "https://apag.edu.vn"
}
```

### 2.2. `settings` (SLA, trọng số Biểu đồ năng lực số & ngưỡng Cảnh báo sớm)

```json
{
  "defaultSlaHours": 48,
  "maxUploadMb": 5,
  "competencyWeights": {
    "FOUNDATION": 1.0,
    "MAJOR": 1.0,
    "PUBLIC_ADMIN": 1.0,
    "DIGITAL_SKILL": 1.0,
    "RESEARCH_INTEGRATION": 1.0
  },
  "researchPoints": {
    "PAPER_OR_PROJECT": 25,
    "AWARD": 20,
    "CERTIFICATE": 15,
    "INTERNSHIP": 20
  },
  "earlyWarning": {
    "lowGpaDrop": 0.3,
    "mediumGpaDrop": 0.6,
    "criticalCumulativeGpa4": 2.0,
    "lowAbsencePct": 10,
    "mediumAbsencePct": 15,
    "criticalAbsencePct": 20,
    "mediumFailedCredits": 6,
    "criticalFailedCredits": 12
  }
}
```

---

## 3. Phân quyền 6 vai trò (RBAC)

| Vai trò (`UserRole`) | Phạm vi dữ liệu | Quyền hạn cốt lõi |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Toàn nền tảng | Tạo/quản lý nhiều tổ chức (`organizations`), cấp tài khoản `ORG_ADMIN`, giám sát vận hành chung. |
| `ORG_ADMIN` | Trong 1 `organization_id` | Cấu hình `branding`/`settings`, quản lý khoa/lớp, tài khoản, danh mục thủ tục, SLA và xem Dashboard tổng quan. |
| `STAFF` | Trong 1 `organization_id` | Tiếp nhận, thẩm định, yêu cầu bổ sung, phê duyệt hồ sơ một cửa; cấp văn bản PDF gắn QR; cập nhật học vụ & cơ hội nghề nghiệp. |
| `ADVISOR` | Trong 1 `organization_id` | Theo dõi lớp cố vấn, nhận cảnh báo sớm học vụ, xem Biểu đồ năng lực số sinh viên, sơ duyệt hồ sơ liên quan & hướng dẫn NCKH. |
| `STUDENT` | Hồ sơ riêng trong `organization_id` | Nộp đơn một cửa, theo dõi thời gian thực, tải PDF; xem bảng điểm, Biểu đồ năng lực số, chia sẻ portfolio nghề nghiệp & xem cơ hội thực tập. |
| `PUBLIC` | Chỉ qua hàm `SECURITY DEFINER` | Xác thực văn bản PDF qua mã QR tại `/verify/[code]` và xem hồ sơ năng lực số công khai tại `/portfolio/[token]`. |

---

## 4. Cơ chế định tuyến tổ chức (Thân thiện Vercel Free Tier)

Để không phụ thuộc vào wildcard DNS trả phí, AcadeOS hỗ trợ 3 cơ chế nhận diện tổ chức theo thứ tự ưu tiên:

1. **Từ phiên đăng nhập (`profiles.organization_id`):** Áp dụng cho toàn bộ cổng nội bộ (`/student`, `/advisor`, `/staff`, `/admin`, `/super-admin`).
2. **Từ tham số đường dẫn (`slug`):** Ví dụ `/org/apag` hoặc `/org/demo-uni` cho trang giới thiệu/đăng nhập theo từng trường.
3. **Từ tên miền tùy chỉnh (`custom_domain`):** Khi một tổ chức kết nối domain riêng, hàm `resolveOrganizationByHost()` tra cứu cột `organizations.custom_domain`.

---

## 5. Quy trình triển khai nhanh cho một tổ chức mới (Onboarding)

1. Khởi tạo bản ghi mới trong `organizations` (với `slug`, `name`, `branding`, `settings`) qua giao diện `SUPER_ADMIN` hoặc bổ sung cấu hình vào `prisma/seed.ts`.
2. Tạo tài khoản `ORG_ADMIN` đầu tiên trên Supabase Auth và gắn `profiles.organization_id` + `role = 'ORG_ADMIN'`.
3. `ORG_ADMIN` đăng nhập vào `/admin` để tạo danh sách Khoa/Viện, Học kỳ, Lớp học, Biểu mẫu thủ tục kèm SLA, và đăng tải cơ hội thực tập/nghề nghiệp.
4. Mọi người dùng mới thuộc tổ chức đó tự động kế thừa nhận diện thương hiệu, thể thức PDF và bộ quy tắc cảnh báo sớm/năng lực số riêng của tổ chức.
