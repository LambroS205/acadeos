# Kế hoạch phát triển chi tiết — AcadeOS

> **Đề tài:** Xây dựng hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề nghiệp (**AcadeOS**)  
> **Quyết định giao đề tài:** `5390-QĐ/HVHCQTC` ngày `07/12/2026`  
> **Hạn chót hoàn thành khóa luận:** `14/03/2027`  
> **Quỹ thời gian còn lại:** 10 tuần (`01/01/2027` → `14/03/2027`)  
> **Kiến trúc mục tiêu:** Multi-Tenant White-Label trên **Next.js 15 (App Router) + TypeScript + Prisma + Supabase + Vercel (Free Tier)**

---

## 1. Tổng quan hiện trạng (Giai đoạn 0 — Đã hoàn thành)

| Hạng mục | Trạng thái | Tài liệu / Mã nguồn chính |
| :--- | :--- | :--- |
| Đặc tả dự án & Thuyết minh KLTN chuẩn APAG | Hoàn thành | `docs/01-tong-quan/acadeos-spec.md`, `thuyet-minh-khoa-luan-acadeos.docx` |
| Kiến trúc Đa tổ chức (Multi-Tenant) | Hoàn thành | `docs/02-ky-thuat/multi-tenant-architecture.md` |
| Bộ 8 sơ đồ UML & ERD (15 bảng) | Hoàn thành | `docs/06-design/acadeos-uml-erd.md`, `acadeos-diagrams.html` |
| Lược đồ CSDL Prisma, RLS & Seed 2 tổ chức | Hoàn thành | `prisma/schema.prisma`, `supabase/rls-policies.sql`, `prisma/seed.ts` |
| Khung nền Next.js App Router & logic lõi | Hoàn thành | `src/middleware.ts`, `src/lib/tenant.ts`, `src/lib/competency.ts`, `/api/health` |
| Tự động hóa giữ Supabase Free không ngủ đông | Hoàn thành | `.github/workflows/keep-alive.yml` |

### Bước tiếp theo cần làm ngay
1. **Chuyển bản làm việc code sang ổ NTFS cục bộ** (ví dụ `C:\dev\acadeos`) và khởi tạo Git + đẩy lên GitHub để tránh lỗi `realpath`/`canonicalize` của SWC và Prisma trên ổ mạng `Z:\`.
2. **Tạo project Supabase & Vercel thật**, điền biến môi trường `.env` (`DATABASE_URL` cổng `6543`, `DIRECT_URL` cổng `5432`), đẩy schema (`npx prisma db push`), chạy `supabase/rls-policies.sql` và `npm run db:seed`.
3. **Bắt đầu lập trình Giai đoạn 1:** Xây dựng hệ thống xác thực Supabase Auth (`/login`), phân luồng 5 vai trò đăng nhập (`SUPER_ADMIN`, `ORG_ADMIN`, `STAFF`, `ADVISOR`, `STUDENT`), bộ thành phần giao diện `shadcn/ui` và `TenantThemeProvider` tự đổi màu/logo theo từng tổ chức.

---

## 2. Sơ đồ lộ trình tổng thể

```mermaid
flowchart LR
    P0["Giai đoạn 0\nNền tảng & UML/ERD\n(Xong 31/12/2026)"] --> P1["Giai đoạn 1\nHạ tầng, Auth & UI Shell\n(01/01 – 07/01)"]
    P1 --> P2["Giai đoạn 2\nMulti-Tenant & Danh mục\n(08/01 – 21/01)"]
    P2 --> P3["Giai đoạn 3\nHành chính một cửa\n& PDF/QR (22/01 – 04/02)"]
    P3 --> P4["Giai đoạn 4\nHọc vụ, NCKH, Năng lực số\n& Nghề nghiệp (05/02 – 18/02)"]
    P4 --> P5["Giai đoạn 5\nCảnh báo sớm, Dashboard\n& AI mở rộng (19/02 – 25/02)"]
    P5 --> P6["Giai đoạn 6\nKiểm thử E2E, Bảo mật\n& Dữ liệu demo (26/02 – 04/03)"]
    P6 --> P7["Giai đoạn 7\nBáo cáo KLTN 5 chương\n& Slide bảo vệ (05/03 – 14/03)"]
```

---

## 3. Chi tiết 7 giai đoạn phát triển (`01/01/2027` → `14/03/2027`)

### Giai đoạn 1: Hạ tầng Cloud, Xác thực & Khung giao diện Đa tổ chức (Tuần 1: `01/01` – `07/01/2027`)
**Mục tiêu:** Đưa ứng dụng chạy trực tuyến thật trên Vercel + Supabase, hoàn chỉnh luồng đăng nhập và khung giao diện White-Label.

* **Công việc cụ thể:**
  * Khởi tạo Git repository, đẩy mã nguồn lên GitHub và kết nối tự động triển khai (CI/CD) với Vercel; thêm biến bí mật `APP_URL` cho workflow `.github/workflows/keep-alive.yml`.
  * Khởi tạo project Supabase Free Tier: kích hoạt PostgreSQL, Auth, Realtime và tạo 2 Storage bucket (`evidences` giới hạn tệp tối đa `5MB`, `issued-pdfs`).
  * Thực thi `npx prisma db push`, chạy `supabase/rls-policies.sql` trong SQL Editor và chạy `npm run db:seed` để tạo 2 tổ chức mẫu (`apag` và `demo-uni`).
  * Tạo 5 tài khoản kiểm thử đại diện cho 5 vai trò trên Supabase Auth và liên kết vào bảng `profiles`.
  * Cài đặt và cấu hình `shadcn/ui`, `Recharts`, `react-hook-form`, `@hookform/resolvers`.
  * Xây dựng:
    * `src/app/(auth)/login/page.tsx` và `src/app/org/[slug]/page.tsx` (trang đăng nhập nhận diện riêng từng tổ chức).
    * `src/actions/auth.ts` (đăng nhập, đăng xuất, đọc hồ sơ hiện tại và điều hướng đúng cổng theo vai trò).
    * `src/lib/auth.ts` (helper `requireUser()` và `requireRole()` dùng chung cho Server Components, Server Actions và Route Handlers).
    * `src/components/shared/TenantThemeProvider.tsx`, `AppSidebar.tsx`, `AppHeader.tsx`, `StatusBadge.tsx`, `DataTable.tsx`.
    * Nhóm route khung `(dashboard)` gồm `/student`, `/advisor`, `/staff`, `/admin`, `/super-admin`.
* **Tiêu chí hoàn thành (DoD):**
  * Endpoint `GET /api/health` trên Vercel trả về `{"status":"ok","database":"connected"}`.
  * Đăng nhập đúng từng vai trò được chuyển hướng chính xác; truy cập chéo cổng bị chặn.
  * Đổi tổ chức `apag` ↔ `demo-uni` tự động đổi màu chủ đạo, tên đơn vị và logo trên giao diện.

---

### Giai đoạn 2: Quản trị Đa tổ chức & Danh mục học vụ nền tảng (Tuần 2–3: `08/01` – `21/01/2027`)
**Mục tiêu:** Hoàn thiện khả năng onboarding tổ chức mới không cần sửa code và cung cấp đầy đủ dữ liệu danh mục cho các phân hệ nghiệp vụ.

* **Công việc cụ thể:**
  * **Cổng `/super-admin`:**
    * `src/app/(dashboard)/super-admin/organizations/page.tsx` — Danh sách, tạo mới, bật/tắt tổ chức (`organizations`), wizard cấu hình nhanh `slug`, `customDomain`, `branding` và `settings`.
    * `src/actions/organizations.ts` — CRUD tổ chức và cấp tài khoản `ORG_ADMIN` đầu tiên.
  * **Cổng `/admin`:**
    * `src/app/(dashboard)/admin/settings/page.tsx` — Tùy biến logo, màu chủ đạo, quốc hiệu/tiêu ngữ/chân trang PDF (`branding`), SLA mặc định, trọng số 5 trục năng lực và ngưỡng cảnh báo sớm (`settings`).
    * `src/app/(dashboard)/admin/departments/page.tsx` — Quản lý Khoa/Viện.
    * `src/app/(dashboard)/admin/classes/page.tsx` — Quản lý Lớp hành chính và phân công Cố vấn học tập (`ADVISOR`).
    * `src/app/(dashboard)/admin/terms/page.tsx` — Quản lý Học kỳ và đánh dấu học kỳ hiện tại (`isCurrent`).
    * `src/app/(dashboard)/admin/courses/page.tsx` — Quản lý Học phần gắn vào 1 trong 5 trục `CompetencyPillar`.
    * `src/app/(dashboard)/admin/users/page.tsx` — Quản lý người dùng trong phạm vi tổ chức, phân quyền vai trò và chức năng nhập danh sách sinh viên từ file CSV.
* **Tiêu chí hoàn thành (DoD):**
  * Tạo được tổ chức thứ 3 ngay trên `/super-admin` mà không cần sửa mã nguồn.
  * Tài khoản `ORG_ADMIN` của `apag` không xem/sửa được bất kỳ bản ghi nào của `demo-uni` (kiểm chứng cả ở UI lẫn truy vấn trực tiếp qua RLS).

---

### Giai đoạn 3: Phân hệ Hành chính một cửa số & Xác thực PDF/QR (Tuần 4–5: `22/01` – `04/02/2027`)
**Mục tiêu:** Hoàn thiện sâu 100% phân hệ cốt lõi tạo dấu ấn thực tiễn lớn nhất cho đề tài.

* **Công việc cụ thể:**
  * Cài đặt `@react-pdf/renderer`, `qrcode`, `@types/qrcode`, `resend`; đặt font chữ Unicode tiếng Việt (ví dụ `Roboto` / `Times New Roman` dạng `.ttf`) vào `public/fonts/`.
  * **Quản trị danh mục thủ tục (`/admin/procedures` & `/staff/procedures`):**
    * Cấu hình động mã thủ tục, tên, thời hạn SLA (giờ), yêu cầu sơ duyệt của cố vấn (`requiresAdvisor`), lệ phí (`feeAmount` để sinh mã **VietQR động giả lập**) và biểu mẫu JSON (`formSchema`).
  * **Cổng Sinh viên (`/student/requests`):**
    * Form nộp đơn sinh động từ `formSchema`, upload minh chứng lên Supabase Storage (`≤5MB`, đường dẫn theo `org_id/student_id/`), giả lập bước thanh toán VietQR nếu thủ tục có phí.
    * Theo dõi trạng thái thời gian thực qua **Supabase Realtime** (`DRAFT → SUBMITTED → IN_REVIEW → NEED_REVISION / APPROVED → ISSUED / REJECTED`), xem lịch sử `request_audit_logs`, bổ sung minh chứng khi `NEED_REVISION` và tải văn bản PDF đã cấp.
  * **Cổng Cố vấn (`/advisor/requests`) & Chuyên viên (`/staff/requests`):**
    * Hàng đợi ưu tiên theo bộ đếm ngược SLA (sắp đến hạn / quá hạn).
    * Thao tác sơ duyệt, yêu cầu bổ sung (bắt buộc nhập ghi chú), từ chối hoặc phê duyệt cấp phát.
  * **Xuất PDF tiếng Việt, QR & Email:**
    * `src/components/pdf/AdministrativeDocumentPdf.tsx` — Mẫu văn bản hành chính tự động đọc `governingBody`, `institutionName`, `logoUrl`, `pdfFooterText` từ `organization.branding`.
    * `src/app/api/documents/[id]/pdf/route.ts` — Sinh PDF trên Serverless, lưu vào bucket `issued-pdfs`, ghi `issued_documents` trong transaction Prisma.
    * `src/lib/email.ts` — Gửi thông báo qua **Resend** khi hồ sơ cần bổ sung hoặc đã cấp phát.
  * **Trang xác thực công khai (`/verify/[code]`):**
    * Gọi hàm RPC an toàn `public.verify_issued_document(p_code)` (không cấp quyền đọc bảng trực tiếp cho `anon`), hiển thị trạng thái **HỢP LỆ / ĐÃ THU HỒI / KHÔNG TỒN TẠI** kèm tên tổ chức cấp phát.
* **Tiêu chí hoàn thành (DoD):**
  * Chạy trọn vẹn chu trình `DRAFT → SUBMITTED → IN_REVIEW → NEED_REVISION → IN_REVIEW → APPROVED → ISSUED` trên 2 trình duyệt thấy cập nhật Realtime tức thì không cần tải lại trang.
  * Tệp PDF sinh trên Vercel Serverless hiển thị sắc nét dấu tiếng Việt, đúng thể thức từng tổ chức và quét mã QR bằng điện thoại mở đúng `/verify/[code]`.

---

### Giai đoạn 4: Học vụ, NCKH, Biểu đồ năng lực số & Kết nối nghề nghiệp (Tuần 6–7: `05/02` – `18/02/2027`)
**Mục tiêu:** Liên thông dữ liệu đào tạo – NCKH thành hồ sơ năng lực số trực quan và kết nối trực tiếp cơ hội nghề nghiệp.

* **Công việc cụ thể:**
  * **Quản lý Học vụ (`/staff/academics` & `/student/academics`):**
    * Chuyên viên nhập/cập nhật điểm hệ 10, tỷ lệ vắng học (`absencePct`), trạng thái đạt (`isPassed`) hoặc import bảng điểm CSV theo học kỳ.
    * Sinh viên xem bảng điểm từng kỳ, GPA hệ 10/hệ 4 và tiến độ tín chỉ tích lũy.
  * **Quản lý NCKH, Chứng chỉ & Thực tập (`/student/achievements`, `/advisor/achievements`, `/staff/achievements`):**
    * Sinh viên đăng ký đề tài NCKH, giải thưởng, chứng chỉ ngoại ngữ/tin học, thực tập kèm minh chứng (`≤5MB`); Cố vấn/Chuyên viên duyệt xác minh (`isVerified = true`) và ghi điểm thưởng (`bonusPoints`).
  * **Biểu đồ năng lực số 5 trục (`/student/competency` & `/advisor/students/[id]`):**
    * `src/actions/competency.ts` — Gọi hàm `computeCompetencyScores()` trong `src/lib/competency.ts` theo trọng số động của tổ chức và lưu lịch sử `competency_snapshots`.
    * `src/components/charts/CompetencyRadarChart.tsx` — Vẽ Radar Chart 5 trục bằng `Recharts`, kèm biểu đồ xu hướng tiến bộ qua các lần chụp snapshot.
  * **Kết nối năng lực nghề nghiệp (`/portfolio/[token]` & `/student/opportunities` & `/staff/opportunities`):**
    * Sinh viên bật/tắt chia sẻ công khai và tạo đường dẫn `/portfolio/[token]` cho nhà tuyển dụng (truy vấn qua hàm RPC `public.get_public_portfolio(p_token)`).
    * Chuyên viên/tổ chức quản lý tin tuyển dụng/thực tập (`career_opportunities`) gắn `targetPillar` và `minScore`; hệ thống tự tính độ phù hợp (`Match %`) và gợi ý cơ hội nghề nghiệp tương ứng với hồ sơ năng lực số của sinh viên.
* **Tiêu chí hoàn thành (DoD):**
  * Khi chuyên viên cập nhật điểm hoặc duyệt 1 chứng chỉ/đề tài NCKH, chỉ số trục tương ứng trên Radar Chart và điểm tổng hợp cập nhật chính xác.
  * Quét hoặc mở liên kết `/portfolio/[token]` khi ẩn danh xem được đúng hồ sơ công khai; khi tắt `isPortfolioPublic`, trang trả về thông báo không khả dụng.

---

### Giai đoạn 5: Cảnh báo sớm học vụ, Dashboard điều hành & AI mở rộng (Tuần 8: `19/02` – `25/02/2027`)
**Mục tiêu:** Hoàn thiện công cụ hỗ trợ ra quyết định cho Cố vấn học tập và Lãnh đạo nhà trường.

* **Công việc cụ thể:**
  * **Hệ thống Cảnh báo sớm 3 mức độ (`/advisor/alerts`, `/student/alerts`):**
    * `src/actions/alerts.ts` — Chạy quét tự động bằng `evaluateEarlyWarning()` trong `src/lib/competency.ts` theo ngưỡng cấu hình riêng của từng tổ chức (`LOW`, `MEDIUM`, `CRITICAL`).
    * Tự động gửi email cảnh báo qua **Resend** tới cả Sinh viên và Cố vấn học tập đối với mức `MEDIUM` và `CRITICAL`.
    * Luồng theo dõi xử lý `OPEN → ACKNOWLEDGED → RESOLVED` kèm ghi chú tư vấn của cố vấn.
  * **Dashboard điều hành Lãnh đạo (`/admin`):**
    * Biểu đồ tỷ lệ hồ sơ một cửa đúng hạn/quá hạn SLA theo loại thủ tục và theo tháng.
    * Biểu đồ phân bổ học lực/năng lực số trung bình theo khoa, lớp và tỷ lệ sinh viên theo 3 mức cảnh báo sớm.
  * **Tính năng mở rộng (nếu còn dư thời gian):**
    * **AI Study & Career Advisor** (`src/app/api/ai/advisor/route.ts`): Tích hợp Vercel AI SDK + Gemini API (đã ẩn danh PII) để gợi ý học phần cần cải thiện và kỹ năng nghề nghiệp dựa trên 5 trục năng lực.
* **Tiêu chí hoàn thành (DoD):**
  * Dữ liệu sinh viên giả lập rơi vào đúng 3 ngưỡng `LOW`/`MEDIUM`/`CRITICAL` sinh đúng cảnh báo và gửi email thành công (môi trường test Resend).
  * Dashboard `/admin` hiển thị chính xác số liệu cô lập riêng cho từng tổ chức.

---

### Giai đoạn 6: Kiểm thử toàn diện, Bảo mật & Chuẩn bị dữ liệu Demo (Tuần 9: `26/02` – `04/03/2027`)
**Mục tiêu:** Đảm bảo hệ thống không lỗi, bảo mật chắc chắn và sẵn sàng trình diễn trực tiếp trước hội đồng.

* **Công việc cụ thể:**
  * **Kiểm thử chức năng (E2E):** Chạy trọn vẹn bộ test case cho 4 luồng chính (Một cửa + PDF/QR, Học vụ + NCKH, Biểu đồ năng lực số + Portfolio + Gợi ý việc làm, Cảnh báo sớm + Dashboard).
  * **Kiểm thử bảo mật Multi-Tenant & RBAC/RLS:**
    * Đăng nhập bằng tài khoản `apag`, cố truy vấn/cập nhật ID bản ghi của `demo-uni` → phải bị chặn tuyệt đối.
    * Kiểm thử truy cập chéo vai trò (`STUDENT` gọi Server Action của `STAFF`/`ORG_ADMIN`).
    * Kiểm thử upload file vượt `5MB` hoặc sai định dạng.
  * **Kiểm thử PDF/QR & đa thiết bị:** Quét QR bằng điện thoại thật trên cả desktop và mobile UI.
  * **Kiểm chứng chất lượng mã nguồn:** Chạy `npx tsc --noEmit`, `npm run lint`, `npm run build` sạch 0 lỗi; tối ưu dữ liệu demo phong phú cho `apag` và `demo-uni`.
* **Tiêu chí hoàn thành (DoD):**
  * 100% ca kiểm thử trọng yếu đạt (`PASS`), lưu lại bảng kết quả test case và ảnh chụp minh chứng đưa vào Chương 4 báo cáo khóa luận.

---

### Giai đoạn 7: Hoàn thiện Báo cáo Khóa luận & Bảo vệ (Tuần 10: `05/03` – `14/03/2027`)
**Mục tiêu:** Hoàn chỉnh hồ sơ học thuật nộp đúng hạn theo Quyết định `5390-QĐ/HVHCQTC`.

* **Công việc cụ thể:**
  * Chụp màn hình giao diện thực tế (đã tách biệt thư mục `assets/`), xuất sơ đồ từ `docs/06-design/acadeos-diagrams.html`.
  * Biên soạn báo cáo Khóa luận tốt nghiệp 5 chương chuẩn thể thức APAG (dùng skill `apag-docx-format`, kiểm chứng qua `verify_docx.py --update-toc`).
  * Rà soát số liệu kiểm thử, đối chiếu kết quả đạt được so với mục tiêu thuyết minh ban đầu và hoàn thiện trích dẫn chuẩn IEEE.
  * Chuẩn bị slide thuyết trình và kịch bản demo live 2 tổ chức (`apag` và `demo-uni`) trong 10–15 phút.
* **Tiêu chí hoàn thành (DoD):**
  * Hoàn tất bản in/PDF báo cáo khóa luận, slide bảo vệ và link demo trực tuyến Vercel hoạt động ổn định trước ngày `14/03/2027`.

---

## 4. Rủi ro kỹ thuật chính & Biện pháp phòng ngừa

| Rủi ro | Mức độ | Biện pháp phòng ngừa |
| :--- | :--- | :--- |
| Lỗi `realpath`/`canonicalize` trên ổ chia sẻ `Z:\` khi chạy `prisma generate` và `next build` | Cao | Chuyển thư mục làm việc code sang ổ NTFS cục bộ (`C:\dev\acadeos`) và dùng GitHub/Vercel (Linux CI) để build chính thức. |
| Lỗi vỡ dấu tiếng Việt trong PDF trên Vercel Serverless | Cao | Tuyệt đối không dùng Puppeteer/Playwright; dùng `@react-pdf/renderer` và nhúng font `.ttf` Unicode cục bộ từ `public/fonts/`. |
| Rò rỉ dữ liệu chéo giữa các tổ chức (Multi-Tenant leak) | Cao | Bắt buộc filter `organizationId` ở tầng Prisma **đồng thời** áp dụng `supabase/rls-policies.sql` trên toàn bộ 15 bảng và kiểm thử chéo Tenant ở Giai đoạn 6. |
| Supabase Free tự động ngủ đông sau 7 ngày không hoạt động | Trung bình | Cấu hình secret `APP_URL` để `.github/workflows/keep-alive.yml` ping `/api/health` mỗi 3 ngày. |
| Quá giới hạn dung lượng 1GB Supabase Storage | Trung bình | Giới hạn upload `≤5MB` mỗi tệp ở cả Client (Zod) và Storage bucket policy; kiểm tra loại tệp hợp lệ (PDF/PNG/JPG). |
| Trễ tiến độ do phạm vi rộng | Trung bình | Giữ vững nguyên tắc khoanh vùng: ưu tiên xong 100% Giai đoạn 1 → 4 trước, chỉ triển khai AI mở rộng (Giai đoạn 5) khi các luồng cốt lõi đã chạy ổn định. |
