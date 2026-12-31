---
trigger: model_decision
description: "Áp dụng khi viết code, review hoặc viết test cho các phân hệ cốt lõi của AcadeOS (RBAC/RLS, Hành chính một cửa, PDF & QR, Học vụ/Radar Chart, Cảnh báo sớm, cấu hình Vercel/Supabase)."
---

# AcadeOS Domain Invariants — Các quy tắc bất biến bắt buộc kiểm tra

> **Level:** MANDATORY khi chạm vào nghiệp vụ cốt lõi.
> **Mục tiêu:** Khóa chặt các lỗi nghiệp vụ và lỗi hạ tầng nghiêm trọng nhất có thể làm hỏng bản demo bảo vệ khóa luận.

---

## 1. Bất biến về Xác thực & Phân quyền (RBAC + RLS)
* **Không tin dữ liệu định danh từ Client:** Tuyệt đối không nhận `userId` hoặc `role` từ body/form của client để quyết định quyền hạn. Luôn lấy thông tin phiên đăng nhập từ Supabase Server Client ở phía máy chủ.
* **Bảo vệ hai lớp:** Kiểm tra quyền truy cập route tại `src/middleware.ts`, đồng thời kiểm tra lại vai trò (`STUDENT`, `ADVISOR`, `STAFF`, `ADMIN`) bên trong từng Server Action / Route Handler và bật **Row Level Security (RLS)** trên toàn bộ bảng dữ liệu người dùng ở Supabase.
* **Bảo mật khóa bí mật:** `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `RESEND_API_KEY`, `GEMINI_API_KEY` tuyệt đối không được gắn tiền tố `NEXT_PUBLIC_` hay import vào Client Component.

## 2. Bất biến về Luồng Hành chính một cửa & Audit Log
* **Máy trạng thái nghiêm ngặt:** Chỉ cho phép các bước chuyển trạng thái hợp lệ:
  * `DRAFT` -> `SUBMITTED` (chỉ bởi chủ hồ sơ `STUDENT`)
  * `SUBMITTED` -> `IN_REVIEW` (bởi `STAFF` / `ADVISOR`)
  * `IN_REVIEW` -> `NEED_REVISION` | `APPROVED` | `REJECTED` (bắt buộc kèm lý do khi yêu cầu bổ sung hoặc từ chối)
  * `NEED_REVISION` -> `SUBMITTED` (sau khi `STUDENT` cập nhật minh chứng)
  * `APPROVED` -> `ISSUED` (khi sinh mã văn bản và xuất PDF chính thức)
* **Bắt buộc ghi Audit Log nguyên tử:** Mọi thao tác thay đổi trạng thái hồ sơ phải chạy bên trong một `prisma.$transaction(...)` để đồng thời cập nhật trạng thái hồ sơ và ghi bản ghi vào bảng lịch sử xử lý (ai xử lý, lúc nào, từ trạng thái nào sang trạng thái nào, ghi chú).
* **Không sửa hồ sơ đã phát hành:** Khi hồ sơ đã ở trạng thái `ISSUED` hoặc `REJECTED`, mọi yêu cầu chỉnh sửa nội dung phải bị chặn hoàn toàn.

## 3. Bất biến về Xuất PDF tiếng Việt & Xác thực Mã QR
* **Tương thích Vercel Serverless:** Chỉ sử dụng `@react-pdf/renderer` kết hợp `qrcode`. Tuyệt đối không cài đặt hoặc sử dụng Puppeteer/Playwright để sinh PDF runtime.
* **Font Unicode tiếng Việt:** Mọi template PDF phải đăng ký font `.ttf` tiếng Việt từ `public/fonts/`. Khi kiểm thử xuất PDF, bắt buộc kiểm tra file tải về mở được, kích thước > 0 bytes và không lỗi ký tự dấu tiếng Việt.
* **Xác thực công khai `/verify/[code]`:**
  * Mã hợp lệ: chỉ hiển thị thông tin công khai cần đối chiếu (số hiệu văn bản, loại giấy tờ, họ tên/MSSV đã che bớt thông tin nhạy cảm nếu cần, ngày cấp, trạng thái hiệu lực), **không** làm lộ mật khẩu, email cá nhân hay toàn bộ bảng điểm.
  * Mã không tồn tại / bị giả mạo / đã thu hồi: trả về trạng thái cảnh báo rõ ràng bằng tiếng Việt, không báo lỗi sập trang (`500`).

## 4. Bất biến về Học vụ, Biểu đồ năng lực số & Cảnh báo sớm
* **An toàn toán học:** Mọi phép tính GPA và điểm chuẩn hóa cho Radar Chart phải xử lý an toàn trường hợp mẫu số bằng `0` (sinh viên năm nhất chưa có tín chỉ tích lũy) và không bao giờ trả về `NaN` hoặc `Infinity`.
* **Thang điểm nhất quán:** Các trục của **Biểu đồ năng lực số** phải luôn bị chặn trong khoảng hợp lệ (tối thiểu 0, tối đa 100) để biểu đồ không bị méo khi hiển thị trên Recharts.
* **Cảnh báo sớm không gửi trùng lặp (Idempotent):** Cơ chế gửi email cảnh báo học vụ qua Resend phải lưu trạng thái đã cảnh báo theo học kỳ/ngưỡng rủi ro để tránh gửi hàng loạt email trùng lặp khi chạy lại tác vụ.

## 5. Bất biến về Giới hạn gói miễn phí (Vercel + Supabase)
* **Upload tệp an toàn:** Mọi luồng tải lên minh chứng/báo cáo vào Supabase Storage phải kiểm tra cả trên Client lẫn Server: dung lượng tối đa **5MB**, chỉ chấp nhận định dạng cho phép (`application/pdf`, `image/jpeg`, `image/png`).
* **Cấu hình Prisma Serverless:** Luôn tách rõ `DATABASE_URL` (Transaction Pooler cổng 6543 có `?pgbouncer=true`) và `DIRECT_URL` (cổng 5432) trong `prisma/schema.prisma`.
* **Chống ngủ đông Supabase:** Route `/api/health` dùng cho GitHub Actions keep-alive phải thực hiện một truy vấn nhẹ thật sự vào PostgreSQL (như `SELECT 1`) để Supabase ghi nhận có hoạt động, không chỉ trả JSON tĩnh.