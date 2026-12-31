# Hệ thống Sơ đồ UML, ERD và Kiến trúc Multi-Tenant — AcadeOS

> **Đề tài:** Xây dựng hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề nghiệp (**AcadeOS**)  
> **Quyết định giao đề tài:** 5390-QĐ/HVHCQTC ngày 07/12/2026  
> **Mục tiêu:** Tài liệu hóa đầy đủ kiến trúc 5 phân hệ đa tổ chức (Multi-Tenant), biểu đồ UML (Use Case, Tuần tự, Hoạt động, Trạng thái) và sơ đồ thực thể – liên kết ERD gồm **15 bảng chuẩn hóa PostgreSQL/Supabase**.  
> **Bản xem trực quan tương tác:** [acadeos-diagrams.html](acadeos-diagrams.html)

---

## 1. Kiến trúc tổng thể hệ sinh thái 5 phân hệ Multi-Tenant

```mermaid
flowchart TB
    subgraph Clients["Tầng Người dùng & Cơ quan bên ngoài"]
        U_SA["SUPER_ADMIN\n(Quản trị đa tổ chức)"]
        U_OA["ORG_ADMIN\n(Quản trị trường)"]
        U_ST["STAFF\n(Chuyên viên một cửa)"]
        U_AD["ADVISOR\n(Cố vấn học tập)"]
        U_SV["STUDENT\n(Sinh viên)"]
        U_PB["PUBLIC\n(Nhà tuyển dụng / Cơ quan xác thực)"]
    end

    subgraph Edge["Vercel (Free Tier) — Next.js App Router + TypeScript"]
        MW["Middleware\n(Auth Session + RBAC + Tenant Context)"]
        UI["UI Layer\n(Tailwind CSS + shadcn/ui + Recharts)"]
        SA["Server Actions & Route Handlers\n(Zod Validation + PDF/QR + Business Logic)"]
        PUB["Tuyến công khai\n/verify/[code] & /portfolio/[token]"]
    end

    subgraph CoreModules["5 Phân hệ Quy hoạch Hệ sinh thái AcadeOS"]
        M1["1. Hành chính một cửa số\n(Triển khai 100%)"]
        M2["2. Học vụ & NCKH\n(Triển khai 100%)"]
        M3["3. Năng lực số & Cảnh báo sớm\n(Triển khai 100%)"]
        M4["4. Kết nối năng lực nghề nghiệp\n(Portfolio & Cơ hội thực tập)"]
        M5["5. Quản lý Học phí\n(VietQR động / Giả lập)"]
    end

    subgraph Cloud["Supabase (Free Tier) & Dịch vụ tích hợp"]
        DB["PostgreSQL + Prisma ORM\n(15 bảng cô lập organization_id + RLS)"]
        AUTH["Supabase Auth (JWT)"]
        STG["Supabase Storage\n(Minh chứng ≤5MB & PDF)"]
        RT["Supabase Realtime\n(Cập nhật trạng thái hồ sơ)"]
        MAIL["Resend\n(Email cảnh báo & kết quả)"]
        CRON["GitHub Actions\n(Keep-alive cron 3 ngày/lần)"]
    end

    U_SA & U_OA & U_ST & U_AD & U_SV --> MW
    U_PB --> PUB
    MW --> UI --> SA
    PUB --> SA
    SA --> M1 & M2 & M3 & M4 & M5
    M1 & M2 & M3 & M4 & M5 --> DB
    SA --> AUTH & STG & RT & MAIL
    CRON -->|"GET /api/health"| SA
```

---

## 2. Biểu đồ Use Case tổng quát

```mermaid
flowchart LR
    SA(["SUPER_ADMIN\n(Quản trị nền tảng)"])
    OA(["ORG_ADMIN\n(Quản trị tổ chức)"])
    ST(["STAFF\n(Chuyên viên hành chính)"])
    AD(["ADVISOR\n(Cố vấn học tập)"])
    SV(["STUDENT\n(Sinh viên)"])
    PB(["PUBLIC\n(Khách / Nhà tuyển dụng)"])

    subgraph Sys["Hệ sinh thái AcadeOS (Multi-Tenant)"]
        UC1["UC01: Quản lý đa tổ chức & White-label branding"]
        UC2["UC02: Cấu hình quy chế SLA, trọng số năng lực & cảnh báo"]
        UC3["UC03: Quản lý khoa, lớp, học kỳ, học phần & người dùng"]
        UC4["UC04: Xem Dashboard thống kê SLA & rủi ro học vụ"]
        UC5["UC05: Quản lý danh mục thủ tục một cửa"]
        UC6["UC06: Nộp đơn một cửa, đính kèm minh chứng & theo dõi SLA"]
        UC7["UC07: Thẩm định, yêu cầu bổ sung, phê duyệt/từ chối hồ sơ"]
        UC8["UC08: Xuất văn bản PDF gắn mã QR xác thực"]
        UC9["UC09: Cập nhật bảng điểm, học phần & chuyên cần"]
        UC10["UC10: Xem bảng điểm, NCKH, chứng chỉ & thực tập"]
        UC11["UC11: Xem Biểu đồ năng lực số 5 trục (Radar Chart)"]
        UC12["UC12: Nhận & xử lý Cảnh báo sớm học vụ"]
        UC13["UC13: Chia sẻ Portfolio năng lực nghề nghiệp"]
        UC14["UC14: Quản lý & khám phá cơ hội thực tập/việc làm"]
        UC15["UC15: Quét QR xác thực văn bản /verify/[code]"]
        UC16["UC16: Xem hồ sơ năng lực công khai /portfolio/[token]"]
    end

    SA --> UC1
    OA --> UC2 & UC3 & UC4 & UC5
    ST --> UC5 & UC7 & UC8 & UC9 & UC14
    AD --> UC7 & UC10 & UC11 & UC12
    SV --> UC6 & UC10 & UC11 & UC12 & UC13 & UC14
    PB --> UC15 & UC16
```

---

## 3. Biểu đồ tuần tự — Nộp, duyệt hồ sơ một cửa và cấp PDF gắn mã QR

```mermaid
sequenceDiagram
    actor SV as Sinh viên (STUDENT)
    actor ST as Chuyên viên (STAFF)
    participant UI as Next.js UI
    participant SA as Server Actions / API
    participant DB as PostgreSQL (Prisma + RLS)
    participant STG as Supabase Storage
    participant RT as Supabase Realtime
    participant PDF as @react-pdf/renderer + qrcode

    SV->>UI: Chọn thủ tục, nhập thông tin & đính kèm minh chứng (≤5MB)
    UI->>SA: submitServiceRequest(data)
    SA->>STG: Upload tệp minh chứng theo org_id
    SA->>DB: INSERT service_requests (SUBMITTED, sla_due_at) + audit_log
    DB-->>RT: Phát sự kiện thay đổi trạng thái
    RT-->>ST: Cập nhật hàng đợi hồ sơ mới thời gian thực

    ST->>UI: Mở hồ sơ, thẩm định minh chứng
    ST->>SA: reviewRequest(APPROVED)
    SA->>PDF: Sinh PDF theo branding tổ chức + nhúng QR /verify/[code]
    PDF-->>SA: Buffer PDF tiếng Việt Unicode
    SA->>STG: Lưu văn bản PDF đã ký duyệt
    SA->>DB: TRANSACTION: UPDATE ISSUED + INSERT issued_documents + audit_log
    DB-->>RT: Đồng bộ trạng thái ISSUED
    RT-->>SV: Thông báo hoàn tất & hiển thị nút tải PDF
```

---

## 4. Biểu đồ tuần tự — Xác thực văn bản PDF công khai qua mã QR

```mermaid
sequenceDiagram
    actor PB as Cơ quan / Nhà tuyển dụng (PUBLIC)
    participant Page as Trang /verify/[code]
    participant RPC as Hàm public.verify_issued_document()
    participant DB as PostgreSQL (organizations + issued_documents)

    PB->>Page: Quét mã QR trên văn bản PDF
    Page->>RPC: Gọi truy vấn chỉ đọc với mã document_code
    RPC->>DB: Kiểm tra tồn tại, organization.name, trạng thái hiệu lực
    alt Văn bản hợp lệ và chưa thu hồi
        DB-->>RPC: Trả về thông tin tối thiểu (mã VB, tên SV, loại giấy, ngày cấp, đơn vị cấp)
        RPC-->>Page: Hiển thị chứng thực HỢP LỆ kèm logo tổ chức
    else Không tìm thấy hoặc đã thu hồi
        DB-->>RPC: Trả về rỗng / is_revoked = true
        RPC-->>Page: Cảnh báo KHÔNG HỢP LỆ / ĐÃ THU HỒI
    end
```

---

## 5. Biểu đồ tuần tự — Tổng hợp Biểu đồ năng lực số, Cảnh báo sớm & Portfolio

```mermaid
sequenceDiagram
    actor SV as Sinh viên
    actor AD as Cố vấn học tập
    participant Engine as Competency & EWS Engine
    participant DB as PostgreSQL (RLS)
    participant Mail as Resend Email

    Engine->>DB: Đọc organizations.settings, enrollments, research_achievements
    Engine->>Engine: Tính 5 trục năng lực [0-100] theo trọng số tổ chức
    Engine->>DB: Lưu competency_snapshots (kèm share_token nếu công khai)
    Engine->>Engine: Đánh giá quy tắc LOW / MEDIUM / CRITICAL
    alt Phát hiện rủi ro MEDIUM hoặc CRITICAL
        Engine->>DB: INSERT early_warning_alerts
        Engine->>Mail: Gửi email cảnh báo tới Sinh viên & Cố vấn học tập
        Mail-->>AD: Thông báo sinh viên cần hỗ trợ
    end
    SV->>DB: Bật chia sẻ công khai portfolio & lấy đường dẫn /portfolio/[token]
```

---

## 6. Biểu đồ hoạt động — Quy trình thẩm định hồ sơ một cửa có kiểm soát SLA

```mermaid
flowchart TD
    Start(["Bắt đầu"]) --> A["Sinh viên khởi tạo bản nháp (DRAFT)"]
    A --> B{"Đính kèm đủ minh chứng?\n(≤5MB mỗi tệp)"}
    B -- "Chưa đủ" --> A
    B -- "Đã đủ" --> C["Nộp hồ sơ (SUBMITTED)\nKhởi động bộ đếm SLA theo cấu hình tổ chức"]
    C --> D["Chuyên viên tiếp nhận & chuyển IN_REVIEW\n(Ghi Audit Log)"]
    D --> E{"Kiểm tra tính hợp lệ"}
    E -- "Cần bổ sung" --> F["Chuyển NEED_REVISION\nGửi lý do yêu cầu bổ sung"]
    F --> G["Sinh viên cập nhật & nộp lại"]
    G --> D
    E -- "Không đủ điều kiện" --> H["Chuyển REJECTED\nGhi rõ lý do từ chối"]
    H --> End(["Kết thúc"])
    E -- "Hợp lệ" --> I{"Cần bước sơ duyệt\ncủa Cố vấn?"}
    I -- "Có" --> J["Cố vấn học tập xác nhận sơ duyệt"]
    J --> K["Phê duyệt APPROVED"]
    I -- "Không" --> K
    K --> L["Sinh văn bản PDF chuẩn nhận diện tổ chức\nNhúng mã QR /verify/[code]"]
    L --> M["Cấp phát văn bản (ISSUED)\nLưu Storage + Audit Log + Email"]
    M --> End
```

---

## 7. Biểu đồ trạng thái — Vòng đời hồ sơ hành chính một cửa

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Sinh viên tạo đơn
    DRAFT --> SUBMITTED: Nộp hồ sơ + tính hạn SLA
    SUBMITTED --> IN_REVIEW: Chuyên viên tiếp nhận
    IN_REVIEW --> NEED_REVISION: Thiếu / sai minh chứng
    NEED_REVISION --> IN_REVIEW: Sinh viên bổ sung lại
    IN_REVIEW --> APPROVED: Đạt yêu cầu thẩm định
    IN_REVIEW --> REJECTED: Không đủ điều kiện
    APPROVED --> ISSUED: Sinh PDF gắn mã QR xác thực
    ISSUED --> [*]
    REJECTED --> [*]
```

---

## 8. Sơ đồ thực thể – liên kết ERD (15 bảng Multi-Tenant)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ DEPARTMENTS : "has"
    ORGANIZATIONS ||--o{ ACADEMIC_CLASSES : "has"
    ORGANIZATIONS ||--o{ PROFILES : "owns"
    ORGANIZATIONS ||--o{ PROCEDURE_TEMPLATES : "configures"
    ORGANIZATIONS ||--o{ SERVICE_REQUESTS : "scopes"
    ORGANIZATIONS ||--o{ ACADEMIC_TERMS : "defines"
    ORGANIZATIONS ||--o{ COURSES : "offers"
    ORGANIZATIONS ||--o{ CAREER_OPPORTUNITIES : "publishes"

    DEPARTMENTS ||--o{ ACADEMIC_CLASSES : "contains"
    DEPARTMENTS ||--o{ PROFILES : "assigns"
    DEPARTMENTS ||--o{ COURSES : "manages"
    ACADEMIC_CLASSES ||--o{ PROFILES : "enrolls"
    PROFILES ||--o{ ACADEMIC_CLASSES : "advises"

    PROCEDURE_TEMPLATES ||--o{ SERVICE_REQUESTS : "instantiates"
    PROFILES ||--o{ SERVICE_REQUESTS : "submits"
    SERVICE_REQUESTS ||--o{ REQUEST_AUDIT_LOGS : "logs"
    PROFILES ||--o{ REQUEST_AUDIT_LOGS : "performs"
    SERVICE_REQUESTS ||--o| ISSUED_DOCUMENTS : "issues"

    ACADEMIC_TERMS ||--o{ ENROLLMENTS : "contains"
    COURSES ||--o{ ENROLLMENTS : "registers"
    PROFILES ||--o{ ENROLLMENTS : "studies"
    PROFILES ||--o{ RESEARCH_ACHIEVEMENTS : "achieves"

    PROFILES ||--o{ COMPETENCY_SNAPSHOTS : "generates"
    PROFILES ||--o{ EARLY_WARNING_ALERTS : "receives"
    ACADEMIC_TERMS ||--o{ EARLY_WARNING_ALERTS : "triggers"

    ORGANIZATIONS {
        uuid id PK
        text slug UK
        text name
        text custom_domain UK
        jsonb branding
        jsonb settings
        boolean is_active
        timestamptz created_at
    }
    DEPARTMENTS {
        uuid id PK
        uuid organization_id FK
        text code
        text name
    }
    ACADEMIC_CLASSES {
        uuid id PK
        uuid organization_id FK
        uuid department_id FK
        uuid advisor_id FK
        text code
        text cohort
    }
    PROFILES {
        uuid id PK
        uuid organization_id FK
        uuid department_id FK
        uuid class_id FK
        text user_code
        text email
        text full_name
        user_role role
        text portfolio_token UK
        boolean is_portfolio_public
    }
    PROCEDURE_TEMPLATES {
        uuid id PK
        uuid organization_id FK
        text code
        text name
        integer sla_hours
        boolean requires_advisor
        numeric fee_amount
        jsonb form_schema
    }
    SERVICE_REQUESTS {
        uuid id PK
        uuid organization_id FK
        uuid template_id FK
        uuid student_id FK
        text request_code UK
        request_status status
        jsonb payload
        text attachment_url
        timestamptz sla_due_at
        timestamptz submitted_at
    }
    REQUEST_AUDIT_LOGS {
        uuid id PK
        uuid organization_id FK
        uuid request_id FK
        uuid actor_id FK
        request_status from_status
        request_status to_status
        text note
        timestamptz created_at
    }
    ISSUED_DOCUMENTS {
        uuid id PK
        uuid organization_id FK
        uuid request_id FK
        text document_code UK
        text pdf_path
        text qr_hash
        boolean is_revoked
        timestamptz issued_at
    }
    ACADEMIC_TERMS {
        uuid id PK
        uuid organization_id FK
        text code
        text name
        date start_date
        date end_date
        boolean is_current
    }
    COURSES {
        uuid id PK
        uuid organization_id FK
        uuid department_id FK
        text code
        text name
        integer credits
        competency_pillar pillar
    }
    ENROLLMENTS {
        uuid id PK
        uuid organization_id FK
        uuid term_id FK
        uuid course_id FK
        uuid student_id FK
        numeric score_10
        numeric absence_pct
        boolean is_passed
    }
    RESEARCH_ACHIEVEMENTS {
        uuid id PK
        uuid organization_id FK
        uuid student_id FK
        achievement_type type
        text title
        text level
        numeric bonus_points
        boolean is_verified
    }
    COMPETENCY_SNAPSHOTS {
        uuid id PK
        uuid organization_id FK
        uuid student_id FK
        numeric foundation_score
        numeric major_score
        numeric public_admin_score
        numeric digital_skill_score
        numeric research_score
        numeric overall_score
        timestamptz computed_at
    }
    CAREER_OPPORTUNITIES {
        uuid id PK
        uuid organization_id FK
        text title
        text company_name
        opportunity_type type
        competency_pillar target_pillar
        numeric min_score
        boolean is_active
    }
    EARLY_WARNING_ALERTS {
        uuid id PK
        uuid organization_id FK
        uuid student_id FK
        uuid term_id FK
        alert_severity severity
        alert_status status
        text reason
        boolean email_sent
        timestamptz created_at
    }
```

---

## 9. Từ điển bảng dữ liệu & Tóm tắt cô lập RLS

| STT | Bảng PostgreSQL | Phân nhóm | Khóa cô lập Tenant | Ghi chú bảo mật RLS |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `organizations` | Multi-Tenant | `id` (PK gốc) | Chỉ `SUPER_ADMIN` sửa toàn bộ; thành viên đọc tổ chức của chính mình. |
| 2 | `departments` | Tổ chức | `organization_id` | Mọi thành viên đọc trong tổ chức; `ORG_ADMIN` ghi. |
| 3 | `academic_classes` | Tổ chức | `organization_id` | Mọi thành viên đọc trong tổ chức; `ORG_ADMIN` ghi. |
| 4 | `profiles` | Định danh | `organization_id` | Người dùng đọc/sửa hồ sơ mình (không tự đổi `role`); `STAFF`/`ADVISOR`/`ORG_ADMIN` đọc trong tổ chức. |
| 5 | `procedure_templates` | Một cửa | `organization_id` | Thành viên đọc mẫu kích hoạt; `STAFF`/`ORG_ADMIN` quản trị. |
| 6 | `service_requests` | Một cửa | `organization_id` | `STUDENT` xem/tạo đơn riêng; `ADVISOR`/`STAFF`/`ORG_ADMIN` xem/xử lý trong tổ chức. |
| 7 | `request_audit_logs` | Một cửa | `organization_id` | Chỉ đọc theo quyền xem `service_requests`; chỉ ghi nhật ký kiểm toán. |
| 8 | `issued_documents` | Một cửa | `organization_id` | `PUBLIC` tra cứu chỉ qua hàm `public.verify_issued_document(code)`. |
| 9 | `academic_terms` | Học vụ | `organization_id` | Thành viên đọc; `ORG_ADMIN`/`STAFF` quản trị. |
| 10 | `courses` | Học vụ | `organization_id` | Thành viên đọc; `ORG_ADMIN`/`STAFF` quản trị. |
| 11 | `enrollments` | Học vụ | `organization_id` | `STUDENT` xem điểm riêng; `ADVISOR`/`STAFF`/`ORG_ADMIN` xem và cập nhật trong tổ chức. |
| 12 | `research_achievements` | NCKH | `organization_id` | `STUDENT` xem/đăng ký thành tích riêng; `ADVISOR`/`STAFF` xác minh. |
| 13 | `competency_snapshots` | Năng lực số | `organization_id` | `STUDENT` xem riêng; `PUBLIC` xem bản công khai qua `public.get_public_portfolio(token)`. |
| 14 | `career_opportunities` | Nghề nghiệp | `organization_id` | Thành viên đọc tin đang mở; `STAFF`/`ORG_ADMIN` quản trị. |
| 15 | `early_warning_alerts` | Cảnh báo sớm | `organization_id` | `STUDENT` xem cảnh báo riêng; `ADVISOR`/`STAFF`/`ORG_ADMIN` xem & xử lý trong tổ chức. |
