from pathlib import Path


def extract_text(file_path: Path, content_type: str) -> str:
    suffix = file_path.suffix.lower()
    if suffix == ".pdf" or "pdf" in content_type:
        return _pdf_text(file_path)
    if suffix in {".docx", ".doc"} or "word" in content_type:
        return _docx_text(file_path)
    if suffix in {".xlsx", ".xls"}:
        return _xlsx_text(file_path)
    if suffix == ".csv" or "csv" in content_type:
        return file_path.read_text(encoding="utf-8", errors="ignore")
    if suffix in {".html", ".htm"}:
        return file_path.read_text(encoding="utf-8", errors="ignore")
    return file_path.read_text(encoding="utf-8", errors="ignore")


def _pdf_text(path: Path) -> str:
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def _docx_text(path: Path) -> str:
    from docx import Document as DocxDocument

    doc = DocxDocument(str(path))
    return "\n".join(p.text for p in doc.paragraphs)


def _xlsx_text(path: Path) -> str:
    from openpyxl import load_workbook

    wb = load_workbook(str(path), read_only=True, data_only=True)
    lines: list[str] = []
    for sheet in wb.worksheets:
        lines.append(f"# Sheet: {sheet.title}")
        for row in sheet.iter_rows(values_only=True):
            cells = [str(c) for c in row if c is not None]
            if cells:
                lines.append(" | ".join(cells))
    return "\n".join(lines)
