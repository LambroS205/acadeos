# Báo cáo & Bộ ca kiểm thử hệ thống AcadeOS (Giai đoạn 6)

> **Môi trường kiểm thử trực tuyến:** `https://acadeos.vercel.app` (Vercel Linux CI, region `sin1`)  
> **Cơ sở dữ liệu:** Supabase PostgreSQL (`ltcimnfnocxyvhpmnjxm`, RLS bật 15/15 bảng, 2 Storage bucket private, 2 RPC công khai)  
> **Ngày thực hiện:** `31/12/2026`  
> **Công cụ:** `tsc --noEmit`, `node --import tsx --test tests/*.test.ts`, Google Chrome (E2E Live & Network/Console Audit)

---

## 1. Tổng hợp kết quả kiểm thử

| Hạng mục | Số ca kiểm thử | Đạt (`PASS`) | Không đạt (`FAIL`) | Ghi chú |
| :--- | :---: | :---: | :---: | :--- |
| Static TypeScript (`tsc --noEmit`) | 1 | 1 | 0 | 0 lỗi kiểu dữ liệu |
| Unit Test nghiệp vụ & bảo mật (`tests/*.test.ts`) | 33 | 33 | 0 | 6 bộ test (`phase1` → `phase6`) |
| E2E trực tiếp trên trình duyệt (`https://acadeos.vercel.app`) | 13 | 13 | 0 | Không lỗi HTTP `500`, không Hydration mismatch, không `NaN` |
| Bảo mật RBAC chéo & Cô lập Multi-Tenant | 3 | 3 | 0 | Chặn 100% truy cập trái vai trò & rò rỉ dữ liệu giữa `apag` / `demo-uni` |

---

## 2. Nhóm 1 — Kiểm thử đơn vị & logic bất biến (Unit Test)

| Mã TC | Bộ test | Chức năng / Quy tắc kiểm thử | Dữ liệu đầu vào / Ca biên | Kết quả kỳ vọng | Thực tế | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| UT-01 | `phase1-core.test.ts` | Điều hướng trang chủ 5 vai trò | `STUDENT`, `ADVISOR`, `STAFF`, `ORG_ADMIN`, `SUPER_ADMIN` | Trỏ đúng `/student`, `/advisor`, `/staff`, `/admin`, `/super-admin` | Đúng 5/5 | `PASS` |
| UT-02 | `phase1-core.test.ts` | Chặn truy cập chéo cổng & Open Redirect | `//evil.com`, `/login`, sai vai trò | Từ chối & fallback an toàn | Đúng | `PASS` |
| UT-03 | `phase1-core.test.ts` | Kiểm định `LoginInputSchema` & Theme | Email/mật khẩu sai, mã màu hợp lệ | Bắt lỗi Zod & sinh biến CSS tách biệt | Đúng | `PASS` |
| UT-04 | `phase1-core.test.ts` | Ca biên 0 tín chỉ (Radar & Cảnh báo) | Sinh viên chưa có điểm (`0` tín chỉ) | Không `NaN`/`Infinity` | Đúng | `PASS` |
| UT-05 | `phase2-admin.test.ts` | Khởi tạo tổ chức, học kỳ, người dùng & CSV | `endDate <= startDate`, gán `SUPER_ADMIN`, UTF-8 BOM, CSV trùng/vượt giới hạn | Chặn leo thang quyền, lọc lỗi dòng chính xác | Đúng (6/6) | `PASS` |
| UT-06 | `phase3-onestop.test.ts` | Máy trạng thái Một cửa & Audit bất biến | Nhảy cóc trạng thái, thiếu lý do `NEED_REVISION`/`REJECTED`, sửa `ISSUED` | Chặn 100% thao tác sai quy trình | Đúng (3/3) | `PASS` |
| UT-07 | `phase3-onestop.test.ts` | Tính SLA, kiểm định tệp upload & schema form | Đúng hạn/sắp hạn/quá hạn, tệp >5MB/sai MIME | Phân loại SLA đúng, chặn tệp vượt chuẩn | Đúng (3/3) | `PASS` |
| UT-08 | `phase4-academics.test.ts` | GPA, cộng điểm NCKH, Match % & CSV điểm | Điểm 0 tín chỉ, điểm âm/`11.5`, vắng `120%`, thành tích đã xác minh | Cộng đúng trục `RESEARCH_INTEGRATION`, giới hạn `[0, 100]` | Đúng (4/4) | `PASS` |
| UT-09 | `phase5-alerts.test.ts` | Biên cảnh báo sớm 3 mức & ca 0 tín chỉ | Vắng `10%`/`15%`/`20.5%`, GPA giảm `0.3` (`3.0-2.7`), nợ `6`/`12` TC, 0 TC | Phân loại chính xác `LOW`/`MEDIUM`/`CRITICAL`, không báo nhầm SV mới | Đúng (2/2) | `PASS` |
| UT-10 | `phase5-alerts.test.ts` | Idempotency, chính sách email & ghi chú tư vấn | Trùng `(studentId, termId, severity)`, mức `LOW`, thiếu ghi chú `RESOLVED` | Bỏ qua bản ghi trùng, không gửi email mức `LOW`, giữ lịch sử ghi chú | Đúng (4/4) | `PASS` |
| UT-11 | `phase5-alerts.test.ts` | Thống kê Dashboard điều hành rỗng & có dữ liệu | Mảng rỗng `[]` và mẫu 3 hồ sơ / 2 khoa / 3 cảnh báo | Trả tỷ lệ đúng (`66.7%`, TB `75`), không `NaN` | Đúng | `PASS` |
| UT-12 | `phase6-security.test.ts` | Ma trận RBAC 5 vai trò × 10 tuyến cổng | Tổ hợp 50 cặp `(role, path)` | Chỉ đúng vai trò mới được truy cập | Đúng (50/50) | `PASS` |
| UT-13 | `phase6-security.test.ts` | Upload tệp nguy hiểm & tiêm CSS/XSS | MIME `.exe`, `text/html`, `image/svg+xml`, `javascript:alert(1)` | Từ chối toàn bộ MIME nguy hiểm & fallback mã màu hex an toàn | Đúng (3/3) | `PASS` |

---

## 3. Nhóm 2 — Kiểm thử E2E trực tiếp trên trình duyệt (`https://acadeos.vercel.app`)

| Mã TC | Phân hệ | Kịch bản kiểm thử | Đầu vào / Thao tác | Kết quả kỳ vọng | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| E2E-01 | Xác thực QR công khai | Tra cứu mã văn bản hợp lệ (chưa đăng nhập) | `/verify/APAG-DOC-202612-VERIFY01` | Hiển thị `VĂN BẢN HỢP LỆ`, thông tin công khai APAG, không lộ email/mật khẩu/bảng điểm | Hiển thị đúng `Giấy xác nhận sinh viên`, `2305HTTT001`, không có email/password trong DOM/HTML | `PASS` |
| E2E-02 | Xác thực QR công khai | Tra cứu mã văn bản giả mạo | `/verify/FAKE-CODE-9999` | Cảnh báo tiếng Việt rõ ràng, không lỗi HTTP `500` | Hiển thị `KHÔNG TỒN TẠI / KHÔNG HỢP LỆ`, HTTP `200`, 0 lỗi console | `PASS` |
| E2E-03 | Portfolio công khai | Xem hồ sơ năng lực số không cần đăng nhập | `/portfolio/apag-2305httt001-demo` | Hiển thị tên, MSSV, điểm tổng hợp và Radar 5 trục đã tích hợp điểm NCKH | Hiển thị đúng `76.8 / 100` (85 / 82 / 70 / 90 / 57) với SVG Recharts sắc nét. *Ghi chú: RPC `get_public_portfolio` chủ đích tối giản dữ liệu công khai, không liệt kê chi tiết danh sách thành tích NCKH.* | `PASS` |
| E2E-04 | Cảnh báo sớm (CVHT) | Quét cảnh báo học kỳ hiện tại (lần 1) | Đăng nhập `advisor@apag.edu.vn` → `/advisor/alerts` → bấm **Quét cảnh báo sớm** | Sinh 1 cảnh báo `MEDIUM` cho `2305HTTT001` (vắng `16%` môn `PA201`) | `Đã quét 1 sinh viên... tạo mới 1 cảnh báo, bỏ qua 0 cảnh báo trùng lặp.` (bỏ qua email an toàn do chưa cấu hình `RESEND_API_KEY`) | `PASS` |
| E2E-05 | Cảnh báo sớm (Idempotency) | Quét lại lần 2 cùng học kỳ | Bấm **Quét cảnh báo sớm** lần 2 | Không tạo bản ghi trùng lặp | `tạo mới 0 cảnh báo, bỏ qua 1 cảnh báo trùng lặp.` Tổng cảnh báo giữ nguyên `1` | `PASS` |
| E2E-06 | Cảnh báo sớm (Validation) | Chốt xử lý không có ghi chú | Để trống textarea → bấm **Chốt đã xử lý** | Báo lỗi tiếng Việt yêu cầu ghi chú ≥ 5 ký tự | Báo đúng `Bắt buộc nhập ghi chú tư vấn/kết quả xử lý (tối thiểu 5 ký tự) khi chốt đã xử lý.` | `PASS` |
| E2E-07 | Cảnh báo sớm (Persistence) | Tiếp nhận xử lý & tải lại trang | Nhập `Đã tiếp nhận kiểm thử E2E` → bấm **Tiếp nhận xử lý** → F5 reload | Chuyển sang `Đã tiếp nhận` và giữ nguyên từ CSDL sau reload | Persisted `Đã tiếp nhận` + lịch sử `[31/12/2026 13:06 · TS. Lê Minh Cố Vấn · Đã tiếp nhận] Đã tiếp nhận kiểm thử E2E` | `PASS` |
| E2E-08 | Học vụ (Sinh viên) | Xem bảng điểm học kỳ | Đăng nhập `student@apag.edu.vn` → `/student/academics` | Hiển thị 5 môn, GPA hệ 10/hệ 4 không `NaN` | `5` môn, GPA hệ 4 `3.61`, hệ 10 `8.15 / 10`, `14` TC đạt | `PASS` |
| E2E-09 | Năng lực số (Sinh viên) | Xem Radar 5 trục & biểu đồ xu hướng | `/student/competency` | Render 2 SVG Recharts (Radar + Line) và link Portfolio công khai | Render đủ 2 SVG (`1/12`, `30/12`), điểm `76.8 / 100`, link Portfolio bật | `PASS` |
| E2E-10 | Nghề nghiệp (Sinh viên) | Gợi ý việc làm theo Match % | `/student/opportunities` | Hiển thị 4 cơ hội kèm tỷ lệ Match % và điều kiện đạt | Match `100%` (FPT Digital), `100%` (VNPT IT), `94%`, `80%` (`Cần 70đ (57đ)`) | `PASS` |
| E2E-11 | Cảnh báo học vụ (Sinh viên) | Xem cảnh báo của bản thân | `/student/alerts` | Hiển thị đúng cảnh báo `MEDIUM` trạng thái `Đã tiếp nhận` kèm ghi chú CVHT | Khớp 100% dữ liệu từ CSDL và banner nhắc trên `/student` | `PASS` |
| E2E-12 | Dashboard điều hành (`apag`) | Kiểm chứng 6 biểu đồ Recharts & KPI | Đăng nhập `admin@apag.edu.vn` → `/admin` | Đúng nhận diện `#1d4ed8`, SLA `66.7%` (2/3), `76.8/100`, 1 cảnh báo chưa đóng | Cả 6 biểu đồ SVG hiển thị sạch, 0 `NaN`, không tràn ngang, nút cấu hình trỏ `/admin/settings` | `PASS` |
| E2E-13 | Dashboard điều hành (`demo-uni`) | Kiểm chứng White-Label & số liệu riêng | Đăng nhập `admin@demo-uni.edu.vn` → `/admin` | Đúng nhận diện `#047857`, logo Demo-Uni, SLA `100%` (1/1), `71/100`, khoa `FIT`, cảnh báo `LOW` | Đúng hoàn toàn số liệu và giao diện riêng của `demo-uni` | `PASS` |

---

## 4. Nhóm 3 — Kiểm thử Bảo mật RBAC chéo & Cô lập Multi-Tenant

| Mã TC | Kịch bản bảo mật | Thao tác thực hiện | Kết quả kỳ vọng | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :---: |
| SEC-01 | Leo thang vai trò (`STUDENT` → `ADVISOR`) | `student@apag.edu.vn` truy cập `/advisor/alerts` | Chặn và chuyển hướng `/unauthorized` (403) | Redirect → `/unauthorized?from=%2Fadvisor` (`MÃ LỖI 403`) | `PASS` |
| SEC-02 | Leo thang vai trò (`STUDENT` → `STAFF`/`ADMIN`) | `student@apag.edu.vn` truy cập `/staff/requests` và `/admin` | Chặn và chuyển hướng `/unauthorized` (403) | Cả 2 đều redirect → `/unauthorized` (`MÃ LỖI 403`) | `PASS` |
| SEC-03 | Cô lập dữ liệu chéo Tenant (`demo-uni` vs `apag`) | Đăng nhập `admin@demo-uni.edu.vn` → tải lại cứng `/admin` | Tuyệt đối không thấy `KHLNNTH`, `2305HTTT001`, `APAG-REQ-`, `apag.edu.vn` | Kiểm tra cả DOM hiển thị và HTML trả về: `0` chuỗi dữ liệu của APAG | `PASS` |

---

## 5. Các điểm hoàn thiện nhỏ đã khắc phục sau kiểm thử trực tiếp

1. **Lỗi `404 /favicon.ico` trên console:** Bổ sung `src/app/icon.svg` để Next.js App Router tự động phục vụ favicon, làm sạch console.
2. **Hiển thị chữ viết tắt Avatar (`N(`, `L(`):** Sửa `getInitials()` trong `src/components/ui/avatar.tsx` loại bỏ phần hậu tố trong ngoặc đơn `(APAG)` / `(DEMO-UNI)` trước khi lấy ký tự đầu.
3. **Chồng nhãn trục Radar tại `/admin`:** Đổi `PolarRadiusAxis angle={30}` trong `src/components/charts/AdminExecutiveCharts.tsx` để số `100` không chạm nhãn `Nền tảng`.

## 6. Ghi chú triển khai chưa thể kiểm tra tự động
- **Gửi email thật qua Resend:** Do môi trường production hiện chưa cấu hình `RESEND_API_KEY` (hoặc đang dùng chế độ sandbox), hệ thống tự động bỏ qua gửi mail và hiển thị nhãn `Chưa gửi email` an toàn thay vì gây lỗi `500`.
- **Quét mã QR bằng camera điện thoại vật lý:** Đã xác minh tuyến `/verify/[code]` hoạt động chính xác trên trình duyệt cho cả mã hợp lệ và mã giả mạo; cần trình diễn quét QR thực tế trên điện thoại khi bảo vệ khóa luận.