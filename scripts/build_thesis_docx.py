#!/usr/bin/env python3
"""
Xây dựng Báo cáo Khóa luận tốt nghiệp 5 chương chuẩn APAG cho đề tài AcadeOS.
Xuất ra: docs/01-tong-quan/bao-cao-khoa-luan-acadeos.docx
"""
import os
import sys
import docx
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIAG_DIR = os.path.join(ROOT, "assets", "diagrams")
SHOT_DIR = os.path.join(ROOT, "assets", "screenshots")
OUT_DOCX = os.path.join(ROOT, "docs", "01-tong-quan", "bao-cao-khoa-luan-acadeos.docx")

BLACK = RGBColor(0x00, 0x00, 0x00)


def set_tnr(run, size_pt=13, bold=False, italic=False):
    run.font.name = "Times New Roman"
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.italic = italic
    run.font.color.rgb = BLACK
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"]:
        rFonts.set(qn(attr), "Times New Roman")


def add_p(doc, text="", align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=0, space_after=6,
          line_spacing=1.35, first_indent=1.0, bold=False, italic=False, size_pt=13):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    pf.first_line_indent = Cm(first_indent)
    if text:
        r = p.add_run(text)
        set_tnr(r, size_pt=size_pt, bold=bold, italic=italic)
    return p


def add_dash(doc, lead_bold, body_text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    pf = p.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(4)
    pf.line_spacing = 1.3
    r0 = p.add_run("- ")
    set_tnr(r0, size_pt=13)
    if lead_bold:
        r1 = p.add_run(lead_bold + " ")
        set_tnr(r1, size_pt=13, bold=True)
    r2 = p.add_run(body_text)
    set_tnr(r2, size_pt=13)
    return p


def add_h1(doc, title, page_break=False):
    if page_break:
        doc.add_page_break()
    p = doc.add_paragraph(style="Heading 1")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(12)
    p.paragraph_format.line_spacing = 1.2
    p.paragraph_format.first_line_indent = Cm(0)
    r = p.add_run(title)
    set_tnr(r, size_pt=15, bold=True)
    return p


def add_h2(doc, title):
    p = doc.add_paragraph(style="Heading 2")
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.25
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(title)
    set_tnr(r, size_pt=14, bold=True)
    return p


def add_h3(doc, title):
    p = doc.add_paragraph(style="Heading 3")
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.25
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(title)
    set_tnr(r, size_pt=13, bold=True)
    return p


def add_code_block(doc, lines):
    for line in lines:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf = p.paragraph_format
        pf.left_indent = Cm(0.8)
        pf.first_line_indent = Cm(0)
        pf.space_before = Pt(0)
        pf.space_after = Pt(1)
        pf.line_spacing = 1.15
        r = p.add_run(line)
        set_tnr(r, size_pt=10.5, bold=False)


def add_formula(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0)
    pf.space_before = Pt(4)
    pf.space_after = Pt(6)
    pf.line_spacing = 1.25
    r = p.add_run(text)
    set_tnr(r, size_pt=12.5, italic=True)
    return p


def add_table(doc, caption, headers, rows):
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.first_line_indent = Cm(0)
    cap.paragraph_format.space_before = Pt(8)
    cap.paragraph_format.space_after = Pt(4)
    cap.paragraph_format.keep_with_next = True
    rc = cap.add_run(caption)
    set_tnr(rc, size_pt=12.5, bold=True)

    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.style = "Table Grid"
    for c_idx, h in enumerate(headers):
        cell = tbl.rows[0].cells[c_idx]
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(h)
        set_tnr(r, size_pt=12, bold=True)
    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = tbl.rows[r_idx + 1].cells[c_idx]
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            r = p.add_run(str(val))
            set_tnr(r, size_pt=11.5)
    sp = doc.add_paragraph()
    sp.paragraph_format.space_before = Pt(0)
    sp.paragraph_format.space_after = Pt(4)
    return tbl


def add_figure(doc, path, caption, max_w_cm=15.4, max_h_cm=18.5):
    if not os.path.exists(path):
        add_p(doc, f"[Thiếu tệp hình minh họa: {os.path.basename(path)}]",
              align=WD_ALIGN_PARAGRAPH.CENTER, italic=True, first_indent=0)
        return
    with Image.open(path) as im:
        w_px, h_px = im.size
    ratio = h_px / max(1, w_px)
    w_cm = max_w_cm
    h_cm = w_cm * ratio
    if h_cm > max_h_cm:
        h_cm = max_h_cm
        w_cm = h_cm / ratio

    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_img.paragraph_format.first_line_indent = Cm(0)
    p_img.paragraph_format.space_before = Pt(6)
    p_img.paragraph_format.space_after = Pt(3)
    p_img.paragraph_format.keep_with_next = True
    run_img = p_img.add_run()
    run_img.add_picture(path, width=Cm(w_cm))

    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.first_line_indent = Cm(0)
    p_cap.paragraph_format.space_before = Pt(0)
    p_cap.paragraph_format.space_after = Pt(8)
    rc = p_cap.add_run(caption)
    set_tnr(rc, size_pt=12, italic=True)


def add_toc_field(doc):
    p = doc.add_paragraph()
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(6)

    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = ' TOC \\o "1-3" \\h \\z \\u '
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")

    r_begin = p.add_run()
    set_tnr(r_begin, 12)
    r_begin._r.append(fld_begin)
    r_instr = p.add_run()
    set_tnr(r_instr, 12)
    r_instr._r.append(instr)
    r_sep = p.add_run()
    set_tnr(r_sep, 12)
    r_sep._r.append(fld_sep)
    r_txt = p.add_run("Đang cập nhật mục lục tự động qua Microsoft Word...")
    set_tnr(r_txt, 12, italic=True)
    r_end = p.add_run()
    set_tnr(r_end, 12)
    r_end._r.append(fld_end)


def add_front_heading(doc, title, page_break=True):
    if page_break:
        doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(12)
    p.paragraph_format.line_spacing = 1.2
    r = p.add_run(title)
    set_tnr(r, size_pt=15, bold=True)
    return p


def build_front_and_intro(doc):
    # Placeholder Section 0 for apply_cover.py
    p_cov = doc.add_paragraph("Trang bìa chuẩn APAG sẽ được chèn tại đây.")
    p_cov.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_section(docx.enum.section.WD_SECTION.NEW_PAGE)

    # SECTION 1: FRONT MATTER
    add_front_heading(doc, "LỜI CAM ĐOAN", page_break=False)
    add_p(doc, "Tôi xin cam đoan khóa luận tốt nghiệp với đề tài “Xây dựng hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề nghiệp” là công trình nghiên cứu độc lập của bản thân tôi, được thực hiện dưới sự hướng dẫn khoa học của TS. Mai Trung Đông theo Quyết định giao đề tài số 5390-QĐ/HVHCQTC ngày 07 tháng 12 năm 2026 của Học viện Hành chính và Quản trị công.")
    add_p(doc, "Mọi số liệu khảo sát, sơ đồ phân tích thiết kế, mã nguồn phần mềm, kịch bản kiểm thử và ảnh chụp giao diện thực nghiệm trình bày trong báo cáo này đều hoàn toàn trung thực, được trích xuất trực tiếp từ sản phẩm triển khai thực tế tại địa chỉ https://acadeos.vercel.app. Các tài liệu tham khảo, tiêu chuẩn kỹ thuật và thư viện mã nguồn mở kế thừa đều được trích dẫn đầy đủ theo đúng quy chuẩn học thuật IEEE.")
    add_p(doc, "Tôi xin chịu hoàn toàn trách nhiệm trước Hội đồng chấm khóa luận tốt nghiệp và Học viện về tính xác thực của lời cam đoan này.")

    p_sig = doc.add_paragraph()
    p_sig.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_sig.paragraph_format.first_line_indent = Cm(0)
    p_sig.paragraph_format.space_before = Pt(24)
    p_sig.paragraph_format.line_spacing = 1.3
    for line, b, it in [
        ("Hà Nội, ngày 01 tháng 01 năm 2027\n", False, True),
        ("Sinh viên thực hiện\n", True, False),
        ("(Ký và ghi rõ họ tên)\n\n\n\n", False, True),
        ("Nguyễn Trung Dũng", True, False),
    ]:
        r = p_sig.add_run(line)
        set_tnr(r, 13, bold=b, italic=it)

    add_front_heading(doc, "LỜI CẢM ƠN", page_break=True)
    add_p(doc, "Trước hết, tôi xin bày tỏ lòng biết ơn sâu sắc tới TS. Mai Trung Đông, giảng viên hướng dẫn khoa học, người đã tận tình định hướng đề tài, góp ý chuyên môn và theo sát từng giai đoạn từ khảo sát nghiệp vụ, thiết kế kiến trúc đa tổ chức đến hoàn thiện kiểm thử và báo cáo khóa luận tốt nghiệp.")
    add_p(doc, "Tôi xin trân trọng cảm ơn Ban Giám đốc Học viện Hành chính và Quản trị công, các thầy cô giáo Khoa Khoa học liên ngành - Ngoại ngữ - Tin học cùng bộ môn Hệ thống thông tin đã truyền đạt nền tảng kiến thức vững chắc về phân tích thiết kế hệ thống thông tin, quản trị cơ sở dữ liệu và phát triển ứng dụng web trong suốt khóa học 2023 – 2027.")
    add_p(doc, "Xin chân thành cảm ơn gia đình, bạn bè lớp 2305HTTA đã luôn động viên, hỗ trợ và tham gia đóng góp ý kiến trải nghiệm người dùng trong quá trình kiểm thử sản phẩm AcadeOS.")
    add_p(doc, "Mặc dù đã cố gắng hoàn thiện đề tài một cách nghiêm túc và bài bản nhất, do giới hạn về thời gian và phạm vi triển khai thực tế trên hạ tầng miễn phí, báo cáo không tránh khỏi những thiếu sót nhất định. Tôi rất mong nhận được những nhận xét, góp ý quý báu từ Hội đồng để tiếp tục hoàn thiện hệ thống trong tương lai.")

    add_front_heading(doc, "MỤC LỤC", page_break=True)
    add_toc_field(doc)

    add_front_heading(doc, "DANH MỤC CÁC TỪ VIẾT TẮT", page_break=True)
    add_table(doc, "Bảng quy ước các từ viết tắt sử dụng trong khóa luận",
              ["Từ viết tắt", "Thuật ngữ tiếng Anh / đầy đủ", "Giải nghĩa tiếng Việt"],
              [
                  ["APAG", "Academy of Public Administration and Governance", "Học viện Hành chính và Quản trị công"],
                  ["API", "Application Programming Interface", "Giao diện lập trình ứng dụng"],
                  ["CI/CD", "Continuous Integration / Continuous Delivery", "Tích hợp liên tục và triển khai liên tục"],
                  ["CSDL", "Cơ sở dữ liệu", "Hệ thống lưu trữ dữ liệu có cấu trúc"],
                  ["CSV", "Comma-Separated Values", "Định dạng tệp dữ liệu phân cách bằng dấu phẩy"],
                  ["CVHT", "Cố vấn học tập", "Giảng viên phụ trách tư vấn lớp hành chính"],
                  ["ERD", "Entity-Relationship Diagram", "Sơ đồ thực thể - liên kết"],
                  ["GPA", "Grade Point Average", "Điểm trung bình tích lũy học tập"],
                  ["HTTT", "Hệ thống thông tin", "Ngành đào tạo Hệ thống thông tin"],
                  ["JSONB", "Binary JavaScript Object Notation", "Kiểu dữ liệu JSON nhị phân của PostgreSQL"],
                  ["NCKH", "Nghiên cứu khoa học", "Hoạt động nghiên cứu khoa học sinh viên"],
                  ["ORM", "Object-Relational Mapping", "Kỹ thuật ánh xạ đối tượng - quan hệ"],
                  ["PDF", "Portable Document Format", "Định dạng tài liệu di động chuẩn hành chính"],
                  ["QR", "Quick Response Code", "Mã phản hồi nhanh phục vụ xác thực văn bản"],
                  ["RBAC", "Role-Based Access Control", "Kiểm soát truy cập theo vai trò"],
                  ["RLS", "Row Level Security", "Bảo mật ở mức dòng dữ liệu trong PostgreSQL"],
                  ["RPC", "Remote Procedure Call", "Lời gọi thủ tục từ xa trong cơ sở dữ liệu"],
                  ["SaaS", "Software as a Service", "Phần mềm như một dịch vụ đám mây"],
                  ["SLA", "Service Level Agreement", "Cam kết thời hạn và chất lượng xử lý dịch vụ"],
                  ["UML", "Unified Modeling Language", "Ngôn ngữ mô hình hóa thống nhất"],
              ])

    add_front_heading(doc, "DANH MỤC CÁC BẢNG BIỂU", page_break=True)
    for item in [
        "Bảng 1.1. Ngăn xếp công nghệ lựa chọn cho hệ thống AcadeOS",
        "Bảng 2.1. Tổng hợp yêu cầu chức năng cốt lõi của hệ thống AcadeOS",
        "Bảng 2.2. Ma trận phân quyền truy cập RBAC theo 6 tác nhân",
        "Bảng 3.1. Đặc tả 15 bảng dữ liệu trong kiến trúc Multi-Tenant AcadeOS",
        "Bảng 3.2. Bộ quy tắc kích hoạt và xử lý cảnh báo sớm học vụ 3 mức độ",
        "Bảng 4.1. Tổng hợp kết quả kiểm thử tự động và kiểm thử trực tiếp",
        "Bảng 4.2. Các ca kiểm thử Unit Test nghiệp vụ và bảo mật tiêu biểu",
        "Bảng 4.3. Kết quả kiểm thử E2E trực tiếp trên môi trường Production Vercel",
        "Bảng 4.4. Kết quả kiểm thử bảo mật phân quyền RBAC và cô lập Multi-Tenant",
        "Bảng 5.1. Đối chiếu kết quả đạt được so với mục tiêu thuyết minh ban đầu",
    ]:
        add_p(doc, item, align=WD_ALIGN_PARAGRAPH.LEFT, space_after=4, first_indent=0, size_pt=12.5)

    add_front_heading(doc, "DANH MỤC CÁC HÌNH VẼ", page_break=False)
    for item in [
        "Hình 2.1. Biểu đồ Use Case tổng quát của hệ thống AcadeOS với 6 tác nhân",
        "Hình 2.2. Biểu đồ tuần tự quy trình nộp, duyệt hồ sơ một cửa và cấp PDF gắn QR",
        "Hình 2.3. Biểu đồ tuần tự tính Biểu đồ năng lực số, Cảnh báo sớm và Portfolio",
        "Hình 2.4. Biểu đồ trạng thái vòng đời hồ sơ hành chính một cửa",
        "Hình 3.1. Kiến trúc tổng thể hệ sinh thái 5 phân hệ Multi-Tenant AcadeOS",
        "Hình 3.2. Sơ đồ thực thể - liên kết ERD gồm 15 bảng dữ liệu Multi-Tenant",
        "Hình 4.1. Giao diện đăng nhập nhận diện riêng của tổ chức APAG (/org/apag)",
        "Hình 4.2. Trang công khai xác thực văn bản PDF bằng mã QR (/verify/[code])",
        "Hình 4.3. Giao diện Hành chính một cửa phía Sinh viên (/student/requests)",
        "Hình 4.4. Biểu đồ năng lực số 5 trục và xu hướng phát triển (/student/competency)",
        "Hình 4.5. Gợi ý cơ hội nghề nghiệp theo độ phù hợp Match % (/student/opportunities)",
        "Hình 4.6. Màn hình quét và xử lý cảnh báo sớm học vụ 3 mức độ (/advisor/alerts)",
        "Hình 4.7. Dashboard điều hành Lãnh đạo của tổ chức APAG (/admin, #1d4ed8)",
        "Hình 4.8. Dashboard điều hành của tổ chức Demo-Uni minh chứng Multi-Tenant (/admin, #047857)",
    ]:
        add_p(doc, item, align=WD_ALIGN_PARAGRAPH.LEFT, space_after=4, first_indent=0, size_pt=12.5)

    add_p(doc, "", space_before=0, space_after=0, first_indent=0)

    # SECTION 2: PHẦN MỞ ĐẦU
    add_h1(doc, "PHẦN MỞ ĐẦU", page_break=False)
    add_h2(doc, "I. Lý do chọn đề tài")
    add_p(doc, "Trong tiến trình thực hiện Chương trình Chuyển đổi số quốc gia đến năm 2025, định hướng đến năm 2030 theo Quyết định số 749/QĐ-TTg [1] và Đề án Tăng cường ứng dụng công nghệ thông tin và chuyển đổi số trong giáo dục và đào tạo theo Quyết định số 131/QĐ-TTg [2], các cơ sở giáo dục đại học tại Việt Nam đang đứng trước yêu cầu cấp thiết phải hiện đại hóa phương thức quản trị từ mô hình hành chính rời rạc sang hệ sinh thái đại học thông minh lấy người học làm trung tâm [3].")
    add_p(doc, "Thực tế khảo sát cho thấy tại nhiều trường đại học, dữ liệu sinh viên vẫn bị phân mảnh giữa nhiều phần mềm độc lập như cổng đào tạo, bộ phận một cửa tiếp nhận đơn giấy, hồ sơ nghiên cứu khoa học và danh sách cố vấn học tập. Quy trình xin cấp giấy xác nhận sinh viên, giấy giới thiệu thực tập hoặc phúc khảo điểm thường mất thời gian đi lại, thiếu bộ đếm thời hạn SLA minh bạch và khó xác thực tính toàn vẹn của văn bản bản in đối với bên thứ ba. Bên cạnh đó, dữ liệu điểm học phần và thành tích ngoại khóa chưa được tổng hợp trực quan để giúp sinh viên nhận diện điểm mạnh năng lực hay cảnh báo kịp thời rủi ro học vụ trước khi dẫn tới cảnh cáo học tập.")
    add_p(doc, "Xuất phát từ thực tiễn đó, đề tài “Xây dựng hệ sinh thái thông tin quản trị đại học và kết nối năng lực nghề nghiệp” (AcadeOS) được lựa chọn nhằm thiết kế và xây dựng một nền tảng web hợp nhất theo kiến trúc đa tổ chức (Multi-Tenant White-Label), cho phép triển khai đồng thời cho nhiều trường đại học trên cùng một mã nguồn và tối ưu hoàn toàn chi phí vận hành trên hạ tầng đám mây miễn phí.")

    add_h2(doc, "II. Mục tiêu của khóa luận")
    add_p(doc, "Mục tiêu tổng quát của khóa luận là nghiên cứu, phân tích, thiết kế và cài đặt hoàn chỉnh hệ thống web AcadeOS hợp nhất quản lý hành chính một cửa số, học vụ, nghiên cứu khoa học, trực quan hóa năng lực số, cảnh báo sớm học vụ và kết nối cơ hội nghề nghiệp trên mô hình Multi-Tenant an toàn, sẵn sàng vận hành thực tế.")
    add_p(doc, "Các mục tiêu cụ thể bao gồm:")
    add_dash(doc, "Mục tiêu 1:", "Thiết kế kiến trúc đa tổ chức Shared Schema kết hợp organization_id và PostgreSQL Row Level Security trên toàn bộ 15 bảng dữ liệu, cho phép tùy biến nhận diện thương hiệu và quy chế đào tạo động qua cấu hình JSONB.")
    add_dash(doc, "Mục tiêu 2:", "Xây dựng phân hệ Hành chính một cửa số với máy trạng thái duyệt chặt chẽ, ghi nhận Audit Log nguyên tử, theo dõi SLA thời gian thực qua Supabase Realtime, xuất văn bản PDF tiếng Việt gắn mã QR bằng @react-pdf/renderer và xác thực công khai tại /verify/[code].")
    add_dash(doc, "Mục tiêu 3:", "Xây dựng phân hệ Học vụ, NCKH, thuật toán Biểu đồ năng lực số 5 trục chuẩn hóa thang 0 đến 100 điểm, gợi ý việc làm theo tỷ lệ phù hợp Match % và chia sẻ Portfolio công khai.")
    add_dash(doc, "Mục tiêu 4:", "Xây dựng hệ thống Cảnh báo sớm học vụ 3 mức độ có cơ chế chống trùng lặp (idempotent) và Dashboard điều hành Lãnh đạo trực quan hóa chỉ số SLA, năng lực số theo khoa và phân bổ cảnh báo.")

    add_h2(doc, "III. Nhiệm vụ nghiên cứu")
    add_dash(doc, "Nhiệm vụ 1:", "Nghiên cứu cơ sở lý thuyết về đại học thông minh, chính phủ điện tử, phân tích học tập, RBAC/RLS và kiến trúc ứng dụng web hiện đại.")
    add_dash(doc, "Nhiệm vụ 2:", "Khảo sát nghiệp vụ quản trị sinh viên và hành chính một cửa, mô hình hóa hệ thống bằng 8 sơ đồ UML và ERD gồm 15 bảng.")
    add_dash(doc, "Nhiệm vụ 3:", "Thiết kế chi tiết cơ sở dữ liệu, chính sách bảo mật RLS, giao diện 5 cổng vai trò, công thức tính 5 trục năng lực số và bộ quy tắc cảnh báo sớm 3 mức độ.")
    add_dash(doc, "Nhiệm vụ 4:", "Cài đặt, triển khai CI/CD trên GitHub, Vercel và Supabase; thực hiện kiểm thử đa tầng gồm Static TypeScript, Unit Test, E2E trực tiếp trên trình duyệt và kiểm thử bảo mật Multi-Tenant.")

    add_h2(doc, "IV. Đối tượng và phạm vi nghiên cứu")
    add_p(doc, "Đối tượng nghiên cứu của khóa luận là quy trình quản trị hành chính một cửa, quản lý học vụ, đánh giá năng lực tích hợp của sinh viên và cơ chế cô lập dữ liệu đa tổ chức trong hệ thống thông tin đại học số.")
    add_p(doc, "Về phạm vi kiến trúc, hệ thống hướng tới mô hình 5 phân hệ gồm Đào tạo, Nghiên cứu khoa học, Hành chính một cửa, Học phí và Kết nối doanh nghiệp. Về phạm vi cài đặt thực tế trong khóa luận, đề tài tập trung hoàn thiện sâu các phân hệ lõi: Multi-Tenant & Danh mục đào tạo, Hành chính một cửa số & PDF/QR, Học vụ & NCKH, Biểu đồ năng lực số & Match % nghề nghiệp, Cảnh báo sớm học vụ 3 mức độ và Dashboard điều hành. Các phần ngoài phạm vi được khoanh vùng rõ gồm bài toán đăng ký tín chỉ chịu tải cao đồng thời và tích hợp cổng thanh toán ngân hàng thực tế (chỉ sinh mã VietQR mô phỏng cho lệ phí thủ tục).")

    add_h2(doc, "V. Phương pháp nghiên cứu")
    add_dash(doc, "Phương pháp nghiên cứu tài liệu:", "Tổng hợp các quyết định chính sách chuyển đổi số quốc gia, bài báo khoa học IEEE về Smart Campus, Learning Analytics, RBAC và tài liệu kỹ thuật chính thức của Next.js, Supabase, Prisma.")
    add_dash(doc, "Phương pháp phân tích thiết kế hướng đối tượng:", "Sử dụng ngôn ngữ UML và ERD để chuẩn hóa tác nhân, luồng tuần tự, vòng đời trạng thái và mô hình dữ liệu quan hệ.")
    add_dash(doc, "Phương pháp thực nghiệm phần mềm:", "Áp dụng phát triển lặp tăng trưởng theo 7 giai đoạn, kiểm chứng liên tục qua bộ kiểm thử tự động TypeScript/Node test runner và kiểm thử E2E thực tế trên môi trường production Vercel.")

    add_h2(doc, "VI. Đóng góp của khóa luận")
    add_p(doc, "Khóa luận đóng góp một mô hình kiến trúc SaaS Multi-Tenant thực tiễn và tối ưu chi phí bằng không cho các cơ sở giáo dục đại học tại Việt Nam. Về mặt học thuật, báo cáo hệ thống hóa cách kết hợp quy trình hành chính một cửa chuẩn SLA với phân tích học tập trực quan qua Biểu đồ năng lực số 5 trục và cảnh báo sớm idempotent. Về mặt thực tiễn, sản phẩm AcadeOS đã vận hành trực tuyến ổn định với 2 tổ chức độc lập APAG và Demo-Uni tại địa chỉ https://acadeos.vercel.app.")

    add_h2(doc, "VII. Bố cục tổng quát của khóa luận")
    add_p(doc, "Ngoài phần Mở đầu, Tài liệu tham khảo và Phụ lục, nội dung chính của khóa luận gồm 5 chương:")
    add_dash(doc, "Chương 1:", "Cơ sở lý thuyết về hệ thống thông tin quản trị đại học số.")
    add_dash(doc, "Chương 2:", "Khảo sát và phân tích hệ thống AcadeOS.")
    add_dash(doc, "Chương 3:", "Thiết kế hệ thống AcadeOS.")
    add_dash(doc, "Chương 4:", "Cài đặt và kiểm thử hệ thống.")
    add_dash(doc, "Chương 5:", "Đánh giá và kết luận.")

def build_ch1_to_ch3(doc):
    # CHƯƠNG 1
    add_h1(doc, "CHƯƠNG 1: CƠ SỞ LÝ THUYẾT VỀ HỆ THỐNG THÔNG TIN QUẢN TRỊ ĐẠI HỌC SỐ", page_break=True)

    add_h2(doc, "1.1. Tổng quan về chuyển đổi số trong giáo dục đại học và mô hình đại học thông minh")
    add_p(doc, "Chuyển đổi số trong giáo dục đại học không chỉ dừng lại ở việc số hóa tài liệu giấy mà là sự tái cấu trúc toàn diện quy trình quản trị, dạy học và dịch vụ sinh viên dựa trên dữ liệu liên thông [1], [2]. Theo tổng quan nghiên cứu của Chagnon-Lessard và cộng sự [3], mô hình đại học thông minh (Smart Campus) tích hợp đồng thời hạ tầng dữ liệu dùng chung, nền tảng dịch vụ số cho người học và hệ thống phân tích hỗ trợ ra quyết định cho ban lãnh đạo.")
    add_p(doc, "Đối với các trường đại học tại Việt Nam, thách thức lớn nhất là ngân sách duy trì hạ tầng và tình trạng phát triển rời rạc từng phân hệ theo kiểu ống khói dữ liệu (data silos). Mô hình phần mềm đa tổ chức (Multi-Tenant SaaS) cho phép nhiều cơ sở đào tạo chia sẻ chung một nền tảng kỹ thuật chuẩn hóa nhưng vẫn giữ trọn vẹn nhận diện thương hiệu (White-Label) và quyền tự chủ cấu hình quy chế, qua đó giảm mạnh chi phí triển khai và bảo trì.")

    add_h2(doc, "1.2. Lý thuyết về quy trình hành chính một cửa điện tử và cam kết chất lượng dịch vụ SLA")
    add_p(doc, "Theo mô hình phát triển chính phủ điện tử bốn giai đoạn của Layne và Lee [4], một cổng dịch vụ công trực tuyến hoàn chỉnh phải tiến tới tích hợp dọc và tích hợp ngang giữa các phòng ban nghiệp vụ. Trong bối cảnh nhà trường, phân hệ Hành chính một cửa số đóng vai trò là điểm giao tiếp duy nhất giữa sinh viên và các đơn vị chức năng (khoa, cố vấn học tập, phòng đào tạo, công tác sinh viên).")
    add_p(doc, "Để loại bỏ tình trạng hồ sơ bị ngâm trễ hoặc thất lạc, mỗi loại thủ tục cần được gắn cam kết thời hạn xử lý SLA (Service Level Agreement) tính theo giờ làm việc, kết hợp máy trạng thái chuyển bước nghiêm ngặt và nhật ký kiểm toán (Audit Log) bất biến ghi nhận đầy đủ ai xử lý, vào thời điểm nào và lý do thay đổi trạng thái.")

    add_h2(doc, "1.3. Cơ sở lý thuyết về phân tích học tập, trực quan hóa năng lực và xác thực văn bản số")
    add_p(doc, "Phân tích học tập (Learning Analytics) hướng tới thu thập và diễn giải dữ liệu người học nhằm phát hiện sớm sinh viên gặp khó khăn và đề xuất can thiệp kịp thời. Công trình kinh điển Course Signals tại Đại học Purdue của Arnold và Pistilli [5] đã chứng minh hiệu quả cải thiện tỷ lệ hoàn thành môn học khi hiển thị cảnh báo rủi ro trực quan kèm thông báo chủ động cho giảng viên cố vấn. Tiếp nối hướng nghiên cứu này, Bodily và Verbert [6] cùng Verbert và cộng sự [9] khẳng định các bảng điều khiển học tập hướng sinh viên giúp nâng cao năng lực tự điều chỉnh lộ trình học tập.")
    add_p(doc, "Song song với bài toán học vụ, việc thay thế giấy xác nhận bản giấy có dấu đỏ bằng văn bản điện tử PDF nhúng mã QR xác thực trực tuyến đang là xu hướng trọng yếu nhằm chống giả mạo hồ sơ [7]. Về bảo mật truy cập, mô hình kiểm soát truy cập theo vai trò RBAC [8] kết hợp bảo mật cấp dòng RLS trên cơ sở dữ liệu đảm bảo người dùng chỉ tiếp cận đúng phạm vi dữ liệu thuộc vai trò và tổ chức của mình.")

    add_h2(doc, "1.4. Kiến trúc công nghệ lựa chọn cho hệ thống AcadeOS")
    add_p(doc, "Hệ thống AcadeOS được xây dựng theo định hướng tối ưu chi phí triển khai thực tế trên gói miễn phí (Free Tier) nhưng vẫn bảo đảm tính nghiêm ngặt về kiểu dữ liệu, bảo mật và khả năng mở rộng. Bảng 1.1 trình bày ngăn xếp công nghệ được lựa chọn.")
    add_table(doc, "Bảng 1.1. Ngăn xếp công nghệ lựa chọn cho hệ thống AcadeOS",
              ["Tầng hệ thống", "Công nghệ lựa chọn", "Vai trò kỹ thuật và lý do áp dụng"],
              [
                  ["Khung ứng dụng", "Next.js 15 App Router & TypeScript", "Hợp nhất giao diện và API qua Server Components, Server Actions, Middleware với an toàn kiểu dữ liệu nghiêm ngặt [13]."],
                  ["CSDL & BaaS", "Supabase Free Tier (PostgreSQL)", "Cung cấp PostgreSQL, xác thực Supabase Auth, lưu trữ riêng tư Storage, đồng bộ Realtime và chính sách RLS [14]."],
                  ["ORM dữ liệu", "Prisma ORM", "Quản lý lược đồ tập trung, sinh tài liệu ERD, migration qua cổng 5432 và truy vấn runtime qua Pooler cổng 6543 [15]."],
                  ["Giao diện & Biểu đồ", "Tailwind CSS, shadcn/ui & Recharts", "Thiết kế tối giản chuẩn quản trị công, hỗ trợ chủ đề White-Label động bằng biến CSS và vẽ Radar/Bar/Pie Chart."],
                  ["Xuất PDF & QR", "@react-pdf/renderer & qrcode", "Sinh PDF tiếng Việt trực tiếp trên Vercel Serverless với font Unicode Tinos, tránh nặng tài nguyên như Puppeteer."],
                  ["Email & Tự động hóa", "Resend & GitHub Actions", "Gửi email thông báo một cửa/cảnh báo sớm tự động; cron job keep-alive ping /api/health giữ Supabase không ngủ đông."],
              ])

    add_h2(doc, "1.5. Kết luận chương 1")
    add_p(doc, "Chương 1 đã hệ thống hóa cơ sở lý thuyết về đại học thông minh, hành chính một cửa điện tử theo SLA, phân tích học tập, xác thực văn bản số bằng mã QR và bảo mật đa tầng RBAC/RLS. Việc lựa chọn ngăn xếp công nghệ hiện đại gồm Next.js App Router, Supabase PostgreSQL, Prisma ORM và @react-pdf/renderer tạo nền tảng vững chắc cho giai đoạn khảo sát và phân tích hệ thống ở Chương 2.")

    # CHƯƠNG 2
    add_h1(doc, "CHƯƠNG 2: KHẢO SÁT VÀ PHÂN TÍCH HỆ THỐNG ACADEOS", page_break=True)

    add_h2(doc, "2.1. Khảo sát nghiệp vụ và đặc tả yêu cầu hệ thống")
    add_p(doc, "Áp dụng quy trình kỹ nghệ phần mềm của Sommerville [10], các yêu cầu của AcadeOS được thu thập từ quy trình thực tế tại cơ sở giáo dục đại học và chuẩn hóa thành nhóm yêu cầu chức năng và phi chức năng. Bảng 2.1 tóm tắt các nhóm yêu cầu chức năng cốt lõi.")
    add_table(doc, "Bảng 2.1. Tổng hợp yêu cầu chức năng cốt lõi của hệ thống AcadeOS",
              ["Mã nhóm", "Phân hệ nghiệp vụ", "Mô tả yêu cầu chính"],
              [
                  ["FR-01", "Đa tổ chức & White-Label", "Quản lý nhiều trường trên cùng hệ thống; tùy biến màu sắc, logo, thể thức PDF, SLA và ngưỡng cảnh báo theo JSONB."],
                  ["FR-02", "Xác thực & Danh mục đào tạo", "Đăng nhập Supabase Auth, điều hướng đúng cổng theo vai trò; CRUD Khoa, Lớp, Học kỳ, Học phần 5 trục và nhập sinh viên CSV."],
                  ["FR-03", "Hành chính một cửa số", "Nộp đơn trực tuyến, đính kèm minh chứng <= 5MB, VietQR mô phỏng, duyệt đa cấp theo máy trạng thái, Audit Log và Realtime."],
                  ["FR-04", "Xuất PDF & Xác thực QR", "Cấp phát văn bản PDF tiếng Việt nhúng mã QR xác thực; tra cứu công khai tại /verify/[code] không yêu cầu đăng nhập."],
                  ["FR-05", "Học vụ & NCKH", "Cập nhật bảng điểm và tỷ lệ vắng học (nhập lẻ hoặc CSV); sinh viên nộp minh chứng NCKH/chứng chỉ để CVHT/Chuyên viên duyệt."],
                  ["FR-06", "Năng lực số & Nghề nghiệp", "Tổng hợp Radar 5 trục [0-100], lưu snapshot xu hướng, chia sẻ Portfolio công khai và gợi ý việc làm theo độ phù hợp Match %."],
                  ["FR-07", "Cảnh báo sớm 3 mức độ", "Quét rủi ro tự động theo học kỳ (LOW, MEDIUM, CRITICAL), chống gửi trùng lặp, gửi email Resend và lưu ghi chú tư vấn."],
                  ["FR-08", "Dashboard điều hành Lãnh đạo", "Trực quan hóa tỷ lệ SLA theo thủ tục/trạng thái, năng lực số TB theo khoa và phân bổ 3 mức cảnh báo cô lập theo từng trường."],
              ])
    add_p(doc, "Các yêu cầu phi chức năng bắt buộc gồm:")
    add_dash(doc, "Bảo mật hai lớp:", "Mọi tuyến đường nội bộ phải kiểm tra vai trò qua requireRole()/requireActionRole() kết hợp chính sách RLS trên toàn bộ 15 bảng PostgreSQL.")
    add_dash(doc, "An toàn toán học và dữ liệu:", "Không bao giờ phát sinh NaN hoặc Infinity khi sinh viên chưa có tín chỉ tích lũy; giới hạn tệp tải lên tối đa 5MB và chỉ chấp nhận PDF, PNG, JPG, WEBP.")
    add_dash(doc, "Khả năng vận hành miễn phí:", "Toàn bộ ứng dụng chạy ổn định trên Vercel Linux CI và Supabase Free Tier mà không sử dụng thư viện vượt hạn mức Serverless.")

    add_h2(doc, "2.2. Mô hình hóa hệ thống bằng ngôn ngữ UML")
    add_p(doc, "Theo phương pháp luận mô hình hóa UML [11], [12], hệ thống AcadeOS được biểu diễn trực quan qua các sơ đồ Use Case, Tuần tự và Trạng thái nhằm thống nhất hành vi nghiệp vụ giữa các tác nhân trước khi thiết kế chi tiết.")
    add_figure(doc, os.path.join(DIAG_DIR, "02-usecase.png"),
               "Hình 2.1. Biểu đồ Use Case tổng quát của hệ thống AcadeOS với 6 tác nhân")
    add_p(doc, "Hình 2.2 mô tả luồng tương tác tuần tự khi sinh viên nộp hồ sơ một cửa, đính kèm minh chứng vào bucket riêng tư evidences, chuyên viên thẩm định và hệ thống thực hiện giao dịch nguyên tử (prisma.$transaction) để chuyển trạng thái, ghi Audit Log, sinh mã văn bản và phát hành PDF nhúng QR.")
    add_figure(doc, os.path.join(DIAG_DIR, "03-seq-onestop.png"),
               "Hình 2.2. Biểu đồ tuần tự quy trình nộp, duyệt hồ sơ một cửa và cấp PDF gắn QR")
    add_p(doc, "Hình 2.3 trình bày tương tác giữa phân hệ Học vụ, thành tích NCKH, bộ máy tính điểm 5 trục Biểu đồ năng lực số, quy trình quét cảnh báo sớm idempotent và chia sẻ Portfolio công khai qua RPC an toàn.")
    add_figure(doc, os.path.join(DIAG_DIR, "04-seq-competency-alerts.png"),
               "Hình 2.3. Biểu đồ tuần tự tính Biểu đồ năng lực số, Cảnh báo sớm và Portfolio")
    add_p(doc, "Để ngăn chặn việc nhảy cóc bước duyệt hoặc sửa đổi văn bản đã ban hành, Hình 2.4 khóa chặt vòng đời hồ sơ một cửa qua 7 trạng thái rõ ràng. Hai trạng thái kết thúc ISSUED và REJECTED là bất biến hoàn toàn.")
    add_figure(doc, os.path.join(DIAG_DIR, "05-state-onestop.png"),
               "Hình 2.4. Biểu đồ trạng thái vòng đời hồ sơ hành chính một cửa")

    add_h2(doc, "2.3. Ma trận phân quyền truy cập RBAC với 6 tác nhân")
    add_p(doc, "Kế thừa mô hình RBAC [8] và mở rộng cho bài toán đa tổ chức SaaS, AcadeOS định nghĩa 6 tác nhân gồm SUPER_ADMIN, ORG_ADMIN, STAFF, ADVISOR, STUDENT và PUBLIC. Bảng 2.2 mô tả phạm vi quyền hạn chi tiết.")
    add_table(doc, "Bảng 2.2. Ma trận phân quyền truy cập RBAC theo 6 tác nhân",
              ["Nhóm tài nguyên", "SUPER_ADMIN", "ORG_ADMIN", "STAFF", "ADVISOR", "STUDENT / PUBLIC"],
              [
                  ["Tổ chức (organizations)", "Quản trị toàn nền tảng", "Sửa cấu hình trường mình", "Xem thông tin trường", "Xem thông tin trường", "Xem công khai trang /org"],
                  ["Danh mục Khoa/Lớp/Học kỳ", "Giám sát", "Toàn quyền trong trường", "Xem phục vụ nghiệp vụ", "Xem lớp phụ trách", "STUDENT xem lớp mình"],
                  ["Hồ sơ một cửa & PDF/QR", "Giám sát chung", "Cấu hình thủ tục, xem SLA", "Thẩm định, duyệt, cấp PDF", "Sơ duyệt nếu yêu cầu", "STUDENT nộp; PUBLIC xác thực"],
                  ["Bảng điểm & NCKH", "Không can thiệp", "Xem tổng hợp", "Nhập điểm CSV, duyệt NCKH", "Xem & duyệt NCKH lớp", "STUDENT xem riêng, nộp NCKH"],
                  ["Cảnh báo sớm học vụ", "Không can thiệp", "Thống kê 3 mức độ", "Quét & cập nhật trạng thái", "Quét, tiếp nhận, tư vấn", "STUDENT xem cảnh báo riêng"],
                  ["Portfolio & Nghề nghiệp", "Không can thiệp", "Xem thống kê", "Đăng tin tuyển dụng", "Xem Radar sinh viên", "PUBLIC xem token được mở"],
              ])

    add_h2(doc, "2.4. Kết luận chương 2")
    add_p(doc, "Chương 2 đã hoàn tất đặc tả yêu cầu chức năng/phi chức năng, hệ thống biểu đồ UML mô tả luồng hành vi trọng tâm và ma trận phân quyền RBAC 6 tác nhân. Toàn bộ các quy tắc bất biến này được cụ thể hóa thành kiến trúc phần mềm, lược đồ 15 bảng và thuật toán ở Chương 3.")

    # CHƯƠNG 3
    add_h1(doc, "CHƯƠNG 3: THIẾT KẾ HỆ THỐNG ACADEOS", page_break=True)

    add_h2(doc, "3.1. Thiết kế kiến trúc tổng thể 5 phân hệ và cấu trúc định tuyến")
    add_p(doc, "AcadeOS được thiết kế theo kiến trúc Modular Monolith trên Next.js 15 App Router [13], tách biệt rõ tầng trình diễn, tầng Server Actions/Route Handlers, tầng nghiệp vụ thuần trong src/lib/ và tầng dữ liệu Prisma/Supabase PostgreSQL [14]. Chiến lược cô lập đa tổ chức áp dụng mô hình Shared Database, Shared Schema kết hợp cột organization_id bắt buộc và PostgreSQL RLS trên 15/15 bảng (Hình 3.1).")
    add_figure(doc, os.path.join(DIAG_DIR, "01-architecture.png"),
               "Hình 3.1. Kiến trúc tổng thể hệ sinh thái 5 phân hệ Multi-Tenant AcadeOS")
    add_p(doc, "Cấu trúc định tuyến tách biệt 4 nhóm chính: tuyến công khai không cần đăng nhập (/, /login, /org/[slug], /verify/[code], /portfolio/[token]), 5 cổng bảng điều khiển nội bộ phân nhánh theo vai trò (/student, /advisor, /staff, /admin, /super-admin), trang báo lỗi phân quyền /unauthorized (403) và các Route Handler API (/api/health, /api/uploads/evidence, /api/documents/[id]/pdf).")

    add_h2(doc, "3.2. Thiết kế cơ sở dữ liệu 15 bảng và tổ chức lưu trữ tệp")
    add_p(doc, "Lược đồ Prisma schema.prisma định nghĩa 15 bảng được chia thành 4 cụm logic chặt chẽ (Hình 3.2). Toàn bộ 14 bảng nghiệp vụ đều gắn khóa ngoại organization_id trỏ về organizations(id) kèm chỉ mục tổng hợp giúp tối ưu truy vấn lọc theo từng trường.")
    add_figure(doc, os.path.join(DIAG_DIR, "06-erd-15-tables.png"),
               "Hình 3.2. Sơ đồ thực thể - liên kết ERD gồm 15 bảng dữ liệu Multi-Tenant")

    add_table(doc, "Bảng 3.1. Đặc tả 15 bảng dữ liệu trong kiến trúc Multi-Tenant AcadeOS",
              ["STT", "Tên bảng", "Cụm chức năng", "Khóa / Vai trò dữ liệu chính"],
              [
                  ["1", "organizations", "Multi-Tenant", "Bảng gốc chứa slug, custom_domain, branding JSONB và settings JSONB."],
                  ["2", "departments", "Multi-Tenant", "Danh mục Khoa/Viện/Bộ môn trực thuộc từng tổ chức."],
                  ["3", "academic_classes", "Multi-Tenant", "Lớp hành chính liên kết Khoa và Cố vấn học tập."],
                  ["4", "profiles", "Định danh", "Đồng bộ auth.users.id, chứa vai trò RBAC, user_code và portfolio_token."],
                  ["5", "procedure_templates", "Một cửa số", "Biểu mẫu thủ tục động, thời hạn SLA (giờ), lệ phí và cờ sơ duyệt CVHT."],
                  ["6", "service_requests", "Một cửa số", "Hồ sơ do sinh viên nộp, payload JSONB, sla_due_at; bật Realtime."],
                  ["7", "request_audit_logs", "Một cửa số", "Nhật ký kiểm toán nguyên tử ghi từng bước chuyển trạng thái hồ sơ."],
                  ["8", "issued_documents", "Một cửa số", "Văn bản PDF đã cấp phát, document_code duy nhất, qr_hash và trạng thái thu hồi."],
                  ["9", "academic_terms", "Học vụ", "Danh mục học kỳ theo tổ chức và cờ is_current xác định kỳ hiện tại."],
                  ["10", "courses", "Học vụ", "Học phần gắn số tín chỉ và ánh xạ 1 trong 5 trục Biểu đồ năng lực số."],
                  ["11", "enrollments", "Học vụ", "Bảng điểm score_10, tỷ lệ vắng absence_pct và cờ đạt học phần is_passed."],
                  ["12", "research_achievements", "NCKH", "Đề tài NCKH, giải thưởng, chứng chỉ, thực tập kèm điểm thưởng và is_verified."],
                  ["13", "competency_snapshots", "Năng lực số", "Ảnh chụp 5 điểm trục và điểm tổng hợp [0-100] phục vụ vẽ Radar & xu hướng."],
                  ["14", "career_opportunities", "Nghề nghiệp", "Tin thực tập/việc làm/học bổng gắn target_pillar và ngưỡng điểm min_score."],
                  ["15", "early_warning_alerts", "Cảnh báo sớm", "Bản ghi cảnh báo 3 mức LOW/MEDIUM/CRITICAL, trạng thái, email_sent, resolved_at."],
              ])

    add_p(doc, "Để kiểm soát hạn mức 1GB của Supabase Storage Free Tier, hệ thống tách biệt hai kho lưu trữ riêng tư (private bucket) là evidences (lưu tệp minh chứng sinh viên tải lên, giới hạn <= 5MB mỗi tệp và chỉ chấp nhận PDF/PNG/JPG/WEBP) và issued-pdfs (lưu văn bản điện tử đã phát hành). Mọi truy vấn xác thực công khai từ người dùng ẩn danh đều bị khóa quyền đọc trực tiếp bảng và chỉ được phép gọi qua hai hàm RPC SECURITY DEFINER là verify_issued_document(p_code) và get_public_portfolio(p_token).")

    add_h2(doc, "3.3. Thiết kế giao diện White-Label theo 5 nhóm vai trò")
    add_p(doc, "Hệ thống sử dụng TenantThemeProvider đọc cấu hình branding JSONB của tổ chức để tính toán và tiêm biến CSS (--brand-primary, --brand-primary-soft, --brand-primary-border) đã qua bộ lọc chống tiêm CSS/XSS (sanitizeHexColor). Năm cổng vai trò được thiết kế nhất quán trên thanh điều hướng AppSidebar và header AppHeader:")
    add_dash(doc, "Cổng Sinh viên (/student):", "Theo dõi tiến độ học tập, nộp hồ sơ một cửa, xem bảng điểm, nộp minh chứng NCKH, quan sát Radar 5 trục, chia sẻ Portfolio, xem Match % nghề nghiệp và nhận nhắc nhở cảnh báo sớm.")
    add_dash(doc, "Cổng Cố vấn học tập (/advisor):", "Sơ duyệt thủ tục yêu cầu ý kiến CVHT, xác minh NCKH, xem Biểu đồ năng lực số sinh viên lớp cố vấn và điều phối quét/xử lý cảnh báo sớm 3 mức độ.")
    add_dash(doc, "Cổng Chuyên viên (/staff):", "Vận hành hàng đợi SLA một cửa, cấu hình thủ tục, cấp phát PDF/QR, nhập bảng điểm lẻ/CSV, xác minh NCKH và đăng tải tin nghề nghiệp.")
    add_dash(doc, "Cổng Quản trị tổ chức (/admin):", "Cấu hình thương hiệu & quy chế JSONB, quản trị Khoa/Lớp/Học kỳ/Học phần/Người dùng CSV và theo dõi Dashboard điều hành 6 biểu đồ Recharts.")
    add_dash(doc, "Cổng Quản trị hệ thống (/super-admin):", "Khởi tạo tổ chức mới trên nền tảng Multi-Tenant và cấp tài khoản ORG_ADMIN đầu tiên.")

    add_h2(doc, "3.4. Thiết kế thuật toán Biểu đồ năng lực số, Match % và Cảnh báo sớm")
    add_h3(doc, "3.4.1. Thuật toán tính 5 trục Biểu đồ năng lực số")
    add_p(doc, "Năm trục năng lực gồm Nền tảng (FOUNDATION), Chuyên ngành (MAJOR), Hành chính công (PUBLIC_ADMIN), Kỹ năng số (DIGITAL_SKILL) và Nghiên cứu - Hội nhập (RESEARCH_INTEGRATION) đều được chuẩn hóa an toàn trên thang điểm [0, 100]. Điểm của 4 trục học phần thứ k được tính theo trung bình có trọng số tín chỉ (trả về 0 nếu tổng tín chỉ bằng 0 để tránh NaN):")
    add_formula(doc, "S_k = clamp(0, 100, [ sum(score10_i * credits_i) / sum(credits_i) ] * 10)")
    add_p(doc, "Riêng trục Nghiên cứu - Hội nhập kết hợp điểm nhóm học phần RESEARCH_INTEGRATION và tổng điểm thưởng từ các thành tích NCKH, giải thưởng, chứng chỉ, thực tập đã được xác minh (isVerified = true):")
    add_formula(doc, "S_research = clamp(0, 100, 0.4 * S_course_research + sum(bonus_verified))")
    add_p(doc, "Điểm tổng hợp được tính theo bộ trọng số động w_k cấu hình riêng trong settings.competencyWeights của từng tổ chức:")
    add_formula(doc, "S_overall = clamp(0, 100, sum(S_k * w_k) / sum(w_k))")

    add_h3(doc, "3.4.2. Thuật toán gợi ý cơ hội nghề nghiệp (Match %)")
    add_p(doc, "Mỗi cơ hội nghề nghiệp gắn một trục mục tiêu targetPillar và ngưỡng điểm tối thiểu minScore. Điểm phù hợp Match % trong đoạn [0, 100] được tính bằng cách kết hợp 75% tỷ lệ đạt ngưỡng trục mục tiêu (giới hạn trên 1.15) và 25% năng lực tổng hợp của sinh viên:")
    add_formula(doc, "Match% = clamp(0, 100, round( min(1.15, S_target / minScore) * 75 + (S_overall / 100) * 25 ))")

    add_h3(doc, "3.4.3. Bộ quy tắc Cảnh báo sớm học vụ 3 mức độ và cơ chế Idempotent")
    add_p(doc, "Để tránh cảnh báo sai đối với sinh viên năm nhất chưa có điểm học phần (cumulativeGradedCount = 0), hàm evaluateStudentTermRisk() chỉ kích hoạt quy tắc chuyên cần và nợ tín chỉ mà không đánh giá nhầm GPA tích lũy mặc định bằng 0. Đồng thời phép trừ giảm GPA kỳ được làm tròn 2 chữ số thập phân để triệt tiêu sai số dấu phẩy động IEEE 754 (như 3.0 - 2.7 = 0.29999998). Bảng 3.2 mô tả bộ quy tắc mặc định.")
    add_table(doc, "Bảng 3.2. Bộ quy tắc kích hoạt và xử lý cảnh báo sớm học vụ 3 mức độ",
              ["Mức độ rủi ro", "Ngưỡng kích hoạt mặc định (JSONB)", "Hành động tự động"],
              [
                  ["Mức thấp (LOW)", "GPA kỳ giảm >= 0.30 so với kỳ trước, hoặc tỷ lệ vắng học từ 10% đến dưới 15%.", "Tạo cảnh báo OPEN hiển thị trên cổng Sinh viên và Cố vấn; không gửi email tránh thư rác."],
                  ["Mức trung bình (MEDIUM)", "GPA kỳ giảm >= 0.60, nợ từ 6 đến dưới 12 tín chỉ, hoặc vắng học từ 15% đến dưới 20%.", "Tạo cảnh báo OPEN, đánh dấu cần tư vấn và gửi email Resend kèm CC cố vấn học tập."],
                  ["Mức nghiêm trọng (CRITICAL)", "GPA tích lũy < 2.00/4.0, nợ >= 12 tín chỉ, hoặc tỷ lệ vắng học vượt 20%.", "Tạo cảnh báo khẩn cấp, ưu tiên hiển thị trên đầu danh sách CVHT, gửi email và thống kê Dashboard."],
              ])
    add_p(doc, "Cơ chế chống trùng lặp (idempotent) sử dụng khóa tổng hợp studentId:termId:severity. Trước khi ghi mới vào bảng early_warning_alerts, tác vụ quét loại bỏ mọi khóa đã tồn tại và chỉ gửi email khi emailSent = false. Luồng xử lý cảnh báo tuân thủ máy trạng thái OPEN -> ACKNOWLEDGED -> RESOLVED (bắt buộc nhập ghi chú biên bản tư vấn tối thiểu 5 ký tự khi chốt RESOLVED).")

    add_h2(doc, "3.5. Kết luận chương 3")
    add_p(doc, "Chương 3 đã trình bày đầy đủ thiết kế kiến trúc 5 phân hệ Multi-Tenant, sơ đồ ERD 15 bảng kèm thiết kế lưu trữ tệp và chính sách bảo mật RLS, giao diện White-Label 5 cổng vai trò cùng các thuật toán cốt lõi cho Biểu đồ năng lực số, gợi ý việc làm Match % và Cảnh báo sớm idempotent. Chương 4 sẽ báo cáo kết quả cài đặt và kiểm thử thực nghiệm trên môi trường trực tuyến.")

def build_ch4_to_appendix(doc):
    # CHƯƠNG 4
    add_h1(doc, "CHƯƠNG 4: CÀI ĐẶT VÀ KIỂM THỬ HỆ THỐNG", page_break=True)

    add_h2(doc, "4.1. Môi trường phát triển và quy trình triển khai CI/CD")
    add_p(doc, "Mã nguồn hệ thống AcadeOS được quản lý phiên bản trên GitHub (repository LambroS205/acadeos, nhánh chính main) và tự động xây dựng, triển khai trên nền tảng Vercel Linux CI (vùng máy chủ sin1 - Singapore) tại địa chỉ production https://acadeos.vercel.app. Quá trình phát triển trải qua 7 cột mốc commit tương ứng các giai đoạn từ nền tảng CSDL/RLS (c9f0c7e), xác thực & giao diện White-Label (f99ede0), quản trị Multi-Tenant & danh mục (adf66c4), hành chính một cửa & PDF/QR (3017bf7), học vụ & năng lực số (db44099), cảnh báo sớm & Dashboard điều hành (c879483) đến kiểm thử bảo mật & hoàn thiện báo cáo (5a0e1a7).")
    add_p(doc, "Cơ sở dữ liệu Supabase PostgreSQL (mã tham chiếu ltcimnfnocxyvhpmnjxm) được bật RLS đủ 15/15 bảng, cấu hình 2 bucket riêng tư evidences và issued-pdfs, bật Realtime trên bảng service_requests và cài đặt 2 hàm RPC công khai verify_issued_document, get_public_portfolio. Workflow .github/workflows/keep-alive.yml tự động gọi /api/health định kỳ nhằm ngăn dự án Supabase gói miễn phí chuyển sang trạng thái tạm dừng sau 7 ngày không có lưu lượng.")

    add_h2(doc, "4.2. Kết quả cài đặt các phân hệ và giao diện thực tế")
    add_p(doc, "Toàn bộ 5 cổng vai trò và 2 tuyến công khai đã được triển khai trực tuyến trên https://acadeos.vercel.app. Dưới đây là loạt ảnh chụp màn hình thực tế thu thập ở độ phân giải desktop 1440 x 900:")

    add_figure(doc, os.path.join(SHOT_DIR, "01-login-apag.png"),
               "Hình 4.1. Giao diện đăng nhập nhận diện riêng của tổ chức APAG (/org/apag)", max_w_cm=15.0, max_h_cm=10.0)
    add_figure(doc, os.path.join(SHOT_DIR, "02-verify-qr.png"),
               "Hình 4.2. Trang công khai xác thực văn bản PDF bằng mã QR (/verify/[code])", max_w_cm=15.0, max_h_cm=10.0)
    add_figure(doc, os.path.join(SHOT_DIR, "03-student-requests.png"),
               "Hình 4.3. Giao diện Hành chính một cửa phía Sinh viên (/student/requests)", max_w_cm=15.0, max_h_cm=10.5)
    add_figure(doc, os.path.join(SHOT_DIR, "04-student-competency.png"),
               "Hình 4.4. Biểu đồ năng lực số 5 trục và xu hướng phát triển (/student/competency)", max_w_cm=15.0, max_h_cm=10.5)
    add_figure(doc, os.path.join(SHOT_DIR, "05-student-opportunities.png"),
               "Hình 4.5. Gợi ý cơ hội nghề nghiệp theo độ phù hợp Match % (/student/opportunities)", max_w_cm=15.0, max_h_cm=10.5)
    add_figure(doc, os.path.join(SHOT_DIR, "06-advisor-alerts.png"),
               "Hình 4.6. Màn hình quét và xử lý cảnh báo sớm học vụ 3 mức độ (/advisor/alerts)", max_w_cm=15.0, max_h_cm=11.5)
    add_figure(doc, os.path.join(SHOT_DIR, "07-admin-apag-dashboard.png"),
               "Hình 4.7. Dashboard điều hành Lãnh đạo của tổ chức APAG (/admin, #1d4ed8)", max_w_cm=14.6, max_h_cm=16.5)
    add_figure(doc, os.path.join(SHOT_DIR, "08-admin-demo-uni-dashboard.png"),
               "Hình 4.8. Dashboard điều hành của tổ chức Demo-Uni minh chứng Multi-Tenant (/admin, #047857)", max_w_cm=14.6, max_h_cm=16.5)

    add_h2(doc, "4.3. Kịch bản kiểm thử và đánh giá kết quả kiểm thử")
    add_p(doc, "Hệ thống được kiểm chứng nghiêm ngặt theo chiến lược 4 tầng kiểm thử gồm: kiểm tra kiểu dữ liệu tĩnh TypeScript, kiểm thử đơn vị tự động (Unit Test), kiểm thử tương tác E2E trực tiếp trên trình duyệt Google Chrome tại môi trường production và kiểm thử bảo mật phủ định RBAC/Multi-Tenant. Bảng 4.1 tổng hợp kết quả đạt được.")
    add_table(doc, "Bảng 4.1. Tổng hợp kết quả kiểm thử tự động và kiểm thử trực tiếp",
              ["Hạng mục kiểm thử", "Số ca", "Đạt (PASS)", "Lỗi (FAIL)", "Ghi chú kết quả"],
              [
                  ["Static TypeScript (tsc --noEmit)", "1", "1", "0", "Mã nguồn sạch 0 lỗi kiểu dữ liệu."],
                  ["Unit Test nghiệp vụ & bảo mật", "33", "33", "0", "Chạy qua 6 bộ test (phase1 -> phase6)."],
                  ["E2E trực tiếp trên Vercel", "13", "13", "0", "0 lỗi HTTP 500, 0 Hydration mismatch, 0 NaN."],
                  ["Bảo mật RBAC & Multi-Tenant", "3", "3", "0", "Chặn 100% truy cập chéo vai trò & chéo trường."],
              ])

    add_table(doc, "Bảng 4.2. Các ca kiểm thử Unit Test nghiệp vụ và bảo mật tiêu biểu",
              ["Mã TC", "Bộ test", "Nội dung kiểm chứng", "Kết quả"],
              [
                  ["UT-01", "phase1-core.test.ts", "Điều hướng trang chủ 5 vai trò, chặn Open Redirect và xử lý an toàn ca 0 tín chỉ.", "PASS"],
                  ["UT-02", "phase2-admin.test.ts", "Chặn ORG_ADMIN gán quyền SUPER_ADMIN, kiểm tra ngày học kỳ và nhập CSV UTF-8 BOM.", "PASS"],
                  ["UT-03", "phase3-onestop.test.ts", "Khóa máy trạng thái một cửa, bắt buộc lý do bổ sung/từ chối, bất biến hồ sơ ISSUED.", "PASS"],
                  ["UT-04", "phase4-academics.test.ts", "Tính GPA an toàn mẫu 0, cộng điểm NCKH đã xác minh, tính Match % [0-100], lọc CSV lỗi.", "PASS"],
                  ["UT-05", "phase5-alerts.test.ts", "Phân loại đúng biên LOW/MEDIUM/CRITICAL, idempotency, ghi chú tư vấn & thống kê rỗng.", "PASS"],
                  ["UT-06", "phase6-security.test.ts", "Ma trận RBAC 50 cặp (role, path), chặn tệp nguy hiểm (.exe, svg, html) & chống tiêm CSS/XSS.", "PASS"],
              ])

    add_table(doc, "Bảng 4.3. Kết quả kiểm thử E2E trực tiếp trên môi trường Production Vercel",
              ["Mã TC", "Kịch bản kiểm thử", "Kết quả thực tế quan sát được", "Trạng thái"],
              [
                  ["E2E-01", "Xác thực mã QR hợp lệ (/verify/APAG-DOC-202612-VERIFY01)", "Hiển thị VĂN BẢN HỢP LỆ, APAG, 2305HTTT001; không lộ email/mật khẩu.", "PASS"],
                  ["E2E-02", "Xác thực mã giả mạo (/verify/FAKE-CODE-9999)", "Báo KHÔNG TỒN TẠI / KHÔNG HỢP LỆ tiếng Việt, HTTP 200, không sập trang.", "PASS"],
                  ["E2E-03", "Portfolio công khai (/portfolio/apag-2305httt001-demo)", "Hiển thị 76.8 / 100 và Radar 5 trục không cần đăng nhập (tối giản dữ liệu).", "PASS"],
                  ["E2E-04", "Quét cảnh báo sớm lần 1 (advisor@apag.edu.vn)", "Tạo mới 1 cảnh báo MEDIUM cho 2305HTTT001 (vắng 16% môn PA201).", "PASS"],
                  ["E2E-05", "Quét lại lần 2 kiểm chứng Idempotency", "Tạo mới 0 cảnh báo, bỏ qua 1 cảnh báo trùng lặp; tổng giữ nguyên 1.", "PASS"],
                  ["E2E-06", "Chốt cảnh báo không nhập ghi chú", "Chặn thành công, báo yêu cầu ghi chú tối thiểu 5 ký tự tiếng Việt.", "PASS"],
                  ["E2E-07", "Tiếp nhận xử lý & tải lại trang", "Lưu và giữ nguyên trạng thái Đã tiếp nhận kèm thời gian và tên cố vấn.", "PASS"],
                  ["E2E-08", "Bảng điểm & Năng lực số sinh viên", "5 môn, GPA 3.61/4.0 (8.15/10), Radar + Line xu hướng (71.8 -> 76.8).", "PASS"],
                  ["E2E-09", "Cơ hội nghề nghiệp Match %", "Hiển thị 4 cơ hội kèm tỷ lệ 100%, 100%, 94% và 80% (Cần 70đ/57đ).", "PASS"],
                  ["E2E-10", "Dashboard điều hành APAG vs Demo-Uni", "Cả 6 biểu đồ Recharts SVG sắc nét; APAG SLA 66.7%, Demo-Uni SLA 100%.", "PASS"],
              ])

    add_table(doc, "Bảng 4.4. Kết quả kiểm thử bảo mật phân quyền RBAC và cô lập Multi-Tenant",
              ["Mã TC", "Kịch bản tấn công giả lập", "Kết quả thực tế", "Trạng thái"],
              [
                  ["SEC-01", "STUDENT truy cập trực tiếp /advisor/alerts", "Chặn và chuyển hướng về /unauthorized (403).", "PASS"],
                  ["SEC-02", "STUDENT truy cập /staff/requests và /admin", "Chặn và chuyển hướng về /unauthorized (403).", "PASS"],
                  ["SEC-03", "admin@demo-uni.edu.vn tải cứng /admin tìm dữ liệu APAG", "0 chuỗi KHLNNTH, 2305HTTT001, APAG-REQ- trong DOM và HTML.", "PASS"],
              ])

    add_p(doc, "Từ quá trình kiểm thử trực tiếp, nhóm cũng kịp thời khắc phục 3 điểm hoàn thiện nhỏ gồm: bổ sung favicon src/app/icon.svg loại bỏ lỗi console 404 /favicon.ico, tinh chỉnh hàm getInitials() loại bỏ hậu tố trong ngoặc đơn như (APAG) và điều chỉnh góc trục PolarRadiusAxis angle=30 trên Radar Dashboard để nhãn 100 không chạm chữ Nền tảng.")

    add_h2(doc, "4.4. Kết luận chương 4")
    add_p(doc, "Chương 4 đã chứng minh sản phẩm AcadeOS vận hành ổn định, chính xác và an toàn trên hạ tầng thực tế Vercel và Supabase. Toàn bộ 33 ca Unit Test, 13 kịch bản E2E trực tiếp và 3 ca kiểm thử bảo mật RBAC/Multi-Tenant đều đạt yêu cầu, khẳng định tính đúng đắn của kiến trúc và thuật toán đã thiết kế.")

    # CHƯƠNG 5
    add_h1(doc, "CHƯƠNG 5: ĐÁNH GIÁ VÀ KẾT LUẬN", page_break=True)

    add_h2(doc, "5.1. Đánh giá kết quả đạt được so với mục tiêu đề ra")
    add_p(doc, "Đối chiếu trực tiếp sản phẩm triển khai tại https://acadeos.vercel.app với mục tiêu trong thuyết minh khóa luận số 5390-QĐ/HVHCQTC, Bảng 5.1 tổng hợp mức độ hoàn thành.")
    add_table(doc, "Bảng 5.1. Đối chiếu kết quả đạt được so với mục tiêu thuyết minh ban đầu",
              ["Mục tiêu đề ra", "Kết quả thực tế đã hoàn thành", "Mức đạt"],
              [
                  ["Kiến trúc Multi-Tenant White-Label & RLS", "Hoàn thiện 15/15 bảng RLS, cấu hình JSONB branding/settings, chạy song song APAG (#1d4ed8) và Demo-Uni (#047857).", "100%"],
                  ["Hành chính một cửa, Audit Log, PDF/QR", "Đủ máy trạng thái 7 bước, giao dịch nguyên tử Audit Log, Realtime, VietQR mô phỏng, PDF tiếng Việt Tinos & /verify/[code].", "100%"],
                  ["Học vụ, NCKH, Radar 5 trục & Nghề nghiệp", "Nhập điểm lẻ/CSV, xác minh NCKH cộng điểm tự động, Radar 5 trục + Trend, Match %, Portfolio công khai.", "100%"],
                  ["Cảnh báo sớm 3 mức độ & Dashboard /admin", "Quét idempotent LOW/MEDIUM/CRITICAL, luồng OPEN -> ACKNOWLEDGED -> RESOLVED, 6 biểu đồ Recharts điều hành.", "100%"],
                  ["Kiểm thử toàn diện & Triển khai Cloud", "CI/CD Vercel Linux READY, Keep-Alive Supabase, tsc 0 lỗi, 33/33 Unit Test, 13/13 E2E & 3/3 Bảo mật PASS.", "100%"],
              ])

    add_h2(doc, "5.2. Ưu điểm, hạn chế và khó khăn trong quá trình thực hiện")
    add_p(doc, "Những ưu điểm nổi bật của hệ thống AcadeOS gồm:")
    add_dash(doc, "Chi phí vận hành tối ưu:", "Chạy hoàn toàn trên gói miễn phí của Vercel, Supabase, GitHub Actions và Resend mà vẫn đầy đủ tính năng thời gian thực và xuất PDF chuẩn tiếng Việt.")
    add_dash(doc, "Khả năng tái sử dụng đa trường:", "Cho phép onboarding một cơ sở đào tạo mới trực tiếp qua cấu hình dữ liệu mà không cần viết lại mã nguồn hay triển khai bản sao hạ tầng riêng.")
    add_dash(doc, "Tính toàn vẹn và minh bạch bảo mật:", "Áp dụng phòng thủ hai lớp (ứng dụng và PostgreSQL RLS), Audit Log bất biến, xác thực QR công khai hạn chế rò rỉ thông tin cá nhân.")

    add_p(doc, "Bên cạnh kết quả đạt được, khóa luận thẳng thắn nhìn nhận một số hạn chế còn tồn tại:")
    add_dash(doc, "Giới hạn phạm vi nghiệp vụ:", "Chưa giải quyết bài toán đăng ký tín chỉ đồng thời cường độ cao và chưa kết nối cổng thanh toán ngân hàng thực tế (mới dừng ở mã VietQR mô phỏng).")
    add_dash(doc, "Cấu hình gửi email production:", "Hàm gửi email Resend đã hoàn chỉnh và kiểm thử logic idempotent nhưng cần cấu hình RESEND_API_KEY cùng tên miền gửi đã xác thực để gửi mail thực tế ngoài sandbox.")
    add_dash(doc, "Ràng buộc chữ ký số pháp lý:", "Văn bản PDF mới dừng ở mã băm qr_hash và xác thực QR trực tuyến, chưa tích hợp chứng thư số chuyên dùng PKI của cơ quan nhà nước.")

    add_h2(doc, "5.3. Hướng mở rộng và phát triển hệ thống trong tương lai")
    add_dash(doc, "Trợ lý AI Study & Career Advisor:", "Tích hợp Vercel AI SDK kết hợp mô hình ngôn ngữ lớn Gemini API (ẩn danh toàn bộ thông tin định danh cá nhân) nhằm gợi ý học phần tự chọn và kỹ năng nghề nghiệp dựa trên 5 trục Biểu đồ năng lực số.")
    add_dash(doc, "Hoàn thiện Phân hệ Học phí và Thanh toán:", "Kết nối cổng thanh toán NAPAS/VNPay/MoMo webhook thật, tự động đối soát công nợ học phí và xuất hóa đơn điện tử theo Nghị định hiện hành.")
    add_dash(doc, "Tích hợp chữ ký số và liên thông SSO:", "Bổ sung chữ ký số PDF chuẩn PAdES/PKI, đăng nhập một lần OAuth2/SSO bằng email học vụ Microsoft 365 hoặc Google Workspace và mở rộng ứng dụng di động PWA nhận thông báo đẩy.")

    # TÀI LIỆU THAM KHẢO
    add_h1(doc, "TÀI LIỆU THAM KHẢO", page_break=True)
    refs = [
        "[1] Thủ tướng Chính phủ, Quyết định số 749/QĐ-TTg phê duyệt Chương trình Chuyển đổi số quốc gia đến năm 2025, định hướng đến năm 2030, Hà Nội, Việt Nam, 2020.",
        "[2] Thủ tướng Chính phủ, Quyết định số 131/QĐ-TTg phê duyệt Đề án Tăng cường ứng dụng công nghệ thông tin và chuyển đổi số trong giáo dục và đào tạo giai đoạn 2022–2025, định hướng đến năm 2030, Hà Nội, Việt Nam, 2022.",
        "[3] N. Chagnon-Lessard et al., “Smart campuses: Extensive review of the last decade of research and current challenges,” IEEE Access, vol. 9, pp. 124200–124234, 2021, doi: 10.1109/ACCESS.2021.3109516.",
        "[4] K. Layne and J. Lee, “Developing fully functional E-government: A four stage model,” Government Information Quarterly, vol. 18, no. 2, pp. 122–136, 2001, doi: 10.1016/S0740-624X(01)00066-1.",
        "[5] K. E. Arnold and M. D. Pistilli, “Course Signals at Purdue: Using learning analytics to increase student success,” in Proc. 2nd Int. Conf. Learning Analytics and Knowledge, Vancouver, BC, Canada, 2012, pp. 267–270, doi: 10.1145/2330601.2330666.",
        "[6] R. G. Bodily and K. Verbert, “Review of research on student-facing learning analytics dashboards and educational recommender systems,” IEEE Transactions on Learning Technologies, vol. 10, no. 4, pp. 405–418, Oct.–Dec. 2017, doi: 10.1109/TLT.2017.2740172.",
        "[7] A. N. Hidayat, A. Zainudin, and M. Yuliana, “Implementation of digital signatures and QR codes for the verification of certificates of authenticity for diplomas,” in Proc. 2025 Int. Electronics Symp., 2025, doi: 10.1109/IES67184.2025.11161333.",
        "[8] R. S. Sandhu, E. J. Coyne, H. L. Feinstein, and C. E. Youman, “Role-based access control models,” Computer, vol. 29, no. 2, pp. 38–47, Feb. 1996, doi: 10.1109/2.485845.",
        "[9] K. Verbert et al., “Learning dashboards: An overview and future research opportunities,” Personal and Ubiquitous Computing, vol. 18, no. 6, pp. 1499–1514, Aug. 2014, doi: 10.1007/s00779-013-0751-2.",
        "[10] I. Sommerville, Software Engineering, 10th ed. Boston, MA, USA: Pearson, 2016.",
        "[11] G. Booch, J. Rumbaugh, and I. Jacobson, The Unified Modeling Language User Guide, 2nd ed. Upper Saddle River, NJ, USA: Addison-Wesley, 2005.",
        "[12] Nguyễn Văn Vị, Giáo trình Phân tích thiết kế các hệ thống thông tin, Hà Nội, Việt Nam: Nhà xuất bản Giáo dục Việt Nam, 2010.",
        "[13] Vercel Inc., Next.js Documentation: App Router, Server Actions and Middleware, 2025. [Online]. Available: https://nextjs.org/docs",
        "[14] Supabase Inc., Supabase Documentation: PostgreSQL, Row Level Security, Storage and Realtime, 2025. [Online]. Available: https://supabase.com/docs",
        "[15] Prisma Data Inc., Prisma ORM Documentation: Schema, Migrations and Connection Pooling, 2025. [Online]. Available: https://www.prisma.io/docs",
        "[16] OWASP Foundation, OWASP Multi-Tenant Architecture & Application Security Verification Standard (ASVS), 2024. [Online]. Available: https://owasp.org",
    ]
    for ref in refs:
        add_p(doc, ref, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_after=4, line_spacing=1.25, first_indent=0, size_pt=12.5)

    add_p(doc, "", space_before=0, space_after=0, first_indent=0)

    # SECTION 3: PHỤ LỤC
    add_h1(doc, "PHỤ LỤC", page_break=False)

    add_h2(doc, "Phụ lục A. Liên kết triển khai và tài khoản kiểm thử Demo")
    add_p(doc, "Địa chỉ triển khai trực tuyến: https://acadeos.vercel.app (Mã nguồn GitHub: https://github.com/LambroS205/acadeos). Mật khẩu chung cho toàn bộ tài khoản kiểm thử là AcadeOS@2027.")
    add_table(doc, "Bảng phụ lục A.1. Danh sách tài khoản kiểm thử của 2 tổ chức APAG và Demo-Uni",
              ["Tổ chức", "Vai trò", "Email đăng nhập", "Cổng truy cập"],
              [
                  ["APAG", "SUPER_ADMIN", "superadmin@acadeos.vn", "/super-admin"],
                  ["APAG", "ORG_ADMIN", "admin@apag.edu.vn", "/admin"],
                  ["APAG", "STAFF", "staff@apag.edu.vn", "/staff"],
                  ["APAG", "ADVISOR", "advisor@apag.edu.vn", "/advisor"],
                  ["APAG", "STUDENT", "student@apag.edu.vn", "/student"],
                  ["Demo-Uni", "ORG_ADMIN", "admin@demo-uni.edu.vn", "/admin"],
                  ["Demo-Uni", "STUDENT", "student@demo-uni.edu.vn", "/student"],
              ])

    add_h2(doc, "Phụ lục B. Cấu trúc mã nguồn chính và mẫu chính sách RLS")
    add_p(doc, "Cấu trúc thư mục mã nguồn trọng tâm của AcadeOS:")
    add_code_block(doc, [
        "src/app/                 (Tuyến công khai, 5 cổng vai trò & API Routes)",
        "src/actions/             (Server Actions: auth, admin, requests, academics, alerts)",
        "src/components/          (UI shadcn/ui, Recharts, PDF @react-pdf/renderer, Theme)",
        "src/lib/                 (Logic thuần: tenant, one-stop, competency, alerts, email)",
        "prisma/schema.prisma     (Lược đồ 15 bảng Multi-Tenant + enums PostgreSQL)",
        "supabase/rls-policies.sql(Chính sách RLS 15 bảng & 2 RPC công khai an toàn)",
        "tests/                   (6 bộ test gồm 33 ca Unit Test & bảo mật phủ định)",
        "docs/                    (Đặc tả, kiến trúc, UML/ERD, test-cases, báo cáo KLTN)",
        "assets/                  (6 sơ đồ UML/ERD và 8 ảnh chụp giao diện thực tế)",
    ])
    add_p(doc, "Mẫu hàm trợ giúp SECURITY DEFINER và chính sách RLS cô lập theo organization_id:", space_before=6)
    add_code_block(doc, [
        "create or replace function private.current_org_id()",
        "returns uuid language sql stable security definer set search_path = '' as $$",
        "  select p.organization_id from public.profiles p",
        "  where p.id = (select auth.uid());",
        "$$;",
        "",
        "create policy alert_select on public.early_warning_alerts",
        "  for select to authenticated using (",
        "    (select private.is_super_admin()) or (",
        "      organization_id = (select private.current_org_id())",
        "      and (student_id = (select auth.uid()) or (select private.is_org_reviewer()))",
        "    )",
        "  );",
    ])


def main():
    doc = docx.Document()
    build_front_and_intro(doc)
    build_ch1_to_ch3(doc)
    build_ch4_to_appendix(doc)
    os.makedirs(os.path.dirname(OUT_DOCX), exist_ok=True)
    doc.save(OUT_DOCX)
    print(f"Built raw thesis DOCX: {OUT_DOCX}")


if __name__ == "__main__":
    main()