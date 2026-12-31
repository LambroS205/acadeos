---
name: apag-docx-format
description: >-
  Use this skill when creating, formatting, or restyling academic Word (.docx) reports and final projects
  in this workspace according to the APAG monochrome standard (cover page with frame and APAG 1959 logo,
  4-section Steam-style page numbering, pure black-and-white tables and text, and vertically aligned dash lists).
---

# Quy chuẩn trình bày Bài tập lớn / Báo cáo Word chuẩn APAG

Skill này đóng gói trọn bộ tài nguyên trang bìa, tiêu chuẩn trình bày học thuật đen trắng và công cụ kiểm chứng tự động dùng riêng cho thư mục dự án này.

## Thông tin mặc định trên trang bìa
Khi người dùng không chỉ định thông tin khác, luôn sử dụng thông tin mặc định sau:
- **Cơ quan chủ quản**: `HỌC VIỆN CHÍNH TRỊ QUỐC GIA HỒ CHÍ MINH` / `HỌC VIỆN HÀNH CHÍNH VÀ QUẢN TRỊ CÔNG`
- **Họ và tên sinh viên**: `Nguyễn Trung Dũng`
- **Mã sinh viên**: `2305HTTA006`
- **Lớp**: `2305HTTA`
- **Năm thực hiện**: `Hà Nội – 2026`
- **Tài nguyên mẫu đi kèm**: [cover_template.docx](./resources/cover_template.docx), [cover_frame.png](./resources/cover_frame.png), [cover_logo_apag.png](./resources/cover_logo_apag.png).

## Quy chuẩn trình bày bắt buộc

### 1. Khổ trang và đánh số trang 4 Section (chuẩn báo cáo Steam)
- **Khổ giấy và lề**: A4 (`21.0 x 29.7 cm`), lề trên `2.0 cm`, lề dưới `2.0 cm`, lề trái `3.0 cm`, lề phải `2.0 cm`. Không có số trang hay chữ ở `header`.
- **Section 0 (Trang bìa)**: Gói gọn trên đúng 1 trang, không đánh số trang. Khung viền và logo `APAG 1959` căn giữa theo tâm vùng lề `16.0 cm`, toàn bộ đoạn bìa phải đặt tường minh `first_line_indent = 0 cm` để tránh lệch phải khi tệp nguồn có `firstLine` mặc định.
- **Section 1 (Phần thủ tục đầu)**: Bao gồm Lời cam đoan, Lời cảm ơn, Mục lục, Danh mục từ viết tắt, Danh mục bảng biểu và hình vẽ. Đánh số chữ số La Mã viết thường (`i, ii, iii...`) căn giữa chân trang, chỉ hiển thị số thuần, phông `Times New Roman` 12pt màu đen `#000000`.
- **Section 2 (Phần nội dung chính)**: Từ `MỞ ĐẦU` / `PHẦN MỞ ĐẦU` qua các chương đến hết `TÀI LIỆU THAM KHẢO`. Đặt lại số trang Ả Rập bắt đầu từ `1` (`1, 2, 3...`), căn giữa chân trang, phông `Times New Roman` 12pt màu đen `#000000`.
- **Section 3 (`PHỤ LỤC`)**: Không đánh số trang (giữ footer rỗng riêng biệt không liên kết về Section 2).

### 2. Phông chữ, văn bản và màu sắc đen trắng
- **100% phông `Times New Roman` và màu chữ đen thuần `#000000`**.
- `Heading 1`: 15pt, in đậm, căn giữa, `space_before=6pt`, `space_after=12pt`, giãn dòng `1.2`.
- `Heading 2`: 14pt, in đậm, căn trái, `space_before=12pt`, `space_after=6pt`, giãn dòng `1.25`, `keep_with_next=True`.
- `Heading 3`: 13pt, in đậm, căn trái, `space_before=8pt`, `space_after=4pt`, giãn dòng `1.25`, `keep_with_next=True`.
- `Heading 4`: 13pt, in đậm + nghiêng, căn trái, `space_before=6pt`, `space_after=4pt`, giãn dòng `1.25`, `keep_with_next=True`.
- **Nội dung chính**: 13pt, căn đều hai bên (`JUSTIFY`), giãn dòng `1.35`, thụt đầu dòng `1.0 cm`, `space_before=0pt`, `space_after=6pt`.
- **Tiêu đề bảng và chú thích hình**: `Bảng X.Y...` căn giữa, đậm, `12.5pt`, `keep_with_next=True`; `Hình X.Y...` căn giữa, nghiêng, `12pt`.
- **Văn phong học thuật**: Diễn giải mạch lạc, hạn chế đóng mở ngoặc đơn không cần thiết, tuyệt đối **không dùng dấu chấm tròn (`•`, `●`, `◦`, `List Bullet`)**.

### 3. Mục liệt kê gạch ngang thẳng hàng (`- \t`)
- Mọi mục liệt kê bắt đầu bằng `- ` trong văn bản phải đặt `left_indent = 1.0 cm` (`567 dxa`), `first_line_indent = -0.45 cm`, chèn ký tự tab `<w:tab/>` ngay sau `- ` và gắn tab stop trái tại `567 dxa` để chữ ở dòng đầu và các dòng xuống hàng thẳng tắp theo trục dọc.
- Trong ô bảng: đặt `left_indent = 0.35 cm` (`198 dxa`), `first_line_indent = -0.35 cm`, chèn `<w:tab/>` sau `- ` và tab stop trái tại `198 dxa`.

### 4. Bảng biểu đen trắng
- Toàn bộ ô bảng nền trắng thuần `#FFFFFF`, viền đen `#000000` (`outer sz=6`, `inner sz=4`).
- Hàng tiêu đề bật lặp sang trang (`w:tblHeader`), `w:cantSplit`, chữ `12pt` đậm căn giữa. Hàng dữ liệu bật `w:cantSplit`, chữ `11.5pt` giãn dòng `1.25`. Các cột mã ngắn (`STT`, `Mã lỗi`) rộng tối thiểu `860 dxa` (`1.5 cm`) để không bị xuống dòng gãy chữ.

## Quy trình thực thi bằng công cụ có sẵn

### Trường hợp A: Định dạng lại một tệp `.docx` có sẵn (bảo toàn 100% nội dung)
1. Sao lưu bản gốc trước khi chạy để đối chiếu toàn vẹn nội dung.
2. Chạy [format_docx.py](./scripts/format_docx.py):
   ```powershell
   python .\.agents\skills\apag-docx-format\scripts\format_docx.py --input "<duong_dan_file.docx>"
   ```
3. Nếu cần thay trang bìa chuẩn APAG (dùng mặc định hoặc ghi đè thông tin sinh viên), chạy [apply_cover.py](./scripts/apply_cover.py):
   ```powershell
   python .\.agents\skills\apag-docx-format\scripts\apply_cover.py --input "<duong_dan_file.docx>" --title "DÒNG 1|DÒNG 2|DÒNG 3" --course "Tên học phần" --lecturer "Tên giảng viên"
   ```
   (Mặc định `--student "Nguyễn Trung Dũng"`, `--student-id "2305HTTA006"`, `--class-name "2305HTTA"`, `--year "2026"`).

### Trường hợp B: Tạo báo cáo `.docx` mới từ đầu bằng Python
- Dùng [cover_template.docx](./resources/cover_template.docx) làm tệp nền hoặc xây dựng nội dung rồi chạy [apply_cover.py](./scripts/apply_cover.py) và [format_docx.py](./scripts/format_docx.py) để áp dụng đồng bộ trang bìa, 4 Section đánh số trang, bảng đen trắng và căn thẳng hàng `- \t`.

## Bước kiểm chứng bắt buộc
Sau mỗi lần tạo hoặc định dạng lại tệp, luôn chạy [verify_docx.py](./scripts/verify_docx.py) để cập nhật Mục lục tự động qua Microsoft Word COM và kiểm tra toàn diện:
```powershell
python .\.agents\skills\apag-docx-format\scripts\verify_docx.py --input "<duong_dan_file.docx>" --update-toc --orig-backup "<duong_dan_ban_sao_goc.docx>"
```
Xác nhận các chỉ số đạt chuẩn: `Bullet dots: 0`, `Non-black runs: 0`, `Non-TNR runs: 0`, `Table shading: {'FFFFFF'}`, `Dash without tab: 0`, trang bìa gói gọn đúng 1 trang không số, Phần đầu đánh `i, ii...`, Nội dung chính đánh `1, 2...` và Phụ lục không đánh số.
