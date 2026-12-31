#!/usr/bin/env python3
"""
Kiểm chứng toàn diện tệp .docx chuẩn APAG: cập nhật Mục lục (tùy chọn), kiểm tra đen trắng,
Times New Roman, 0 dấu chấm tròn, bảo toàn nội dung (nếu có --orig-backup) và phân trang PDF.
"""
import argparse
import os
import tempfile
import docx
from docx.oxml.ns import qn


def update_toc_and_export_pdf(docx_path, pdf_path, update_toc=False):
    import win32com.client
    word = win32com.client.DispatchEx("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0
    wdoc = word.Documents.Open(os.path.abspath(docx_path))
    if update_toc:
        for toc in wdoc.TablesOfContents:
            toc.Update()
            toc.Range.Font.Name = "Times New Roman"
            toc.Range.Font.Color = 0
        wdoc.Save()
    wdoc.ExportAsFixedFormat(os.path.abspath(pdf_path), 17)
    wdoc.Close(False)
    word.Quit()


def verify_docx(input_path, orig_backup=None, update_toc=False, check_pdf=True):
    d = docx.Document(input_path)
    bad_bullets = ["•", "●", "◦", "▪", "▫"]
    bullet_hits = 0
    non_black = 0
    non_tnr = 0

    for p in d.paragraphs:
        if any(c in p.text for c in bad_bullets) or (p.style and "Bullet" in p.style.name):
            bullet_hits += 1
        for r in p.runs:
            if r.text.strip():
                if r.font.color and r.font.color.rgb and str(r.font.color.rgb) != "000000":
                    non_black += 1
                if r.font.name and r.font.name != "Times New Roman":
                    non_tnr += 1

    shd_fills = set()
    for tbl in d.tables:
        for row in tbl.rows:
            for c in row.cells:
                for el in c._tc.iter():
                    if el.tag == qn("w:shd"):
                        shd_fills.add(el.attrib.get(qn("w:fill")))
                for p in c.paragraphs:
                    if any(ch in p.text for ch in bad_bullets):
                        bullet_hits += 1
                    for r in p.runs:
                        if r.text.strip():
                            if r.font.color and r.font.color.rgb and str(r.font.color.rgb) != "000000":
                                non_black += 1
                            if r.font.name and r.font.name != "Times New Roman":
                                non_tnr += 1

    dash_body = sum(1 for p in d.paragraphs if p.text.startswith("- \t"))
    dash_plain_body = sum(1 for p in d.paragraphs if p.text.startswith("- ") and not p.text.startswith("- \t"))

    print(f"Sections: {len(d.sections)} | Paragraphs: {len(d.paragraphs)} | Tables: {len(d.tables)} | Images: {len(d.inline_shapes)}")
    print(f"Bullet dots: {bullet_hits} | Non-black runs: {non_black} | Non-TNR runs: {non_tnr} | Table shading: {shd_fills}")
    print(f"Dash aligned (- \\t): {dash_body} | Dash without tab: {dash_plain_body}")

    if orig_backup:
        d_orig = docx.Document(orig_backup)
        orig_paras = [p.text for p in d_orig.paragraphs]
        new_paras = [p.text.replace("- \t", "- ", 1) for p in d.paragraphs]
        if len(orig_paras) == len(new_paras):
            p_diff = sum(1 for o, n in zip(orig_paras, new_paras) if o != n)
            print(f"Paragraph diffs vs backup: {p_diff}")
        else:
            print(f"Paragraph count changed (cover replaced?): {len(orig_paras)} -> {len(new_paras)}")
        if len(d_orig.tables) == len(d.tables):
            t_diff = sum(
                1 for t1, t2 in zip(d_orig.tables, d.tables)
                for r1, r2 in zip(t1.rows, t2.rows)
                for c1, c2 in zip(r1.cells, r2.cells)
                if c1.text != c2.text.replace("- \t", "- ")
            )
            print(f"Table cell diffs vs backup: {t_diff}")

    if check_pdf:
        import pymupdf
        fd, pdf_tmp = tempfile.mkstemp(suffix=".pdf")
        os.close(fd)
        try:
            update_toc_and_export_pdf(input_path, pdf_tmp, update_toc=update_toc)
            pdf = pymupdf.open(pdf_tmp)
            print(f"PDF total pages: {len(pdf)}")
            sample_indices = sorted(set([0, 1, len(pdf) - 1] + [i for i in range(len(pdf)) if i < 8]))
            for idx in sample_indices:
                if 0 <= idx < len(pdf):
                    lines = [l.strip() for l in pdf[idx].get_text().splitlines() if l.strip()]
                    top = lines[0][:40] if lines else "EMPTY"
                    bot = lines[-1][:40] if lines else "EMPTY"
                    print(f"  P.{idx+1:03d} | top={top!r} | bottom={bot!r}")
            pdf.close()
        finally:
            if os.path.exists(pdf_tmp):
                os.remove(pdf_tmp)


def main():
    parser = argparse.ArgumentParser(description="Kiểm chứng định dạng chuẩn APAG cho tệp .docx.")
    parser.add_argument("--input", required=True, help="Đường dẫn tệp .docx cần kiểm chứng")
    parser.add_argument("--orig-backup", help="Đường dẫn bản sao gốc để đối chiếu 0 sai khác nội dung")
    parser.add_argument("--update-toc", action="store_true", help="Cập nhật Mục lục tự động qua Microsoft Word COM")
    parser.add_argument("--no-pdf", action="store_true", help="Bỏ qua bước xuất PDF kiểm tra số trang")
    args = parser.parse_args()

    verify_docx(args.input, orig_backup=args.orig_backup, update_toc=args.update_toc, check_pdf=not args.no_pdf)


if __name__ == "__main__":
    main()
