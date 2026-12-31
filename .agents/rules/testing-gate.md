---
trigger: always_on
description: "Bắt buộc kiểm thử 4 lớp (Static, Unit, Security/Negative, E2E) và có bằng chứng chạy thực tế trước khi báo hoàn thành bất kỳ tính năng hay bản sửa lỗi nào trong AcadeOS."
---

# Testing Gate — Không có bằng chứng chạy test thực tế = Chưa hoàn thành

> **Level:** MANDATORY.
> **Mục tiêu:** Đảm bảo mọi chức năng trong AcadeOS được kiểm thử chặt chẽ cả luồng chính (happy path), luồng biên (edge case) và phân quyền bảo mật trước khi kết thúc tác vụ.

---

## Nguyên tắc cốt lõi (Verification Before Completion)

1. **Cấm báo "đã xong" bằng suy đoán:** AI tuyệt đối không được tuyên bố tính năng hoàn thành hoặc lỗi đã được sửa nếu chưa tự chạy lệnh kiểm tra tương ứng và quan sát kết quả `PASS` thực tế trong cùng lượt làm việc.
2. **Định nghĩa hoàn thành (Definition of Done):** Một thay đổi code chỉ được coi là đạt khi vượt qua đủ các tầng kiểm thử phù hợp với phạm vi thay đổi bên dưới.
3. **Không lách luật test:** Cấm dùng `@ts-ignore`, `any`, `eslint-disable`, hoặc sửa kỳ vọng của test cho khớp với bug chỉ để làm test xanh. Nếu test thất bại, phải sửa logic gốc hoặc hỏi user nếu yêu cầu nghiệp vụ thay đổi.

---

## 4 tầng kiểm thử bắt buộc

### Tầng 1 — Static & Build Gate (Bắt buộc cho mọi thay đổi code)
* Luôn chạy kiểm tra kiểu dữ liệu và lint sau khi sửa code:
  * `npx tsc --noEmit` (bắt buộc 0 lỗi TypeScript).
  * `npm run lint` (bắt buộc 0 lỗi ESLint).
* Khi thêm/sửa Route, Server Action, Prisma Schema, cấu hình Next.js hoặc template PDF: bắt buộc chạy `npm run build` để chắc chắn không gãy khi deploy lên **Vercel**.

### Tầng 2 — Unit Test với Vitest (Bắt buộc cho mọi logic nghiệp vụ thuần)
Mọi hàm tính toán, quy tắc nghiệp vụ và schema kiểm định trong `src/lib/` bắt buộc phải có unit test kèm theo (`.test.ts`):
* Công thức tính GPA kỳ, GPA tích lũy và quy đổi chỉ số **Biểu đồ năng lực số (Radar Chart)**.
* Quy tắc gắn cờ **Cảnh báo sớm nguy cơ học vụ** (kiểm tra các mốc ngưỡng biên, sinh viên chưa có điểm, tín chỉ bằng 0).
* Máy trạng thái chuyển bước luồng duyệt hồ sơ một cửa và hàm tính hạn **SLA** (bao gồm trường hợp đúng hạn, sát hạn, quá hạn).
* Toàn bộ schema **Zod** (test cả dữ liệu hợp lệ và dữ liệu thiếu/sai định dạng/vượt giới hạn).

### Tầng 3 — Security & Negative Testing (Bắt buộc cho mọi Server Action / API Route)
Mỗi Server Action (`src/actions/`) hoặc Route Handler (`src/app/api/`) làm thay đổi hoặc đọc dữ liệu nhạy cảm phải được kiểm tra tối thiểu **4 kịch bản phủ định**:
1. **Unauthenticated:** Gọi khi chưa đăng nhập -> phải bị từ chối (redirect hoặc trả `401`).
2. **Vertical Privilege Escalation (Sai vai trò):** Ví dụ `STUDENT` gọi action phê duyệt hồ sơ của `STAFF`/`ADMIN` -> phải trả `403 Forbidden`.
3. **Horizontal Privilege Escalation / IDOR (Xem trộm dữ liệu người khác):** Ví dụ `STUDENT A` cố đọc/sửa hồ sơ một cửa hoặc bảng điểm của `STUDENT B` -> phải bị chặn ở cả tầng ứng dụng và Supabase RLS.
4. **Invalid Input / Bad State:** Gửi ID không tồn tại, file quá 5MB, sai MIME type hoặc nhảy cóc trạng thái duyệt không hợp lệ -> trả thông báo lỗi tiếng Việt rõ ràng, không trả stack trace hay lỗi 500.

### Tầng 4 — UI & E2E Flow Verification (Playwright / Antigravity Browser)
Với mọi tính năng có giao diện người dùng, trước khi bàn giao phải xác minh trên trình duyệt thật (qua Playwright hoặc Browser Agent):
* Luồng thao tác chính chạy trơn tru từ đầu đến cuối (đăng nhập -> thao tác -> tải lại trang vẫn giữ đúng dữ liệu từ DB).
* **Zero Console/Network Errors:** Không có lỗi đỏ ở Browser Console, không có lỗi Hydration mismatch của React/Next.js và không có request trả mã `500`.
* Giao diện hiển thị tiếng Việt đầy đủ, không vỡ bố cục trên cả màn hình desktop và mobile.

---

## Đồng bộ tài liệu kiểm thử cho Khóa luận (Tuân thủ `docs-placement.md`)

Khi hoàn thành kiểm thử một phân hệ lớn (Hành chính một cửa, PDF + QR, Học vụ/NCKH, Biểu đồ năng lực số, Cảnh báo sớm):
* Ghi nhận hoặc cập nhật tóm tắt kịch bản kiểm thử (Mã TC, Tên chức năng, Dữ liệu đầu vào, Kết quả kỳ vọng, Kết quả thực tế, Trạng thái `PASS/FAIL`) vào `docs/02-ky-thuat/test-cases.md`.
* Cập nhật index tại `docs/README.md` nếu file mới được tạo lần đầu.
* Dữ liệu mẫu dùng cho test đặt tại `data/samples/` (không để rải rác ở thư mục gốc).

---

## Mẫu báo cáo ngắn bắt buộc sau khi hoàn thành tác vụ

Mỗi khi kết thúc một nhiệm vụ code, AI phải báo cáo ngắn gọn gồm 3 ý:
1. **Lệnh kiểm thử đã chạy:** (Ví dụ: `tsc`, `lint`, `vitest`, `playwright`, `build`) kèm kết quả thực tế (số ca pass/fail).
2. **Các ca biên & phân quyền đã xác minh:** Nêu rõ ít nhất 1 ca tiêu cực/phân quyền đã test.
3. **Phần chưa thể test tự động (nếu có):** Nêu trung thực (ví dụ: gửi email thật qua Resend, thao tác quét QR trên điện thoại vật lý) để user tự kiểm tra nhanh.