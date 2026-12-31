# AcadeOS — Hệ điều hành Đại học Số hợp nhất (Smart Campus Ecosystem)

> **Loại tài liệu:** Project Specification & Technical Context  
> **Bối cảnh:** Khóa luận tốt nghiệp ngành Hệ thống thông tin — Học viện Hành chính và Quản trị công  
> **Mục tiêu:** Cung cấp ngữ cảnh đầy đủ về nghiệp vụ, phạm vi triển khai và kiến trúc công nghệ để phát triển sản phẩm web hoàn chỉnh, tối ưu hóa cho môi trường hosting miễn phí (Vercel + Supabase).

---

## 1. Tổng quan dự án (Project Overview)

**AcadeOS** là nền tảng web quản trị đại học số hợp nhất, giải quyết tình trạng phân mảnh dữ liệu giữa các cổng thông tin rời rạc (đào tạo, hành chính sinh viên, nghiên cứu khoa học). Hệ thống tập trung vào số hóa quy trình hành chính một cửa minh bạch, trực quan hóa năng lực học tập của sinh viên và hỗ trợ phát hiện sớm rủi ro học vụ.

### Chiến lược khoanh vùng triển khai
* **Thiết kế tổng thể (Architecture Level):** Hướng tới hệ sinh thái 5 phân hệ (Đào tạo, NCKH, Hành chính một cửa, Học phí, Kết nối doanh nghiệp) với cơ chế xác thực tập trung và phân quyền đa vai trò (RBAC).
* **Phạm vi lập trình thực tế (Implementation Scope):** Tập trung hoàn thiện sâu 100% **Phân hệ Hành chính một cửa số**, **Phân hệ Quản lý Học vụ & NCKH**, và **Nhóm tính năng đột phá** (Biểu đồ năng lực số + Cảnh báo sớm học vụ).
* **Ngoài phạm vi / Giả lập (Out of Scope / Mocked):**
  * Không xây dựng hệ thống đăng ký tín chỉ chịu tải cao đồng thời.
  * Không tích hợp cổng thanh toán ngân hàng thực tế (chỉ sinh mã VietQR động cho lệ phí cấp giấy tờ và giả lập bước xác nhận thanh toán).

---

## 2. Nhóm người dùng & Phân quyền (RBAC)

Hệ thống áp dụng phân quyền kết hợp giữa **Next.js Middleware** (bảo vệ route) và **Supabase Row Level Security - RLS** (bảo vệ dữ liệu ở tầng CSDL):

1. **Sinh viên (`STUDENT`):**
   * Nộp đơn hành chính trực tuyến, đính kèm minh chứng, theo dõi trạng thái xử lý theo thời gian thực và tải văn bản PDF đã ký duyệt.
   * Xem bảng điểm, tiến độ tích lũy tín chỉ, cập nhật đề tài NCKH/chứng chỉ và xem **Biểu đồ năng lực số (Digital Competency Graph)**.
2. **Giảng viên / Cố vấn học tập (`ADVISOR`):**
   * Theo dõi danh sách lớp cố vấn, nhận **Cảnh báo sớm nguy cơ học vụ** của sinh viên.
   * Xem xét, xác nhận giai đoạn sơ duyệt (nếu quy trình yêu cầu) và theo dõi tiến độ đề tài NCKH/thực tập của sinh viên hướng dẫn.
3. **Chuyên viên Khoa / Phòng Hành chính (`STAFF`):**
   * Tiếp nhận, thẩm định, yêu cầu bổ sung hoặc phê duyệt/từ chối hồ sơ hành chính một cửa theo luồng duyệt đa cấp.
   * Cấp phát văn bản điện tử PDF có gắn mã QR xác thực.
   * Quản lý danh mục biểu mẫu thủ tục, nhập/cập nhật dữ liệu học vụ và NCKH.
4. **Quản trị viên / Lãnh đạo (`ADMIN`):**
   * Quản lý tài khoản, phân quyền vai trò, cấu hình quy trình duyệt và thời hạn xử lý (SLA).
   * Xem Dashboard tổng quan: thống kê tỷ lệ hồ sơ đúng hạn/quá hạn, phân bổ kết quả học tập và tỷ lệ sinh viên có nguy cơ học vụ.
5. **Khách / Cơ quan bên ngoài (`PUBLIC`):**
   * Truy cập trang công khai `/verify/[documentCode]` (qua quét mã QR trên văn bản PDF) để kiểm tra tính xác thực và toàn vẹn của giấy xác nhận do nhà trường cấp.

---

## 3. Chức năng cốt lõi & Tính năng đột phá

### 3.1. Phân hệ Hành chính một cửa số (Digital One-Stop Service)
* **Danh mục thủ tục động:** Hỗ trợ các thủ tục phổ biến (Xin giấy xác nhận sinh viên, Giấy vay vốn, Phúc khảo điểm, Bảo lưu kết quả, Giới thiệu thực tập...).
* **Luồng duyệt đa cấp & SLA:** Hồ sơ đi qua các trạng thái rõ ràng (`DRAFT` → `SUBMITTED` → `IN_REVIEW` → `NEED_REVISION` / `APPROVED` → `ISSUED` / `REJECTED`), ghi nhận lịch sử xử lý (Audit Log) và thời hạn SLA.
* **Cập nhật trạng thái thời gian thực:** Sử dụng Supabase Realtime để đồng bộ trạng thái hồ sơ ngay lập tức không cần tải lại trang.
* **Xuất văn bản PDF chuẩn hành chính + Mã QR xác thực:** Tự động sinh file PDF tiếng Việt đúng thể thức, nhúng mã QR trỏ về `/verify/[documentCode]` hiển thị thông tin đối chiếu trực tiếp từ CSDL.

### 3.2. Phân hệ Quản lý Học vụ & NCKH
* Quản lý hồ sơ học tập theo kỳ (tín chỉ tích lũy, điểm thành phần, GPA kỳ/tích lũy, điểm chuyên cần).
* Quản lý danh mục đề tài Nghiên cứu khoa học sinh viên, giải thưởng, chứng chỉ ngoại ngữ/tin học và hồ sơ thực tập.

### 3.3. Nhóm tính năng đột phá (Key Differentiators)
* **Biểu đồ năng lực số (Digital Competency Graph):** Tự động tổng hợp dữ liệu từ nhóm môn học (Kiến thức cơ sở, Chuyên ngành, Quản trị công, Kỹ năng số), đề tài NCKH và chứng chỉ thành biểu đồ mạng nhện (**Radar Chart**) trực quan cho từng sinh viên.
* **Hệ thống cảnh báo sớm nguy cơ học vụ (Early Warning System):** Tự động gắn cờ sinh viên có dấu hiệu rủi ro (GPA giảm sâu, vắng quá tỷ lệ quy định, nợ tín chỉ tích lũy) và gửi email cảnh báo tự động tới sinh viên và cố vấn học tập.
* **Trợ lý tư vấn lộ trình học tập (AI Study Advisor - Tùy chọn mở rộng):** Sử dụng Gemini API kết hợp dữ liệu điểm hiện tại để gợi ý môn học tự chọn và kỹ năng cần bổ sung.

---

## 4. Tech Stack (Tối ưu Hosting Miễn phí)

| Tầng hệ thống | Công nghệ | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Framework** | **Next.js (App Router) + TypeScript** | Full-stack web framework (Frontend + Server Actions / Route Handlers + Middleware). |
| **Hosting** | **Vercel (Free Tier)** | Triển khai tự động qua Git, hỗ trợ tối đa cho Next.js. |
| **Database & BaaS** | **Supabase (Free Tier)** | PostgreSQL Database, Authentication, Storage (lưu minh chứng/PDF), Realtime. |
| **ORM** | **Prisma ORM** | Định nghĩa schema CSDL rõ ràng, type-safe, dễ quản lý migration và sinh tài liệu ERD. |
| **UI & Styling** | **Tailwind CSS + shadcn/ui** | Giao diện hiện đại chuẩn SaaS/GovTech, hỗ trợ Dark Mode và bảng dữ liệu (`TanStack Table`). |
| **Biểu đồ** | **Recharts** (qua `shadcn/ui Charts`) | Vẽ Radar Chart (Biểu đồ năng lực số) và biểu đồ thống kê Dashboard. |
| **Form & Validate** | **React Hook Form + Zod** | Xác thực dữ liệu biểu mẫu chặt chẽ dùng chung cho cả Client và Server. |
| **PDF & QR** | **`@react-pdf/renderer` + `qrcode`** | Sinh văn bản hành chính PDF nhẹ trên Serverless kèm mã QR xác thực. |
| **Email** | **Resend (Free Tier)** | Gửi email thông báo kết quả hồ sơ và cảnh báo học vụ tự động. |
| **AI (Mở rộng)** | **Vercel AI SDK + Gemini API** | Tư vấn lộ trình học tập dựa trên hồ sơ năng lực sinh viên. |
| **Automation** | **GitHub Actions** | Chạy Cron Job định kỳ (3–4 ngày/lần) ping Supabase để tránh tự động tạm dừng (pause) sau 7 ngày không hoạt động. |

---

## 5. Kiến trúc thư mục đề xuất (Tuân thủ Docs & Asset Placement)

Gốc dự án luôn giữ sạch, **chỉ chứa các file cấu hình/quy ước bắt buộc của tool**. Mọi tài liệu `.md`, sơ đồ `.html`, media tài liệu, dữ liệu mẫu và script tiện ích đều được phân loại vào đúng thư mục quy định:

```text
acadeos/
├── .github/
│   └── workflows/
│       └── keep-alive.yml         # Cron job giữ Supabase Free không bị ngủ đông
├── docs/                          # Toàn bộ tài liệu .md & .html cho người đọc (luôn kebab-case)
│   ├── README.md                  # Index liệt kê mọi tài liệu + 1 dòng mô tả (luôn cập nhật)
│   ├── 01-tong-quan/              # Tổng quan, mục tiêu, phạm vi, roadmap (vd: acadeos-spec.md)
│   ├── 02-ky-thuat/               # API spec, DB schema, kiến trúc, bảo mật RBAC/RLS
│   ├── 03-san-pham/               # PRD, đặc tả tính năng, user stories, nghiệp vụ một cửa
│   ├── 04-van-hanh/               # Hướng dẫn deploy Vercel/Supabase, backup, runbook
│   ├── 05-mau/                    # Biểu mẫu, checklist tái sử dụng
│   ├── 06-design/                 # UI/UX, wireframe, sơ đồ UML/BPMN/ERD (.md, .html)
│   └── 99-ghi-chu/                # Nháp, ghi chú nhanh, biên bản làm việc với GVHD
├── assets/                        # Ảnh/media dùng lâu dài trong repo & tài liệu (logo, screenshots)
├── data/                          # Dữ liệu mẫu, export, dump không phải config
│   ├── samples/                   # File JSON/CSV mẫu phục vụ seed & kiểm thử
│   └── exports/                   # Dữ liệu trích xuất báo cáo
├── scripts/                       # Script tiện ích one-off không thuộc app (.sh/.ts/.mjs)
├── tmp/                           # File tải về, trung gian, untrusted (BẮT BUỘC đưa vào .gitignore)
├── prisma/
│   ├── schema.prisma              # Lược đồ CSDL PostgreSQL
│   └── seed.ts                    # Script nạp dữ liệu mẫu từ data/samples/
├── public/                        # Tài nguyên tĩnh phục vụ trực tiếp cho web app (Next.js convention)
│   └── fonts/                     # Font .ttf hỗ trợ tiếng Việt (Roboto / Be Vietnam Pro) cho PDF
├── src/
│   ├── app/
│   │   ├── (auth)/                # Trang đăng nhập, quên mật khẩu
│   │   ├── (dashboard)/           # Layout chính có Sidebar phân quyền theo Role
│   │   │   ├── student/           # Cổng sinh viên (Hồ sơ một cửa, Học vụ, Biểu đồ năng lực)
│   │   │   ├── advisor/           # Cổng cố vấn (Cảnh báo sớm, Lớp cố vấn)
│   │   │   ├── staff/             # Cổng chuyên viên (Xử lý hồ sơ một cửa, Cấp văn bản)
│   │   │   └── admin/             # Cổng quản trị (Dashboard SLA, Quản lý người dùng/quy trình)
│   │   ├── verify/
│   │   │   └── [code]/            # Trang công khai xác thực mã QR văn bản hành chính
│   │   └── api/                   # Route Handlers (Export PDF, Healthcheck ping, AI endpoints)
│   ├── components/
│   │   ├── ui/                    # Component chuẩn từ shadcn/ui
│   │   ├── charts/                # RadarChart năng lực số, biểu đồ thống kê SLA
│   │   ├── pdf/                   # Template văn bản hành chính bằng @react-pdf/renderer
│   │   └── shared/                # Header, Sidebar, DataTable, StatusBadge
│   ├── lib/
│   │   ├── supabase/              # Client & Server Supabase helpers
│   │   ├── prisma.ts              # Prisma Client singleton
│   │   ├── validations/           # Các schema Zod cho form và API
│   │   └── utils.ts               # Hàm tiện ích (format ngày, tính GPA, tính chỉ số năng lực)
│   ├── actions/                   # Next.js Server Actions cho các nghiệp vụ CRUD & Workflow
│   └── middleware.ts              # Kiểm tra session và phân quyền route
├── README.md                      # Tài liệu giới thiệu dự án ở gốc (Ngoại lệ của docs-placement)
├── package.json                   # Manifest & dependencies (Ngoại lệ cấu hình ở gốc)
├── tsconfig.json                  # Cấu hình TypeScript
├── next.config.ts                 # Cấu hình Next.js
├── components.json                # Cấu hình shadcn/ui
├── .gitignore                     # Bắt buộc bỏ qua tmp/, downloads/, .next/, .env*
└── .env.example                   # Mẫu biến môi trường (không commit file .env thật)
```

---

## 6. Quy tắc kỹ thuật & Lưu ý phát triển (Guidelines for AI Coding)

### 6.1. Quy tắc kỹ thuật (Vercel + Supabase)
1. **Kết nối CSDL Serverless:** Luôn cấu hình 2 biến môi trường cho Prisma + Supabase:
   * `DATABASE_URL`: Dùng chuỗi **Transaction Pooler (cổng 6543, `?pgbouncer=true`)** cho ứng dụng runtime trên Vercel.
   * `DIRECT_URL`: Dùng chuỗi **Direct Connection (cổng 5432)** chỉ cho `prisma migrate`.
2. **Xuất PDF trên Vercel Free:** Tuyệt đối **không** sử dụng Puppeteer hoặc Playwright (quá giới hạn dung lượng & timeout của Vercel Serverless). Sử dụng `@react-pdf/renderer` và đăng ký font Unicode tiếng Việt từ thư mục `public/fonts/` để tránh lỗi vỡ dấu.
3. **Quản lý Storage:** Giới hạn kích thước file upload (minh chứng đơn từ, báo cáo NCKH) ở mức tối đa `5MB` mỗi file để tối ưu dung lượng 1GB của Supabase Free.
4. **Ngôn ngữ & Giao diện:** Toàn bộ giao diện người dùng (UI), nhãn biểu mẫu, thông báo lỗi và văn bản PDF sử dụng **Tiếng Việt chuẩn mực** (văn phong hành chính/giáo dục). Giao diện theo phong cách tối giản, chuyên nghiệp, dễ thao tác trên cả máy tính và thiết bị di động.
5. **An toàn dữ liệu:** Mọi Server Action và API Route phải xác thực phiên đăng nhập hiện tại và kiểm tra đúng vai trò (`role`) trước khi thực hiện thao tác thay đổi dữ liệu.

### 6.2. Quy tắc tổ chức file & tài liệu (Mandatory Placement Rules)
1. **Gốc dự án luôn sạch:** Tuyệt đối không đặt file `.md` (trừ `README.md` gốc và các file ngoại lệ chuẩn) hay các artifact rời (`.html`, `.json`, `.csv`, ảnh, `.zip`, script) ở thư mục gốc.
2. **Tài liệu vào `docs/`:** Mọi file `.md` và file `.html` tự chứa dùng để đọc/xem sơ đồ phải đặt đúng nhóm trong `docs/01-tong-quan/` đến `docs/99-ghi-chu/` và **luôn cập nhật 1 dòng index vào `docs/README.md`**.
3. **Phân tách rõ `public/` và `assets/`:**
   * `public/`: Chỉ chứa tài nguyên tĩnh phục vụ trực tiếp cho ứng dụng web khi chạy (fonts PDF, favicon, ảnh giao diện).
   * `assets/`: Chứa ảnh chụp màn hình, logo, media dùng cho tài liệu và repository.
4. **Quy ước đặt tên:** Toàn bộ file trong `docs/`, `assets/`, `data/`, `scripts/` sử dụng **kebab-case**, không dấu tiếng Việt, không khoảng trắng (thêm tiền tố `YYYY-MM-DD-` nếu có yếu tố thời gian).
5. **Quản lý file tạm:** Mọi file tải về, file trung gian hoặc kết quả xuất tạm thời phải đặt trong `tmp/` và được khai báo trong `.gitignore`.