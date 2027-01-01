# Kịch bản trình diễn trực tiếp & Chuẩn bị phản biện Khóa luận — AcadeOS

> **Đề tài:** Xây dựng hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề nghiệp (**AcadeOS**)  
> **Quyết định giao đề tài:** `5390-QĐ/HVHCQTC` ngày `07/12/2026`  
> **Sinh viên thực hiện:** Nguyễn Trung Dũng (`2305HTTA006` — Lớp `2305HTTA`)  
> **Giảng viên hướng dẫn:** TS. Mai Trung Đông  
> **Địa chỉ Demo Production:** `https://acadeos.vercel.app`  
> **Thời lượng khuyến nghị:** **12 phút** (trình bày Slide + Demo trực tiếp 2 tổ chức `apag` và `demo-uni`) + Hỏi đáp Hội đồng

---

## 1. Bảng chuẩn bị trước giờ bảo vệ

### 1.1. Tài khoản kiểm thử (mật khẩu chung: `AcadeOS@2027`)

| Tổ chức | Vai trò | Email đăng nhập | Cổng đích | Trọng tâm trình diễn |
| :--- | :--- | :--- | :--- | :--- |
| `apag` (`#1d4ed8`) | `SUPER_ADMIN` | `superadmin@acadeos.vn` | `/super-admin` | Giám sát toàn bộ tổ chức Multi-Tenant |
| `apag` (`#1d4ed8`) | `ORG_ADMIN` | `admin@apag.edu.vn` | `/admin` | Dashboard điều hành 6 biểu đồ Recharts, SLA `66.7%`, khoa `KHLNNTH` |
| `apag` (`#1d4ed8`) | `STAFF` | `staff@apag.edu.vn` | `/staff` | Hàng đợi một cửa, thẩm định, cấp phát PDF/QR, nhập điểm CSV |
| `apag` (`#1d4ed8`) | `ADVISOR` | `advisor@apag.edu.vn` | `/advisor` | Quét cảnh báo sớm 3 mức độ, xử lý biên bản tư vấn |
| `apag` (`#1d4ed8`) | `STUDENT` | `student@apag.edu.vn` | `/student` | Nộp đơn một cửa, Radar 5 trục, Match %, Portfolio công khai |
| `demo-uni` (`#047857`) | `ORG_ADMIN` | `admin@demo-uni.edu.vn` | `/admin` | Minh chứng White-Label & cô lập dữ liệu hoàn toàn khỏi APAG |
| `demo-uni` (`#047857`) | `STUDENT` | `student@demo-uni.edu.vn` | `/student` | Dữ liệu học tập/cảnh báo riêng của `DU23IT001` |

### 1.2. Liên kết mở sẵn trên các tab trình duyệt (khuyến nghị 2 cửa sổ: thường & ẩn danh)
1. Tab 1 (Ẩn danh — Công khai): `https://acadeos.vercel.app/verify/APAG-DOC-202612-VERIFY01`
2. Tab 2 (Ẩn danh — Mã giả mạo): `https://acadeos.vercel.app/verify/FAKE-CODE-9999`
3. Tab 3 (Ẩn danh — Portfolio công khai): `https://acadeos.vercel.app/portfolio/apag-2305httt001-demo`
4. Tab 4 (Đăng nhập APAG): `https://acadeos.vercel.app/org/apag`
5. Tab 5 (Đăng nhập Demo-Uni): `https://acadeos.vercel.app/org/demo-uni`
6. Kiểm tra trước giờ G 15 phút: gọi `https://acadeos.vercel.app/api/health` xác nhận `{"status":"ok","database":"connected"}`.

---

## 2. Kịch bản Demo Live 12 phút (theo từng mốc thời gian)

| Thời gian | Phần trình diễn | Thao tác cụ thể | Điểm nhấn thuyết trình cho Hội đồng |
| :---: | :--- | :--- | :--- |
| `00:00 – 01:30` | Giới thiệu & Bài toán | Mở Slide 1–4, nêu lý do chọn đề tài và mô hình Multi-Tenant White-Label. | Nhấn mạnh một mã nguồn duy nhất phục vụ nhiều trường/học viện trên hạ tầng Vercel + Supabase Free Tier. |
| `01:30 – 03:30` | Xác thực QR & Portfolio công khai | Mở Tab 1 (`/verify/APAG-DOC-202612-VERIFY01`), Tab 2 (`/verify/FAKE-CODE-9999`), Tab 3 (`/portfolio/apag-2305httt001-demo`). | Quét trực tiếp bằng điện thoại nếu có bản in PDF mẫu. Nhấn mạnh chỉ lộ thông tin đối chiếu tối thiểu qua hàm RPC `SECURITY DEFINER`, không lộ email/mật khẩu/bảng điểm. |
| `03:30 – 05:30` | Hành chính một cửa số & Sinh viên | Đăng nhập `student@apag.edu.vn` → `/student/requests` → `/student/academics` → `/student/competency` → `/student/opportunities`. | Trình diễn vòng đời hồ sơ chặt chẽ (`DRAFT → ... → ISSUED`), Radar 5 trục `76.8/100` (từ `71.8` tăng nhờ NCKH đã xác minh), Match `100%` với cơ hội GovTech/BA. |
| `05:30 – 07:30` | Cảnh báo sớm 3 mức độ & Idempotency | Đăng nhập `advisor@apag.edu.vn` → `/advisor/alerts` → bấm **Quét cảnh báo sớm** để thấy bỏ qua bản ghi trùng lặp (idempotent) và mở thẻ ghi chú tư vấn của `2305HTTT001` (vắng `16%` môn `PA201`). | Chỉ rõ 3 ngưỡng cấu hình động JSONB theo từng trường, ca biên 0 tín chỉ không báo nhầm `CRITICAL`, bắt buộc ghi chú ≥ 5 ký tự khi chốt xử lý. |
| `07:30 – 09:30` | Bảo mật RBAC & Cô lập Multi-Tenant | Từ phiên `STUDENT`, gõ trực tiếp `/advisor/alerts` hoặc `/admin` → hiện trang `403 /unauthorized`. Sau đó đăng nhập `admin@apag.edu.vn` (`#1d4ed8`, `SLA 66.7%`, khoa `KHLNNTH`) rồi chuyển sang `admin@demo-uni.edu.vn` (`#047857`, `SLA 100%`, khoa `FIT`, cảnh báo `LOW`). | Chứng minh thực nghiệm phòng thủ hai lớp: tầng ứng dụng (Next.js Middleware + Server Action) và tầng CSDL (PostgreSQL RLS trên 15/15 bảng). |
| `09:30 – 12:00` | Tổng kết kiểm thử & Hướng mở rộng | Mở Slide 11–14: tổng hợp `tsc 0 lỗi`, `33/33` Unit Test, `13/13` E2E, `3/3` Bảo mật, và hướng phát triển AI Study Advisor. | Kết nối về Quyết định `5390-QĐ/HVHCQTC`, nêu trung thực các giới hạn phạm vi (chưa tích hợp thanh toán thật, chữ ký số chuyên dùng). |

---

## 3. Phương án dự phòng sự cố trong phòng bảo vệ

- **Mất mạng Wi-Fi / mạng chậm:** Chuyển sang điểm phát sóng 4G/5G cá nhân. Nếu kết nối Supabase vẫn chậm, mở sẵn thư mục `assets/screenshots/` và bộ slide `docs/01-tong-quan/slide-bao-ve-acadeos.pptx` chứa đầy đủ ảnh chụp màn hình thật ở độ phân giải `1440×900`.
- **Supabase tạm dừng (pause):** Hệ thống đã có GitHub Actions `.github/workflows/keep-alive.yml` ping `/api/health` định kỳ; trước buổi bảo vệ 1 ngày cần kiểm tra lại URL `/api/health` trả `200 OK`.
- **Muốn reset lại dữ liệu cảnh báo trước giờ demo:** Trong Supabase SQL Editor chỉ xóa đúng 1 bản ghi cảnh báo kiểm thử của `apag` (không đụng `demo-uni`), giữ nguyên toàn bộ bảng điểm và hồ sơ mẫu.

---

## 4. Bộ 8 câu hỏi phản biện dự kiến của Hội đồng & Gợi ý trả lời

1. **Hội đồng:** *Vì sao không dùng mô hình mỗi trường một database riêng mà chọn Shared Database + `organization_id` + RLS?*  
   **Gợi ý trả lời:** Với mục tiêu tối ưu chi phí triển khai thực tế trên gói miễn phí Vercel + Supabase, mô hình Shared Schema giảm chi phí vận hành xuống bằng 0, chỉ duy trì 1 quy trình migration Prisma duy nhất. Để khắc phục rủi ro rò rỉ dữ liệu chéo, hệ thống áp dụng phòng thủ hai tầng gồm bắt buộc lọc `organizationId` ở tầng Prisma và bật PostgreSQL RLS trên 15/15 bảng với hàm trợ giúp `SECURITY DEFINER` đặt trong schema riêng `private`.

2. **Hội đồng:** *Làm sao đảm bảo hiệu năng khi mọi truy vấn đều chạy qua RLS?*  
   **Gợi ý trả lời:** Toàn bộ 14 bảng nghiệp vụ đều đánh chỉ mục tổng hợp bắt đầu bằng `organization_id`, đồng thời trong câu lệnh RLS mọi lời gọi `auth.uid()` và `private.current_org_id()` đều được bọc trong subquery `(select ...)` để PostgreSQL tối ưu đánh giá một lần mỗi truy vấn (`initPlan`) thay vì lặp lại trên từng dòng.

3. **Hội đồng:** *Nếu sinh viên năm nhất chưa có điểm học phần (0 tín chỉ) thì Biểu đồ năng lực số và Cảnh báo sớm xử lý thế nào?*  
   **Gợi ý trả lời:** Mọi hàm tính GPA và điểm năng lực đều chặn mẫu số bằng 0 để tuyệt đối không sinh `NaN` hay `Infinity`. Riêng hàm `evaluateStudentTermRisk()` kiểm tra `cumulativeGradedCount === 0` để không báo nhầm cảnh báo `CRITICAL` do GPA tích lũy mặc định bằng `0`, chỉ xét cảnh báo nếu có tỷ lệ vắng học vượt ngưỡng hoặc nợ tín chỉ.

4. **Hội đồng:** *Vì sao chọn `@react-pdf/renderer` thay vì Puppeteer/Playwright để xuất văn bản PDF?*  
   **Gợi ý trả lời:** Puppeteer kéo theo nhân Chromium nặng hàng trăm MB, dễ vượt giới hạn kích thước bundle và thời gian khởi chạy trên Vercel Serverless miễn phí. `@react-pdf/renderer` chạy nhẹ trực tiếp trên Node.js, nhúng font Unicode tiếng Việt `Tinos-*.ttf` cục bộ từ `public/fonts/` và gắn mã QR từ thư viện `qrcode` mà không vỡ dấu tiếng Việt.

5. **Hội đồng:** *Cơ chế ngăn chặn gửi email cảnh báo học vụ trùng lặp được thiết kế ra sao?*  
   **Gợi ý trả lời:** Hệ thống sử dụng khóa idempotency kết hợp `(studentId, termId, severity)`. Khi quét lại cùng học kỳ, các bản ghi trùng bị bỏ qua hoàn toàn; đồng thời chính sách email chỉ gửi cho mức `MEDIUM` và `CRITICAL` khi cờ `emailSent = false`, tuyệt đối không gửi thư rác cho mức `LOW`.

6. **Hội đồng:** *Khi kiểm thử quét QR tại `/verify/[code]`, nếu người dùng sửa mã trên URL để dò thông tin sinh viên thì sao?*  
   **Gợi ý trả lời:** Tuyến `/verify/[code]` không mở quyền `SELECT` trực tiếp trên bảng `issued_documents` hay `profiles` cho vai trò ẩn danh mà chỉ gọi hàm RPC `verify_issued_document(p_code)` với phạm vi cột công khai tối thiểu (số hiệu, loại thủ tục, tên đơn vị, họ tên, MSSV, ngày cấp, trạng thái hiệu lực). Mã không tồn tại trả về thông báo tiếng Việt lịch sự với mã HTTP `200`, không lộ email, mật khẩu hay bảng điểm.

7. **Hội đồng:** *Sản phẩm đã có AI chưa? Tại sao AI Study Advisor chỉ đặt ở hướng mở rộng?*  
   **Gợi ý trả lời:** Đúng theo nguyên tắc khoanh vùng phạm vi của đề tài, khóa luận ưu tiên hoàn thiện sâu 100% các phân hệ cốt lõi (Một cửa số + PDF/QR, Học vụ & NCKH, Biểu đồ năng lực 5 trục + Match %, Cảnh báo sớm 3 mức độ, Dashboard điều hành và bảo mật Multi-Tenant) với 33/33 ca Unit Test và 13/13 ca E2E đạt chuẩn. AI Study & Career Advisor (Vercel AI SDK + Gemini API ẩn danh PII) được thiết kế sẵn kiến trúc tích hợp ở Chương 5 làm hướng phát triển tiếp theo.

8. **Hội đồng:** *Hệ thống hiện tại có thể áp dụng cho trường đại học nào ngoài APAG?*  
   **Gợi ý trả lời:** Có thể triển khai ngay cho bất kỳ trường nào chỉ bằng cách khởi tạo một bản ghi mới trong bảng `organizations` qua cổng `SUPER_ADMIN` (`/super-admin/organizations`) kèm cấu hình JSONB `branding` (logo, màu sắc, thể thức PDF) và `settings` (SLA, trọng số 5 trục, ngưỡng cảnh báo). Bằng chứng thực nghiệm trực tiếp trong khóa luận là hai tổ chức chạy song song `apag` (`#1d4ed8`) và `demo-uni` (`#047857`) trên cùng một triển khai `https://acadeos.vercel.app`.