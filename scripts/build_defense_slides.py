#!/usr/bin/env python3
"""
Tạo bộ 14 Slide bảo vệ Khóa luận tốt nghiệp chuẩn 16:9 cho AcadeOS.
Xuất ra: docs/01-tong-quan/slide-bao-ve-acadeos.pptx
"""
import os
import sys
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIAG_DIR = os.path.join(ROOT, "assets", "diagrams")
SHOT_DIR = os.path.join(ROOT, "assets", "screenshots")
LOGO_APAG = os.path.join(ROOT, ".agents", "skills", "apag-docx-format", "resources", "cover_logo_apag.png")
OUT_PPTX = os.path.join(ROOT, "docs", "01-tong-quan", "slide-bao-ve-acadeos.pptx")

# Palette
NAVY = RGBColor(0x0F, 0x17, 0x2A)
BLUE = RGBColor(0x1D, 0x4E, 0xD8)
BLUE_SOFT = RGBColor(0xEF, 0xF6, 0xFF)
EMERALD = RGBColor(0x04, 0x78, 0x57)
EMERALD_SOFT = RGBColor(0xEC, 0xFD, 0xF5)
AMBER = RGBColor(0xD9, 0x77, 0x06)
RED = RGBColor(0xDC, 0x26, 0x26)
BG = RGBColor(0xF8, 0xFA, 0xFC)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BORDER = RGBColor(0xCB, 0xD5, 0xE1)
TEXT = RGBColor(0x1E, 0x29, 0x3B)
MUTED = RGBColor(0x64, 0x74, 0x8B)

FONT = "Segoe UI"


def set_bg(slide, color=BG):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, left, top, width, height, fill_color=WHITE, line_color=None, line_pt=1.0, rounded=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, left, top, width, height)
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if line_color is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line_color
        shp.line.width = Pt(line_pt)
    if rounded and shp.adjustments:
        shp.adjustments[0] = 0.04
    return shp


def add_text(slide, left, top, width, height, text, size=14, color=TEXT, bold=False, italic=False,
             align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, line_spacing=1.2):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = Inches(0.06)
    tf.margin_right = Inches(0.06)
    tf.margin_top = Inches(0.04)
    tf.margin_bottom = Inches(0.04)
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    r = p.add_run()
    r.text = text
    r.font.name = FONT
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.italic = italic
    r.font.color.rgb = color
    return tb


def add_bullets(slide, left, top, width, height, items, size=13.5, color=TEXT, gap=8):
    tb = slide.shapes.add_textbox(left, top, width, height)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.06)
    tf.margin_right = Inches(0.06)
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        p.line_spacing = 1.2
        if isinstance(item, tuple):
            r_lead = p.add_run()
            r_lead.text = f"▪  {item[0]} "
            r_lead.font.name = FONT
            r_lead.font.size = Pt(size)
            r_lead.font.bold = True
            r_lead.font.color.rgb = NAVY
            r_body = p.add_run()
            r_body.text = item[1]
            r_body.font.name = FONT
            r_body.font.size = Pt(size)
            r_body.font.color.rgb = color
        else:
            r = p.add_run()
            r.text = f"▪  {item}"
            r.font.name = FONT
            r.font.size = Pt(size)
            r.font.color.rgb = color
    return tb


def add_image_fit(slide, path, left, top, max_w, max_h, border=True):
    if not os.path.exists(path):
        add_rect(slide, left, top, max_w, max_h, fill_color=WHITE, line_color=BORDER, rounded=True)
        add_text(slide, left, top, max_w, max_h, f"[Thiếu ảnh: {os.path.basename(path)}]",
                 size=12, color=MUTED, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
        return
    with Image.open(path) as im:
        iw, ih = im.size
    ratio = iw / max(1, ih)
    box_ratio = max_w / max_h
    if ratio > box_ratio:
        w = max_w
        h = max_w / ratio
    else:
        h = max_h
        w = max_h * ratio
    x = left + (max_w - w) / 2
    y = top + (max_h - h) / 2
    if border:
        add_rect(slide, x - Inches(0.03), y - Inches(0.03), w + Inches(0.06), h + Inches(0.06),
                 fill_color=WHITE, line_color=BORDER, line_pt=0.75)
    slide.shapes.add_picture(path, x, y, width=w, height=h)


def add_header(slide, slide_num, kicker, title):
    set_bg(slide, BG)
    add_rect(slide, Inches(0), Inches(0), Inches(13.333), Inches(0.09), fill_color=BLUE)
    add_text(slide, Inches(0.65), Inches(0.32), Inches(10.5), Inches(0.32),
             kicker.upper(), size=11, color=BLUE, bold=True)
    add_text(slide, Inches(0.65), Inches(0.58), Inches(11.8), Inches(0.55),
             title, size=24, color=NAVY, bold=True)
    add_rect(slide, Inches(0.65), Inches(1.18), Inches(12.03), Inches(0.02), fill_color=BORDER)
    # Footer
    add_text(slide, Inches(0.65), Inches(7.08), Inches(9.5), Inches(0.3),
             "AcadeOS · Khóa luận tốt nghiệp HTTT — Học viện Hành chính và Quản trị công (QĐ 5390-QĐ/HVHCQTC)",
             size=9.5, color=MUTED)
    add_text(slide, Inches(11.5), Inches(7.08), Inches(1.18), Inches(0.3),
             f"{slide_num} / 14", size=9.5, color=NAVY, bold=True, align=PP_ALIGN.RIGHT)


def build():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # Slide 1: Cover
    s = prs.slides.add_slide(blank)
    set_bg(s, NAVY)
    add_rect(s, Inches(0), Inches(0), Inches(0.32), Inches(7.5), fill_color=BLUE)
    add_rect(s, Inches(8.9), Inches(0), Inches(4.433), Inches(7.5), fill_color=RGBColor(0x1E, 0x29, 0x3B))
    if os.path.exists(LOGO_APAG):
        s.shapes.add_picture(LOGO_APAG, Inches(10.1), Inches(1.15), width=Inches(2.0))
    add_text(s, Inches(9.15), Inches(3.45), Inches(3.95), Inches(1.2),
             "HỌC VIỆN CHÍNH TRỊ QUỐC GIA\nHỒ CHÍ MINH\nHỌC VIỆN HÀNH CHÍNH VÀ\nQUẢN TRỊ CÔNG",
             size=12, color=RGBColor(0xCB, 0xD5, 0xE1), bold=True, align=PP_ALIGN.CENTER, line_spacing=1.3)
    add_text(s, Inches(9.15), Inches(5.3), Inches(3.95), Inches(1.3),
             "Ngành: Hệ thống thông tin\nKhóa: 2023 – 2027\nQĐ giao đề tài: 5390-QĐ/HVHCQTC",
             size=11.5, color=RGBColor(0x94, 0xA3, 0xB8), align=PP_ALIGN.CENTER, line_spacing=1.4)

    add_text(s, Inches(0.85), Inches(1.15), Inches(7.6), Inches(0.4),
             "BẢO VỆ KHÓA LUẬN TỐT NGHIỆP ĐẠI HỌC · 2027", size=12, color=RGBColor(0x60, 0xA5, 0xFA), bold=True)
    add_text(s, Inches(0.85), Inches(1.7), Inches(7.6), Inches(2.2),
             "XÂY DỰNG HỆ SINH THÁI THÔNG TIN\nQUẢN TRỊ ĐẠI HỌC VÀ KẾT NỐI\nNĂNG LỰC NGHỀ NGHIỆP (AcadeOS)",
             size=28, color=WHITE, bold=True, line_spacing=1.22)
    add_rect(s, Inches(0.85), Inches(4.15), Inches(2.2), Inches(0.06), fill_color=BLUE)
    add_text(s, Inches(0.85), Inches(4.45), Inches(7.6), Inches(0.9),
             "Kiến trúc Đa tổ chức (Multi-Tenant White-Label) trên nền tảng\nNext.js 15 · TypeScript · Prisma · Supabase PostgreSQL · Vercel",
             size=14, color=RGBColor(0xCB, 0xD5, 0xE1), line_spacing=1.35)
    add_text(s, Inches(0.85), Inches(5.65), Inches(7.6), Inches(1.1),
             "Sinh viên thực hiện: Nguyễn Trung Dũng (MSV: 2305HTTA006 · Lớp 2305HTTA)\nGiảng viên hướng dẫn: TS. Mai Trung Đông\nDemo trực tuyến: https://acadeos.vercel.app",
             size=13, color=RGBColor(0xE2, 0xE8, 0xF0), line_spacing=1.45)

    # Slide 2: Problem Statement
    s = prs.slides.add_slide(blank)
    add_header(s, 2, "01 · Bối cảnh & Bài toán", "Thách thức của hệ thống quản trị đại học hiện nay")
    cards = [
        ("Dữ liệu phân mảnh", "Cổng đào tạo, một cửa giấy tờ, hồ sơ NCKH và cố vấn học tập vận hành rời rạc, thiếu liên thông thời gian thực.", BLUE),
        ("Hành chính thiếu minh bạch", "Đơn từ giấy kéo dài, thiếu bộ đếm SLA cảnh báo quá hạn và khó xác thực bản in giấy xác nhận đối với nhà tuyển dụng.", AMBER),
        ("Rủi ro học vụ phát hiện muộn", "Điểm học phần và chuyên cần chưa được tổng hợp sớm, sinh viên chỉ biết nguy cơ khi đã bị cảnh cáo học tập.", RED),
    ]
    for i, (h, d, col) in enumerate(cards):
        x = Inches(0.65 + i * 4.1)
        add_rect(s, x, Inches(1.55), Inches(3.8), Inches(2.5), fill_color=WHITE, line_color=BORDER, rounded=True)
        add_rect(s, x, Inches(1.55), Inches(3.8), Inches(0.1), fill_color=col)
        add_text(s, x + Inches(0.25), Inches(1.88), Inches(3.3), Inches(0.45), h, size=18, color=NAVY, bold=True)
        add_text(s, x + Inches(0.25), Inches(2.42), Inches(3.3), Inches(1.4), d, size=13.5, color=TEXT, line_spacing=1.35)
    add_rect(s, Inches(0.65), Inches(4.45), Inches(12.03), Inches(2.2), fill_color=BLUE_SOFT, line_color=BLUE, rounded=True)
    add_text(s, Inches(0.95), Inches(4.7), Inches(11.4), Inches(0.4), "Cơ hội từ định hướng chuyển đổi số quốc gia", size=16, color=BLUE, bold=True)
    add_bullets(s, Inches(0.95), Inches(5.15), Inches(11.4), Inches(1.4), [
        ("QĐ 749/QĐ-TTg & QĐ 131/QĐ-TTg:", "Thúc đẩy đại học số lấy người học làm trung tâm, liên thông dữ liệu và dịch vụ công trực tuyến."),
        ("Bài toán chi phí thực tế:", "Cần một nền tảng Multi-Tenant SaaS vận hành được trên hạ tầng miễn phí (Vercel + Supabase Free Tier) nhưng bảo mật đạt chuẩn."),
    ], size=13.5)

    # Slide 3: Objectives & Scope
    s = prs.slides.add_slide(blank)
    add_header(s, 3, "02 · Mục tiêu & Phạm vi", "Chiến lược khoanh vùng và 4 trụ cột hoàn thiện")
    add_rect(s, Inches(0.65), Inches(1.5), Inches(5.8), Inches(5.2), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(0.95), Inches(1.75), Inches(5.2), Inches(0.45), "Phạm vi cài đặt hoàn thiện 100%", size=17, color=BLUE, bold=True)
    add_bullets(s, Inches(0.95), Inches(2.3), Inches(5.2), Inches(4.1), [
        ("Multi-Tenant White-Label:", "2 tổ chức chạy song song (APAG & Demo-Uni), cấu hình branding/settings JSONB động."),
        ("Hành chính một cửa & PDF/QR:", "Máy trạng thái 7 bước, Audit Log nguyên tử, Realtime, xuất PDF tiếng Việt & /verify/[code]."),
        ("Học vụ, NCKH & Năng lực số:", "Bảng điểm lẻ/CSV, xác minh NCKH, Radar 5 trục [0–100], Match % việc làm & Portfolio."),
        ("Cảnh báo sớm & Dashboard:", "3 mức LOW/MEDIUM/CRITICAL idempotent, 6 biểu đồ Recharts điều hành cô lập theo trường."),
    ], size=13.5, gap=12)
    add_rect(s, Inches(6.85), Inches(1.5), Inches(5.83), Inches(2.45), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(7.15), Inches(1.75), Inches(5.2), Inches(0.45), "Ngoài phạm vi / Mô phỏng", size=17, color=AMBER, bold=True)
    add_bullets(s, Inches(7.15), Inches(2.3), Inches(5.2), Inches(1.4), [
        "Không triển khai đăng ký tín chỉ chịu tải đồng thời cao.",
        "Thanh toán lệ phí dùng mã VietQR mô phỏng, chưa nối ngân hàng thật.",
    ], size=13.5, gap=10)
    add_rect(s, Inches(6.85), Inches(4.25), Inches(5.83), Inches(2.45), fill_color=NAVY, rounded=True)
    add_text(s, Inches(7.15), Inches(4.5), Inches(5.2), Inches(0.45), "Ngăn xếp công nghệ (Chi phí 0đ)", size=17, color=RGBColor(0x60, 0xA5, 0xFA), bold=True)
    add_text(s, Inches(7.15), Inches(5.05), Inches(5.2), Inches(1.4),
             "Next.js 15 App Router · TypeScript · Prisma ORM\nSupabase (PostgreSQL + RLS + Auth + Storage + Realtime)\nTailwind CSS · shadcn/ui · Recharts\n@react-pdf/renderer · qrcode · Resend · GitHub Actions",
             size=13, color=WHITE, line_spacing=1.5)

    # Slide 4: Architecture
    s = prs.slides.add_slide(blank)
    add_header(s, 4, "03 · Kiến trúc hệ thống", "Hệ sinh thái 5 phân hệ Multi-Tenant trên một mã nguồn")
    add_image_fit(s, os.path.join(DIAG_DIR, "01-architecture.png"), Inches(0.65), Inches(1.42), Inches(12.03), Inches(5.4))

    # Slide 5: ERD 15 Tables & RLS
    s = prs.slides.add_slide(blank)
    add_header(s, 5, "04 · Cơ sở dữ liệu & Bảo mật", "Mô hình 15 bảng Multi-Tenant & Phòng thủ hai lớp RBAC/RLS")
    add_image_fit(s, os.path.join(DIAG_DIR, "06-erd-15-tables.png"), Inches(0.65), Inches(1.42), Inches(8.1), Inches(5.4))
    add_rect(s, Inches(9.0), Inches(1.42), Inches(3.68), Inches(5.4), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(9.22), Inches(1.65), Inches(3.25), Inches(0.4), "Cơ chế cô lập hai tầng", size=16, color=BLUE, bold=True)
    add_bullets(s, Inches(9.22), Inches(2.15), Inches(3.25), Inches(4.4), [
        ("14/14 bảng nghiệp vụ:", "Bắt buộc khóa ngoại organization_id kèm chỉ mục tổng hợp."),
        ("PostgreSQL RLS 15/15:", "Hàm SECURITY DEFINER trong schema riêng private, cache (select auth.uid())."),
        ("6 tác nhân RBAC:", "SUPER_ADMIN, ORG_ADMIN, STAFF, ADVISOR, STUDENT, PUBLIC."),
        ("2 RPC công khai an toàn:", "verify_issued_document & get_public_portfolio không lộ PII."),
    ], size=12.5, gap=12)

    # Slide 6: One-stop & PDF/QR
    s = prs.slides.add_slide(blank)
    add_header(s, 6, "05 · Hành chính một cửa số", "Quy trình SLA, Audit Log nguyên tử & Xác thực văn bản PDF/QR")
    add_image_fit(s, os.path.join(SHOT_DIR, "03-student-requests.png"), Inches(0.65), Inches(1.45), Inches(6.2), Inches(4.95))
    add_image_fit(s, os.path.join(SHOT_DIR, "02-verify-qr.png"), Inches(7.1), Inches(1.45), Inches(5.58), Inches(3.25))
    add_rect(s, Inches(7.1), Inches(4.88), Inches(5.58), Inches(1.52), fill_color=BLUE_SOFT, line_color=BLUE, rounded=True)
    add_bullets(s, Inches(7.28), Inches(5.05), Inches(5.2), Inches(1.25), [
        "Máy trạng thái chặt: ISSUED & REJECTED bất biến hoàn toàn.",
        "PDF tiếng Việt (@react-pdf/renderer + font Tinos) chạy nhẹ Serverless.",
        "Mã QR trỏ /verify/[code] xác thực tức thì không lộ email/mật khẩu.",
    ], size=11.5, gap=5)

    # Slide 7: Competency 5-Axis Radar
    s = prs.slides.add_slide(blank)
    add_header(s, 7, "06 · Học vụ & Năng lực số", "Biểu đồ năng lực số 5 trục chuẩn hóa [0 – 100]")
    add_image_fit(s, os.path.join(SHOT_DIR, "04-student-competency.png"), Inches(0.65), Inches(1.45), Inches(7.85), Inches(5.3))
    add_rect(s, Inches(8.75), Inches(1.45), Inches(3.93), Inches(5.3), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(8.98), Inches(1.7), Inches(3.5), Inches(0.4), "5 trục & Quy tắc tính", size=16, color=BLUE, bold=True)
    add_bullets(s, Inches(8.98), Inches(2.2), Inches(3.5), Inches(4.2), [
        ("4 trục học phần:", "Nền tảng, Chuyên ngành, Hành chính công, Kỹ năng số (trung bình trọng số tín chỉ)."),
        ("Trục NCKH & Hội nhập:", "0.4 × điểm học phần + tổng điểm thưởng minh chứng đã xác minh."),
        ("An toàn toán học:", "Chặn mẫu 0 tín chỉ (không NaN), luôn giới hạn trong [0, 100]."),
        ("Kết quả Demo APAG:", "Từ 71.8 tăng lên 76.8 / 100 sau khi xác minh đề tài NCKH."),
    ], size=12.5, gap=12)

    # Slide 8: Career Match % & Portfolio
    s = prs.slides.add_slide(blank)
    add_header(s, 8, "07 · Kết nối nghề nghiệp", "Gợi ý việc làm theo Match % & Chia sẻ Portfolio công khai")
    add_image_fit(s, os.path.join(SHOT_DIR, "05-student-opportunities.png"), Inches(0.65), Inches(1.45), Inches(7.85), Inches(5.3))
    add_rect(s, Inches(8.75), Inches(1.45), Inches(3.93), Inches(5.3), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(8.98), Inches(1.7), Inches(3.5), Inches(0.4), "Cơ chế ghép nối thông minh", size=16, color=BLUE, bold=True)
    add_bullets(s, Inches(8.98), Inches(2.2), Inches(3.5), Inches(4.2), [
        ("Công thức Match %:", "75% tỷ lệ đạt ngưỡng trục mục tiêu + 25% năng lực tổng hợp [0–100]."),
        ("Phân loại trực quan:", "Đánh dấu Đủ điều kiện (100%, 94%) hoặc Cần bổ sung (80%: 57/70đ)."),
        ("Portfolio công khai:", "Liên kết /portfolio/[token] chỉ mở khi sinh viên chủ động bật chia sẻ."),
        ("Bảo mật RPC:", "Chỉ công bố điểm 5 trục đã xác thực, không lộ bảng điểm chi tiết."),
    ], size=12.5, gap=12)

    # Slide 9: Early Warning System
    s = prs.slides.add_slide(blank)
    add_header(s, 9, "08 · Cảnh báo sớm học vụ", "Phát hiện 3 mức độ rủi ro & Cơ chế chống trùng lặp (Idempotent)")
    add_image_fit(s, os.path.join(SHOT_DIR, "06-advisor-alerts.png"), Inches(0.65), Inches(1.45), Inches(7.65), Inches(5.35))
    add_rect(s, Inches(8.55), Inches(1.45), Inches(4.13), Inches(5.35), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(8.78), Inches(1.68), Inches(3.65), Inches(0.4), "Quy tắc 3 mức động (JSONB)", size=16, color=NAVY, bold=True)
    add_bullets(s, Inches(8.78), Inches(2.15), Inches(3.65), Inches(2.6), [
        ("LOW:", "Vắng ≥ 10% hoặc GPA giảm ≥ 0.30 (không gửi email spam)."),
        ("MEDIUM:", "Vắng ≥ 15%, nợ ≥ 6 TC, GPA giảm ≥ 0.60 (gửi email + CC CVHT)."),
        ("CRITICAL:", "GPA tích lũy < 2.00, nợ ≥ 12 TC, vắng > 20% (khẩn cấp)."),
    ], size=12, gap=10)
    add_rect(s, Inches(8.78), Inches(4.45), Inches(3.65), Inches(2.1), fill_color=BLUE_SOFT, line_color=BLUE, rounded=True)
    add_bullets(s, Inches(8.92), Inches(4.62), Inches(3.38), Inches(1.8), [
        "Idempotent: khóa studentId:termId:severity.",
        "Xử lý chuẩn: OPEN → ACKNOWLEDGED → RESOLVED.",
        "Bắt buộc ghi chú tư vấn ≥ 5 ký tự khi đóng cảnh báo.",
        "An toàn 0 TC: không báo nhầm CRITICAL cho SV mới.",
    ], size=11.5, gap=6)

    # Slide 10: Multi-Tenant Dashboards side by side
    s = prs.slides.add_slide(blank)
    add_header(s, 10, "09 · Minh chứng Multi-Tenant", "Dashboard điều hành Lãnh đạo: APAG vs Demo-Uni")
    add_rect(s, Inches(0.65), Inches(1.38), Inches(5.85), Inches(0.45), fill_color=BLUE, rounded=False)
    add_text(s, Inches(0.75), Inches(1.42), Inches(5.65), Inches(0.38),
             "APAG · #1d4ed8 · SLA 66.7% · KHLNNTH · 76.8/100", size=12, color=WHITE, bold=True, align=PP_ALIGN.CENTER)
    add_image_fit(s, os.path.join(SHOT_DIR, "07-admin-apag-dashboard.png"), Inches(0.65), Inches(1.88), Inches(5.85), Inches(4.95))

    add_rect(s, Inches(6.83), Inches(1.38), Inches(5.85), Inches(0.45), fill_color=EMERALD, rounded=False)
    add_text(s, Inches(6.93), Inches(1.42), Inches(5.65), Inches(0.38),
             "DEMO-UNI · #047857 · SLA 100% · FIT · 71/100", size=12, color=WHITE, bold=True, align=PP_ALIGN.CENTER)
    add_image_fit(s, os.path.join(SHOT_DIR, "08-admin-demo-uni-dashboard.png"), Inches(6.83), Inches(1.88), Inches(5.85), Inches(4.95))

    # Slide 11: Testing Results
    s = prs.slides.add_slide(blank)
    add_header(s, 11, "10 · Kiểm thử đa tầng", "Kết quả xác minh chất lượng trên Production Vercel")
    metrics = [
        ("0 lỗi", "TypeScript (tsc --noEmit)", BLUE),
        ("33 / 33", "Unit Test (6 bộ test PASS)", EMERALD),
        ("13 / 13", "E2E trực tiếp trên Chrome", BLUE),
        ("3 / 3", "RBAC & Cô lập Multi-Tenant", EMERALD),
    ]
    for i, (num, lbl, col) in enumerate(metrics):
        x = Inches(0.65 + i * 3.07)
        add_rect(s, x, Inches(1.55), Inches(2.82), Inches(1.65), fill_color=WHITE, line_color=BORDER, rounded=True)
        add_rect(s, x, Inches(1.55), Inches(2.82), Inches(0.09), fill_color=col)
        add_text(s, x + Inches(0.1), Inches(1.82), Inches(2.62), Inches(0.7), num, size=32, color=col, bold=True, align=PP_ALIGN.CENTER)
        add_text(s, x + Inches(0.1), Inches(2.58), Inches(2.62), Inches(0.5), lbl, size=12, color=TEXT, bold=True, align=PP_ALIGN.CENTER)

    add_rect(s, Inches(0.65), Inches(3.55), Inches(12.03), Inches(3.15), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(0.95), Inches(3.78), Inches(11.4), Inches(0.4), "Các kịch bản bảo mật và ca biên đã xác minh thực tế", size=16, color=NAVY, bold=True)
    add_bullets(s, Inches(0.95), Inches(4.28), Inches(11.4), Inches(2.25), [
        ("Chống leo thang vai trò:", "50/50 cặp (role, path) đạt chuẩn; STUDENT truy cập /advisor/alerts, /staff/requests, /admin đều bị chặn về 403 /unauthorized."),
        ("Cô lập tuyệt đối APAG vs Demo-Uni:", "Tải cứng HTML dưới phiên admin@demo-uni.edu.vn cho 0 chuỗi dữ liệu APAG (KHLNNTH, 2305HTTT001, APAG-REQ-)."),
        ("Idempotency & Biên 0 tín chỉ:", "Quét cảnh báo sớm lần 2 bỏ qua 1/1 bản ghi trùng; tệp > 5MB và MIME .exe/svg/html bị chặn; 0 lỗi HTTP 500 hay Hydration."),
        ("Bảo vệ riêng tư /verify/[code]:", "Mã hợp lệ chỉ hiện thông tin công khai tối thiểu; mã giả mạo trả cảnh báo tiếng Việt HTTP 200."),
    ], size=13, gap=10)

    # Slide 12: Objectives Comparison & Trade-offs
    s = prs.slides.add_slide(blank)
    add_header(s, 12, "11 · Đánh giá kết quả", "Đối chiếu mục tiêu, ưu điểm và hạn chế thẳng thắn")
    add_rect(s, Inches(0.65), Inches(1.5), Inches(5.85), Inches(5.2), fill_color=EMERALD_SOFT, line_color=EMERALD, rounded=True)
    add_text(s, Inches(0.95), Inches(1.78), Inches(5.25), Inches(0.45), "Điểm mạnh & Mức độ hoàn thành (100%)", size=17, color=EMERALD, bold=True)
    add_bullets(s, Inches(0.95), Inches(2.35), Inches(5.25), Inches(4.0), [
        "Hoàn thành đủ 7 giai đoạn trước hạn bảo vệ 14/03/2027.",
        "Triển khai thật trên https://acadeos.vercel.app với chi phí 0đ/tháng.",
        "Mã nguồn TypeScript sạch, tách rõ logic thuần và tầng CSDL.",
        "Onboarding trường mới qua dữ liệu JSONB, không sửa mã nguồn.",
        "Có Keep-Alive cron job duy trì Supabase Free không ngủ đông.",
    ], size=13.5, gap=12)

    add_rect(s, Inches(6.83), Inches(1.5), Inches(5.85), Inches(5.2), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(7.13), Inches(1.78), Inches(5.25), Inches(0.45), "Hạn chế & Bài học thực tiễn", size=17, color=AMBER, bold=True)
    add_bullets(s, Inches(7.13), Inches(2.35), Inches(5.25), Inches(4.0), [
        "Chưa tích hợp thanh toán ngân hàng thật (chỉ VietQR mô phỏng).",
        "Gửi email Resend cần API Key và tên miền xác minh riêng khi chạy chính thức.",
        "Văn bản PDF chưa gắn chữ ký số chuyên dùng PKI cấp nhà nước.",
        "Chưa bao gồm bài toán đăng ký tín chỉ tải cao đồng thời.",
        "Đã ghi nhận và khắc phục kịp lỗi favicon 404, avatar N( và góc trục Radar.",
    ], size=13.5, gap=12)

    # Slide 13: Live Demo Flow & Future Work
    s = prs.slides.add_slide(blank)
    add_header(s, 13, "12 · Demo & Tương lai", "Lộ trình Demo trực tiếp 12 phút & Hướng mở rộng")
    add_rect(s, Inches(0.65), Inches(1.5), Inches(5.85), Inches(5.2), fill_color=WHITE, line_color=BORDER, rounded=True)
    add_text(s, Inches(0.95), Inches(1.78), Inches(5.25), Inches(0.45), "Kịch bản Demo trực tiếp (https://acadeos.vercel.app)", size=16.5, color=BLUE, bold=True)
    add_bullets(s, Inches(0.95), Inches(2.35), Inches(5.25), Inches(4.0), [
        ("1. Công khai:", "/verify/APAG-DOC-202612-VERIFY01 & /portfolio/apag-2305httt001-demo."),
        ("2. Sinh viên:", "Nộp hồ sơ một cửa, Radar 5 trục, Match % việc làm."),
        ("3. Cố vấn học tập:", "Quét cảnh báo sớm 3 mức độ & chứng minh Idempotency."),
        ("4. RBAC phủ định:", "Phiên STUDENT truy cập /admin → 403 /unauthorized."),
        ("5. Multi-Tenant:", "Đổi phiên admin APAG (#1d4ed8) ↔ Demo-Uni (#047857)."),
    ], size=13, gap=12)

    add_rect(s, Inches(6.83), Inches(1.5), Inches(5.85), Inches(5.2), fill_color=BLUE_SOFT, line_color=BLUE, rounded=True)
    add_text(s, Inches(7.13), Inches(1.78), Inches(5.25), Inches(0.45), "Hướng phát triển tiếp theo", size=16.5, color=BLUE, bold=True)
    add_bullets(s, Inches(7.13), Inches(2.35), Inches(5.25), Inches(4.0), [
        ("AI Study & Career Advisor:", "Vercel AI SDK + Gemini API (ẩn danh PII) gợi ý lộ trình học tập từ 5 trục năng lực."),
        ("Thanh toán & Hóa đơn điện tử:", "Kết nối NAPAS/VNPay webhook thật cho Phân hệ Học phí."),
        ("Chữ ký số PKI & SSO:", "Tích hợp chữ ký số PAdES và đăng nhập Microsoft 365 / Google Workspace."),
        ("Ứng dụng di động PWA:", "Hỗ trợ thông báo đẩy tức thời cho sinh viên và cố vấn."),
    ], size=13, gap=12)

    # Slide 14: Thank you & Q&A
    s = prs.slides.add_slide(blank)
    set_bg(s, NAVY)
    add_rect(s, Inches(0), Inches(0), Inches(13.333), Inches(0.14), fill_color=BLUE)
    if os.path.exists(LOGO_APAG):
        s.shapes.add_picture(LOGO_APAG, Inches(5.92), Inches(1.1), width=Inches(1.5))
    add_text(s, Inches(1.2), Inches(2.95), Inches(10.93), Inches(1.1),
             "TRÂN TRỌNG CẢM ƠN HỘI ĐỒNG!", size=36, color=WHITE, bold=True, align=PP_ALIGN.CENTER)
    add_text(s, Inches(1.2), Inches(4.05), Inches(10.93), Inches(0.8),
             "Rất mong nhận được những ý kiến đóng góp và câu hỏi phản biện từ Quý Thầy/Cô",
             size=16, color=RGBColor(0xCB, 0xD5, 0xE1), align=PP_ALIGN.CENTER)
    add_rect(s, Inches(4.8), Inches(5.0), Inches(3.73), Inches(0.05), fill_color=BLUE)
    add_text(s, Inches(1.2), Inches(5.3), Inches(10.93), Inches(1.2),
             "Nguyễn Trung Dũng · MSV: 2305HTTA006 · Lớp: 2305HTTA\nGVHD: TS. Mai Trung Đông\nLive Demo: https://acadeos.vercel.app  |  GitHub: LambroS205/acadeos",
             size=13.5, color=RGBColor(0x94, 0xA3, 0xB8), align=PP_ALIGN.CENTER, line_spacing=1.5)

    os.makedirs(os.path.dirname(OUT_PPTX), exist_ok=True)
    prs.save(OUT_PPTX)
    print(f"Saved defense slides ({len(prs.slides)} slides): {OUT_PPTX}")


if __name__ == "__main__":
    build()