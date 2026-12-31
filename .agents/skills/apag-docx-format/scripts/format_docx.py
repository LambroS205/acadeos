#!/usr/bin/env python3
"""
Định dạng lại tệp .docx theo chuẩn học thuật đen trắng APAG (mẫu 2305HTTA006)
mà vẫn bảo toàn 100% nội dung gốc.
"""
import argparse
import copy
import os
import re
import tempfile
import docx
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

BLACK = RGBColor(0x00, 0x00, 0x00)
FONT_NAME = "Times New Roman"


def set_rPr_font(rPr, size_pt=None, bold=None, italic=None, color_hex="000000"):
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ["w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"]:
        rFonts.set(qn(attr), FONT_NAME)
    for attr in ["w:asciiTheme", "w:hAnsiTheme", "w:cstheme", "w:eastAsiaTheme"]:
        if qn(attr) in rFonts.attrib:
            del rFonts.attrib[qn(attr)]

    if size_pt is not None:
        half_pts = str(int(round(size_pt * 2)))
        for tag in ["w:sz", "w:szCs"]:
            el = rPr.find(qn(tag))
            if el is None:
                el = OxmlElement(tag)
                rPr.append(el)
            el.set(qn("w:val"), half_pts)

    if color_hex is not None:
        clr = rPr.find(qn("w:color"))
        if clr is None:
            clr = OxmlElement("w:color")
            rPr.append(clr)
        clr.set(qn("w:val"), color_hex)
        for attr in ["w:themeColor", "w:themeTint", "w:themeShade"]:
            if qn(attr) in clr.attrib:
                del clr.attrib[qn(attr)]

    for flag, tag in [(bold, "w:b"), (italic, "w:i")]:
        if flag is not None:
            el = rPr.find(qn(tag))
            if flag:
                if el is None:
                    rPr.append(OxmlElement(tag))
                elif qn("w:val") in el.attrib:
                    del el.attrib[qn("w:val")]
            elif el is not None:
                rPr.remove(el)


def style_run(run, size_pt=13, bold=None, italic=None, keep_existing_bi=True):
    rPr = run._r.get_or_add_rPr()
    b_val = bold if not keep_existing_bi else (True if bold is True else None)
    i_val = italic if not keep_existing_bi else (True if italic is True else None)
    set_rPr_font(rPr, size_pt=size_pt, bold=b_val, italic=i_val, color_hex="000000")


def set_cell_shading(cell, hex_color="FFFFFF"):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in list(tcPr.findall(qn("w:shd"))):
        tcPr.remove(old)
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:val="clear" w:color="auto" w:fill="{hex_color}"/>'))


def set_cell_margins(cell, top=90, bottom=90, left=110, right=110):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in list(tcPr.findall(qn("w:tcMar"))):
        tcPr.remove(old)
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, color="000000", outer_sz="6", inner_sz="4"):
    tblPr = table._tbl.tblPr
    for old in list(tblPr.findall(qn("w:tblBorders"))):
        tblPr.remove(old)
    tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{outer_sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{outer_sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{outer_sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{outer_sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{inner_sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{inner_sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    ))


def configure_section_margins(section):
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin = Cm(3.0)
    section.right_margin = Cm(2.0)
    section.header_distance = Cm(1.25)
    section.footer_distance = Cm(1.25)


def clear_section_header_footer(section):
    section.different_first_page_header_footer = False
    for part in [section.header, section.first_page_header, section.footer, section.first_page_footer]:
        part.is_linked_to_previous = False
        for p in list(part.paragraphs):
            p._element.getparent().remove(p._element)
        p_empty = part.add_paragraph()
        p_empty.paragraph_format.space_before = Pt(0)
        p_empty.paragraph_format.space_after = Pt(0)


def set_section_page_number(section, fmt="decimal", start=1):
    section.different_first_page_header_footer = False
    for hdr in [section.header, section.first_page_header]:
        hdr.is_linked_to_previous = False
        for p in list(hdr.paragraphs):
            p._element.getparent().remove(p._element)
    sectPr = section._sectPr
    for el in list(sectPr.findall(qn("w:headerReference"))):
        sectPr.remove(el)

    footer = section.footer
    footer.is_linked_to_previous = False
    for p in list(footer.paragraphs):
        p._element.getparent().remove(p._element)

    p = footer.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.first_line_indent = Cm(0)

    fld1 = OxmlElement("w:fldSimple")
    fld1.set(qn("w:instr"), "PAGE")
    r_pg = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    set_rPr_font(rPr, size_pt=12, bold=False, italic=False, color_hex="000000")
    r_pg.append(rPr)
    t_pg = OxmlElement("w:t")
    t_pg.text = "1"
    r_pg.append(t_pg)
    fld1.append(r_pg)
    p._p.append(fld1)

    pgNum = sectPr.find(qn("w:pgNumType"))
    if pgNum is not None:
        sectPr.remove(pgNum)
    pgNum = OxmlElement("w:pgNumType")
    pgNum.set(qn("w:fmt"), fmt)
    pgNum.set(qn("w:start"), str(start))
    sectPr.append(pgNum)


def make_nextpage_sectPr():
    sectPr = OxmlElement("w:sectPr")
    tp = OxmlElement("w:type")
    tp.set(qn("w:val"), "nextPage")
    sectPr.append(tp)
    pgSz = OxmlElement("w:pgSz")
    pgSz.set(qn("w:w"), "11906")
    pgSz.set(qn("w:h"), "16838")
    sectPr.append(pgSz)
    pgMar = OxmlElement("w:pgMar")
    pgMar.set(qn("w:top"), "1134")
    pgMar.set(qn("w:right"), "1134")
    pgMar.set(qn("w:bottom"), "1134")
    pgMar.set(qn("w:left"), "1701")
    pgMar.set(qn("w:header"), "709")
    pgMar.set(qn("w:footer"), "709")
    pgMar.set(qn("w:gutter"), "0")
    sectPr.append(pgMar)
    return sectPr


def remove_page_breaks_in_para(p):
    for br in list(p._p.iter(qn("w:br"))):
        if br.attrib.get(qn("w:type")) == "page":
            br.getparent().remove(br)


def ensure_dash_tab(p, tab_pos_dxa=567):
    pPr = p._p.get_or_add_pPr()
    for old_tabs in list(pPr.findall(qn("w:tabs"))):
        pPr.remove(old_tabs)
    tabs_el = OxmlElement("w:tabs")
    tab_stop = OxmlElement("w:tab")
    tab_stop.set(qn("w:val"), "left")
    tab_stop.set(qn("w:pos"), str(tab_pos_dxa))
    tabs_el.append(tab_stop)
    pPr.append(tabs_el)

    if p.text.startswith("- \t") or p.text.startswith("-\t"):
        return

    for r in p.runs:
        if r.text.startswith("- "):
            rest = r.text[2:]
            r.text = "- "
            tab_run = OxmlElement("w:r")
            rPr = r._r.find(qn("w:rPr"))
            if rPr is not None:
                tab_run.append(copy.deepcopy(rPr))
            tab_run.append(OxmlElement("w:tab"))
            r._r.addnext(tab_run)
            if rest:
                txt_run = OxmlElement("w:r")
                if rPr is not None:
                    txt_run.append(copy.deepcopy(rPr))
                t_el = OxmlElement("w:t")
                if rest[0].isspace() or rest[-1].isspace():
                    t_el.set(qn("xml:space"), "preserve")
                t_el.text = rest
                txt_run.append(t_el)
                tab_run.addnext(txt_run)
            break


def find_section_boundary_para(doc, target_keywords):
    for idx, p in enumerate(doc.paragraphs):
        t = p.text.strip().upper()
        if any(t == kw or t.startswith(kw + " ") or t.startswith(kw + ":") for kw in target_keywords):
            if idx > 0:
                prev = doc.paragraphs[idx - 1]
                if not prev.text.strip():
                    return prev, False
                return prev, True
    return None, False


def insert_section_break_before_keyword(doc, keywords):
    p_target, needs_page_break = find_section_boundary_para(doc, keywords)
    if p_target is None:
        return False
    if not needs_page_break:
        remove_page_breaks_in_para(p_target)
    pPr = p_target._p.get_or_add_pPr()
    if pPr.find(qn("w:sectPr")) is None:
        pPr.append(make_nextpage_sectPr())
    return True


def format_document(input_path, output_path, body_start_kw, appendix_kw, cover_end_idx=None):
    doc = docx.Document(input_path)

    dd = doc.styles.element.find(qn("w:docDefaults"))
    if dd is not None:
        rPrDef = dd.find(qn("w:rPrDefault"))
        if rPrDef is not None:
            rPr = rPrDef.find(qn("w:rPr"))
            if rPr is None:
                rPr = OxmlElement("w:rPr")
                rPrDef.append(rPr)
            set_rPr_font(rPr, size_pt=13, color_hex="000000")

    for st_name in ["Normal", "normal", "Heading 1", "Heading 2", "Heading 3", "Heading 4", "TOC 1", "TOC 2", "TOC 3"]:
        if st_name in doc.styles:
            st = doc.styles[st_name]
            st.font.name = FONT_NAME
            st.font.color.rgb = BLACK
            set_rPr_font(st._element.get_or_add_rPr(), color_hex="000000")

    if len(doc.sections) < 4:
        insert_section_break_before_keyword(doc, body_start_kw)
        insert_section_break_before_keyword(doc, appendix_kw)

    if cover_end_idx is None:
        cover_end_idx = 0
        for i, p in enumerate(doc.paragraphs):
            pPr = p._p.find(qn("w:pPr"))
            if pPr is not None and pPr.find(qn("w:sectPr")) is not None:
                cover_end_idx = i
                break

    body_children = list(doc.element.body)
    ref_pat = re.compile(r"^\[\d+\]\s")

    for i, p in enumerate(doc.paragraphs):
        if i <= cover_end_idx:
            continue

        t = p.text.strip()
        st_name = p.style.name if p.style else "normal"
        pf = p.paragraph_format
        has_img = len(list(p._p.iter(qn("w:drawing")))) > 0

        if has_img:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(8)
            pf.space_after = Pt(4)
            pf.line_spacing = 1.15
            pf.keep_with_next = True
            continue

        if not t:
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(0)
            pf.space_after = Pt(0)
            pf.line_spacing = 1.0
            continue

        if t == "MỤC LỤC" or st_name == "Heading 1":
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(6)
            pf.space_after = Pt(12)
            pf.line_spacing = 1.2
            for r in p.runs:
                style_run(r, size_pt=15, bold=True, italic=False, keep_existing_bi=False)
            continue

        if st_name == "Heading 2":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(12)
            pf.space_after = Pt(6)
            pf.line_spacing = 1.25
            pf.keep_with_next = True
            for r in p.runs:
                style_run(r, size_pt=14, bold=True, italic=False, keep_existing_bi=False)
            continue

        if st_name == "Heading 3":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(8)
            pf.space_after = Pt(4)
            pf.line_spacing = 1.25
            pf.keep_with_next = True
            for r in p.runs:
                style_run(r, size_pt=13, bold=True, italic=False, keep_existing_bi=False)
            continue

        if st_name == "Heading 4":
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(6)
            pf.space_after = Pt(4)
            pf.line_spacing = 1.25
            pf.keep_with_next = True
            for r in p.runs:
                style_run(r, size_pt=13, bold=True, italic=True, keep_existing_bi=False)
            continue

        b_idx = body_children.index(p._p)
        nxt_tag = body_children[b_idx + 1].tag if b_idx + 1 < len(body_children) else None
        if t.startswith("Bảng ") and nxt_tag == qn("w:tbl"):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(8)
            pf.space_after = Pt(4)
            pf.line_spacing = 1.2
            pf.keep_with_next = True
            for r in p.runs:
                style_run(r, size_pt=12.5, bold=True, italic=False, keep_existing_bi=False)
            continue

        if t.startswith("Hình ") and re.match(r"^Hình\s+[A-Z0-9]+\.[0-9a-zA-Z]+", t):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(0)
            pf.space_after = Pt(10)
            pf.line_spacing = 1.2
            for r in p.runs:
                style_run(r, size_pt=12, bold=False, italic=True, keep_existing_bi=False)
            continue

        if t.startswith("TP =") or t.startswith("Texec ="):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pf.first_line_indent = Cm(0)
            pf.left_indent = Cm(0)
            pf.space_before = Pt(4)
            pf.space_after = Pt(6)
            pf.line_spacing = 1.25
            for r in p.runs:
                style_run(r, size_pt=13, keep_existing_bi=True)
            continue

        if ref_pat.match(t) or (re.match(r"^\d+\.\s+[A-ZÀ-Ỹ]", t) and "Năm " in t):
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            pf.left_indent = Cm(0.8)
            pf.first_line_indent = Cm(-0.8)
            pf.line_spacing = 1.35
            pf.space_before = Pt(2)
            pf.space_after = Pt(6)
            for r in p.runs:
                style_run(r, size_pt=13, keep_existing_bi=True)
            continue

        if t.startswith("- "):
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            pf.left_indent = Cm(1.0)
            pf.first_line_indent = Cm(-0.45)
            pf.line_spacing = 1.35
            pf.space_before = Pt(2)
            pf.space_after = Pt(4)
            ensure_dash_tab(p, tab_pos_dxa=567)
            for r in p.runs:
                style_run(r, size_pt=13, keep_existing_bi=True)
            continue

        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        pf.left_indent = Cm(0)
        pf.first_line_indent = Cm(1.0)
        pf.line_spacing = 1.35
        pf.space_before = Pt(0)
        pf.space_after = Pt(6)
        for r in p.runs:
            style_run(r, size_pt=13, keep_existing_bi=True)

    for sh in doc.inline_shapes:
        if sh.width.cm > 15.0:
            ratio = 15.0 / sh.width.cm
            sh.width = Cm(15.0)
            sh.height = Cm(sh.height.cm * ratio)

    short_center_headers = {"STT", "Ký hiệu", "Mã lỗi", "Mã số", "Mức độ đáp ứng", "Chữ viết tắt", "Tần suất gặp lỗi"}
    for tbl in doc.tables:
        if len(tbl.rows) == 1 and len(tbl.columns) == 1:
            tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_table_borders(tbl, color="000000", outer_sz="12", inner_sz="6")
            for c in tbl.rows[0].cells:
                set_cell_shading(c, "FFFFFF")
                for cp in c.paragraphs:
                    for r in cp.runs:
                        style_run(r, size_pt=(r.font.size.pt if r.font.size else 14), keep_existing_bi=True)
            continue

        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tbl.autofit = False
        set_table_borders(tbl, color="000000", outer_sz="6", inner_sz="4")

        grid = tbl._tbl.find(qn("w:tblGrid"))
        col_dxa = [int(c.attrib.get(qn("w:w"), 0)) for c in grid.findall(qn("w:gridCol"))] if grid is not None else []
        col_headers = [c.text.strip() for c in tbl.rows[0].cells]
        if len(col_dxa) >= 2 and col_headers and col_headers[0] in ("STT", "Mã lỗi") and col_dxa[0] < 860:
            delta = 860 - col_dxa[0]
            widest_idx = max(range(1, len(col_dxa)), key=lambda idx: col_dxa[idx])
            col_dxa[0] += delta
            col_dxa[widest_idx] -= delta
            if grid is not None:
                for gc, w_val in zip(grid.findall(qn("w:gridCol")), col_dxa):
                    gc.set(qn("w:w"), str(w_val))

        for r_idx, row in enumerate(tbl.rows):
            trPr = row._tr.get_or_add_trPr()
            for tag in ["w:tblHeader", "w:cantSplit"]:
                for old in list(trPr.findall(qn(tag))):
                    trPr.remove(old)
            if r_idx == 0:
                trPr.append(OxmlElement("w:tblHeader"))
            trPr.append(OxmlElement("w:cantSplit"))

            for c_idx, cell in enumerate(row.cells):
                if c_idx < len(col_dxa) and col_dxa[c_idx] > 0:
                    tcPr = cell._tc.get_or_add_tcPr()
                    tcW = tcPr.find(qn("w:tcW"))
                    if tcW is None:
                        tcW = OxmlElement("w:tcW")
                        tcPr.append(tcW)
                    tcW.set(qn("w:w"), str(col_dxa[c_idx]))
                    tcW.set(qn("w:type"), "dxa")

                set_cell_shading(cell, "FFFFFF")
                if r_idx == 0:
                    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                    set_cell_margins(cell, top=100, bottom=100, left=110, right=110)
                else:
                    cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
                    set_cell_margins(cell, top=85, bottom=85, left=110, right=110)

                for p_idx, p in enumerate(cell.paragraphs):
                    pf = p.paragraph_format
                    pf.space_before = Pt(0)
                    pf.space_after = Pt(3 if p_idx < len(cell.paragraphs) - 1 else 0)
                    if r_idx == 0:
                        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                        pf.line_spacing = 1.15
                        pf.first_line_indent = Cm(0)
                        pf.left_indent = Cm(0)
                        for r in p.runs:
                            style_run(r, size_pt=12, bold=True, italic=False, keep_existing_bi=False)
                    else:
                        is_center = c_idx < len(col_headers) and col_headers[c_idx] in short_center_headers and c_idx == 0
                        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if is_center else WD_ALIGN_PARAGRAPH.LEFT
                        pf.line_spacing = 1.25
                        t_cell = p.text.strip()
                        if t_cell.startswith("- "):
                            pf.left_indent = Cm(0.35)
                            pf.first_line_indent = Cm(-0.35)
                            ensure_dash_tab(p, tab_pos_dxa=198)
                        else:
                            pf.left_indent = Cm(0)
                            pf.first_line_indent = Cm(0)
                        is_col0_bold = (c_idx == 0 and p_idx == 0 and len(tbl.rows) <= 13)
                        for r in p.runs:
                            style_run(r, size_pt=11.5, bold=(True if is_col0_bold else None), keep_existing_bi=True)

    fd, tmp_path = tempfile.mkstemp(suffix=".docx")
    os.close(fd)
    try:
        doc.save(tmp_path)
        doc2 = docx.Document(tmp_path)
        n_sec = len(doc2.sections)
        if n_sec >= 4:
            configure_section_margins(doc2.sections[0])
            clear_section_header_footer(doc2.sections[0])
            configure_section_margins(doc2.sections[1])
            set_section_page_number(doc2.sections[1], fmt="lowerRoman", start=1)
            configure_section_margins(doc2.sections[2])
            set_section_page_number(doc2.sections[2], fmt="decimal", start=1)
            for s in doc2.sections[3:]:
                configure_section_margins(s)
                clear_section_header_footer(s)
        elif n_sec == 3:
            configure_section_margins(doc2.sections[0])
            clear_section_header_footer(doc2.sections[0])
            configure_section_margins(doc2.sections[1])
            set_section_page_number(doc2.sections[1], fmt="lowerRoman", start=1)
            configure_section_margins(doc2.sections[2])
            set_section_page_number(doc2.sections[2], fmt="decimal", start=1)
        elif n_sec == 2:
            configure_section_margins(doc2.sections[0])
            clear_section_header_footer(doc2.sections[0])
            configure_section_margins(doc2.sections[1])
            set_section_page_number(doc2.sections[1], fmt="decimal", start=1)
        else:
            configure_section_margins(doc2.sections[0])
            set_section_page_number(doc2.sections[0], fmt="decimal", start=1)

        doc2.save(output_path)
        print(f"Formatted successfully ({n_sec} sections): {output_path}")
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def main():
    parser = argparse.ArgumentParser(description="Định dạng lại tệp .docx theo chuẩn đen trắng APAG.")
    parser.add_argument("--input", required=True, help="Đường dẫn tệp .docx đầu vào")
    parser.add_argument("--output", help="Đường dẫn tệp .docx đầu ra (mặc định ghi đè --input)")
    parser.add_argument("--body-start", default="MỞ ĐẦU,PHẦN MỞ ĐẦU", help="Từ khóa tiêu đề bắt đầu phần Ả Rập")
    parser.add_argument("--appendix-start", default="PHỤ LỤC", help="Từ khóa tiêu đề bắt đầu Phụ lục")
    args = parser.parse_args()

    out_path = args.output or args.input
    body_kws = [k.strip().upper() for k in args.body_start.split(",") if k.strip()]
    app_kws = [k.strip().upper() for k in args.appendix_start.split(",") if k.strip()]
    format_document(args.input, out_path, body_kws, app_kws)


if __name__ == "__main__":
    main()
