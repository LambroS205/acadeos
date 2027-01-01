# Chỉ mục tài liệu dự án AcadeOS

Tất cả tài liệu `.md` và tài liệu/sơ đồ `.html` phục vụ con người đọc của dự án **AcadeOS** đều được tổ chức tại đây theo quy chuẩn phân nhóm. Khi thêm mới bất kỳ tài liệu nào, hãy cập nhật 1 dòng mô tả vào đúng mục bên dưới.

## 01-tong-quan/ — Tổng quan, mục tiêu, phạm vi, roadmap

* [Tài liệu đặc tả dự án AcadeOS](01-tong-quan/acadeos-spec.md) — Tổng quan nghiệp vụ, phạm vi khoanh vùng, phân quyền RBAC, tech stack và quy tắc phát triển cho hệ thống AcadeOS.
* [Thuyết minh khóa luận tốt nghiệp AcadeOS](01-tong-quan/thuyet-minh-khoa-luan-acadeos.docx) — Thuyết minh khóa luận tốt nghiệp chuẩn APAG gồm trang bìa, lời cam đoan, mục lục, phần mở đầu, đề cương chi tiết 5 chương và tài liệu tham khảo.
* [Kế hoạch phát triển chi tiết AcadeOS](01-tong-quan/development-roadmap.md) — Lộ trình thực hiện 7 giai đoạn (10 tuần, đến 14/03/2027) từ thiết lập hạ tầng Cloud, xây dựng các phân hệ Multi-Tenant, kiểm thử đến hoàn thiện khóa luận.
* [Báo cáo Khóa luận tốt nghiệp AcadeOS (Word)](01-tong-quan/bao-cao-khoa-luan-acadeos.docx) — Báo cáo đầy đủ 5 chương chuẩn thể thức đen trắng APAG (4 section đánh số trang, Mục lục tự động, 6 sơ đồ UML/ERD, 8 ảnh giao diện thật, 16 tài liệu tham khảo IEEE).
* [Báo cáo Khóa luận tốt nghiệp AcadeOS (PDF)](01-tong-quan/bao-cao-khoa-luan-acadeos.pdf) — Bản xuất in PDF chính thức từ Microsoft Word sau khi cập nhật Mục lục tự động và kiểm chứng toàn bộ bố cục.
* [Slide bảo vệ Khóa luận tốt nghiệp AcadeOS](01-tong-quan/slide-bao-ve-acadeos.pptx) — Bộ 14 slide thuyết trình 16:9 trình bày kiến trúc Multi-Tenant, kết quả sản phẩm thực tế, so sánh APAG vs Demo-Uni và kết quả kiểm thử.

## 02-ky-thuat/ — Kiến trúc, API, CSDL, bảo mật, tích hợp

* [Kiến trúc Đa tổ chức (Multi-Tenant) AcadeOS](02-ky-thuat/multi-tenant-architecture.md) — Chiến lược cô lập dữ liệu organization_id + PostgreSQL RLS, cấu hình White-Label JSONB, phân quyền 6 vai trò và quy trình onboarding tổ chức mới.
* [Báo cáo & Bộ ca kiểm thử hệ thống AcadeOS](02-ky-thuat/test-cases.md) — Tổng hợp kết quả kiểm thử Unit Test (33/33 PASS), E2E trực tiếp trên Vercel (13/13 PASS) và bảo mật RBAC/Multi-Tenant phục vụ Chương 4 khóa luận.

## 03-san-pham/ — PRD, đặc tả tính năng, user stories, nghiệp vụ

* *(Chưa có tài liệu)*

## 04-van-hanh/ — Deploy Vercel/Supabase, CI/CD, backup, runbook

* [Kịch bản demo trực tiếp & Chuẩn bị phản biện AcadeOS](04-van-hanh/kich-ban-demo-bao-ve.md) — Kịch bản trình diễn live 12 phút trên Vercel (apag & demo-uni), bảng tài khoản/URL, phương án dự phòng sự cố và 8 câu hỏi phản biện Hội đồng.

## 05-mau/ — Biểu mẫu, template, checklist tái sử dụng

* [Mẫu thuyết minh khóa luận](05-mau/mau-thuyet-minh-khoa-luan.pdf) — Tài liệu mẫu chuẩn bố cục thuyết minh khóa luận ngành Hệ thống thông tin tại Học viện Hành chính và Quản trị công.
* [Prompt tạo thuyết minh khóa luận AcadeOS](05-mau/prompt-tao-thuyet-minh-khoa-luan.md) — Câu lệnh chuẩn hóa gửi cho Antigravity để sinh tự động file thuyết minh khóa luận định dạng `.docx`.

## 06-design/ — UI/UX, wireframe, sơ đồ UML/BPMN/ERD

* [Hệ thống sơ đồ UML & ERD Multi-Tenant AcadeOS](06-design/acadeos-uml-erd.md) — Tài liệu Mermaid gồm 8 sơ đồ (Kiến trúc 5 phân hệ, Use Case, 3 Tuần tự, Hoạt động, Trạng thái, ERD 15 bảng) kèm từ điển dữ liệu và ma trận RLS.
* [Trình xem sơ đồ AcadeOS (HTML)](06-design/acadeos-diagrams.html) — Bản HTML tự chứa hiển thị trực quan toàn bộ 8 sơ đồ Mermaid, hỗ trợ điều hướng nhanh và in ấn đưa vào báo cáo khóa luận.

## 99-ghi-chu/ — Nháp, ghi chú nhanh, biên bản làm việc

* *(Chưa có tài liệu)*
