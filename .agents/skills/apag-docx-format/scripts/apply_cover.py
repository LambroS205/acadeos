#!/usr/bin/env python3
"""
Áp dụng trang bìa chuẩn APAG (khung viền + logo APAG 1959) vào Section 0 của tệp .docx,
đặt sẵn thông tin sinh viên mặc định (Nguyễn Trung Dũng, 2305HTTA006, 2305HTTA).
"""
import argparse
import copy
import os
import docx
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES_DIR = os.path.join(SKILL_DIR, "resources")
TPL_DOCX = os.path.join(RES_DIR, "cover_template.docx")
FRAME_IMG = os.path.join(RES_DIR, "cover_frame.png")
LOGO_IMG = os.path.join(RES_DIR, "cover_logo_apag.png")

BLACK = RGBColor(0x00, 0x00, 0x00)


def force_run_black_tnr(run, size_pt=None, bold=None, italic=None):
    run.font.name = "Times New Roman"
    run.font.color.rgb = BLACK
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"]:
        rFonts.set(qn(attr), "Times New Roman")
    if size_pt is not None:
        run.font.size = Pt(size_pt)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic


def apply_cover(
    input_path,
    output_path,
    title_lines,
    course="Tương tác Người - Máy",
    lecturer="Nguyễn Thị Huyền",
    student="Nguyễn Trung Dũng",
    student_id="2305HTTA006",
    class_name="2305HTTA",
    year="2026",
    title_size=15.5,
):
    d_tpl = docx.Document(TPL_DOCX)
    doc = docx.Document(input_path)

    rid_frame, _ = doc.part.get_or_add_image(FRAME_IMG)
    rid_logo, _ = doc.part.get_or_add_image(LOGO_IMG)

    body = doc.element.body
    anchor_el = None
    old_cover_els = []
    for child in list(body):
        pPr = child.find(qn("w:pPr")) if child.tag == qn("w:p") else None
        if pPr is not None and pPr.find(qn("w:sectPr")) is not None:
            anchor_el = child
            break
        old_cover_els.append(child)

    if anchor_el is not None:
        for el in old_cover_els:
            body.remove(el)
    else:
        first_el = body[0]
        anchor_el = OxmlElement("w:p")
        pPr = OxmlElement("w:pPr")
        pPr.append(copy.deepcopy(d_tpl.paragraphs[11]._p.find(qn("w:pPr")).find(qn("w:sectPr"))))
        anchor_el.append(pPr)
        first_el.addprevious(anchor_el)

    cover_els = [copy.deepcopy(d_tpl.paragraphs[i]._p) for i in range(11)]
    blips = list(cover_els[0].iter(qn("a:blip")))
    if len(blips) >= 2:
        blips[0].set(qn("r:embed"), rid_frame)
        blips[1].set(qn("r:embed"), rid_logo)

    anchors = list(cover_els[0].iter(qn("wp:anchor")))
    if len(anchors) >= 2:
        for anc, target_cx in [(anchors[0], 6297224), (anchors[1], 4474845)]:
            posH = anc.find(qn("wp:positionH"))
            if posH is not None:
                posH.set("relativeFrom", "margin")
                off = posH.find(qn("wp:posOffset"))
                if off is not None:
                    off.text = str((5760000 - target_cx) // 2)

    for el in cover_els:
        anchor_el.addprevious(el)

    p2 = doc.paragraphs[2]
    lines = [l.strip() for l in title_lines if l.strip()]
    p2.runs[0].text = "TÊN ĐỀ TÀI:"
    p2.runs[1].text = "\n"
    p2.runs[2].text = lines[0] if len(lines) >= 1 else ""
    p2.runs[3].text = "\n" if len(lines) >= 2 else ""
    p2.runs[4].text = lines[1] if len(lines) >= 2 else ""
    p2.runs[5].text = "\n" if len(lines) >= 3 else ""
    p2.runs[6].text = "\n".join(lines[2:]) if len(lines) >= 3 else ""
    for ri in [2, 4, 6]:
        force_run_black_tnr(p2.runs[ri], size_pt=title_size, bold=True)

    p3 = doc.paragraphs[3]
    p3.runs[0].text = "BÀI TẬP LỚN KẾT THÚC HỌC PHẦN"
    p3.runs[1].text = "\n"
    p3.runs[2].text = f"Học phần: {course}"
    force_run_black_tnr(p3.runs[2], size_pt=14, bold=False, italic=True)

    p4 = doc.paragraphs[4]
    p4.runs[0].text = f"Giảng viên hướng dẫn: {lecturer}"

    p5 = doc.paragraphs[5]
    p5.runs[2].text = student

    p6 = doc.paragraphs[6]
    p6.runs[1].text = student_id

    p7 = doc.paragraphs[7]
    p7.runs[1].text = class_name

    p10 = doc.paragraphs[10]
    p10.runs[0].text = f"Hà Nội – {year}"

    if len(lines) >= 4 and not doc.paragraphs[8].text.strip():
        doc.paragraphs[8]._p.getparent().remove(doc.paragraphs[8]._p)
        last_cover_idx = 9
    else:
        last_cover_idx = 10

    for i in range(last_cover_idx + 1):
        cp = doc.paragraphs[i]
        cpf = cp.paragraph_format
        cpf.first_line_indent = Cm(0)
        if i in (5, 6, 7):
            cp.alignment = WD_ALIGN_PARAGRAPH.LEFT
            cpf.left_indent = Cm(1.5)
        else:
            cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            cpf.left_indent = Cm(0)
        for r in cp.runs:
            if r.text:
                force_run_black_tnr(r)

    doc.save(output_path)
    print(f"Applied APAG cover ({student} - {student_id}) to: {output_path}")


def main():
    parser = argparse.ArgumentParser(description="Áp dụng trang bìa chuẩn APAG vào tệp .docx.")
    parser.add_argument("--input", required=True, help="Đường dẫn tệp .docx đầu vào")
    parser.add_argument("--output", help="Đường dẫn đầu ra (mặc định ghi đè --input)")
    parser.add_argument("--title", required=True, help="Tên đề tài (dùng | để ngắt dòng cân đối)")
    parser.add_argument("--course", default="Tương tác Người - Máy", help="Tên học phần")
    parser.add_argument("--lecturer", default="Nguyễn Thị Huyền", help="Giảng viên hướng dẫn")
    parser.add_argument("--student", default="Nguyễn Trung Dũng", help="Họ và tên sinh viên")
    parser.add_argument("--student-id", default="2305HTTA006", help="Mã sinh viên")
    parser.add_argument("--class-name", default="2305HTTA", help="Lớp")
    parser.add_argument("--year", default="2026", help="Năm thực hiện")
    parser.add_argument("--title-size", type=float, default=15.5, help="Cỡ chữ tên đề tài (pt)")
    args = parser.parse_args()

    out_path = args.output or args.input
    title_lines = [part.strip() for part in args.title.split("|") if part.strip()]
    apply_cover(
        args.input,
        out_path,
        title_lines=title_lines,
        course=args.course,
        lecturer=args.lecturer,
        student=args.student,
        student_id=args.student_id,
        class_name=args.class_name,
        year=args.year,
        title_size=args.title_size,
    )


if __name__ == "__main__":
    main()
