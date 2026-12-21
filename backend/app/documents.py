"""Upload validation, text extraction and insert-only versioning."""
import hashlib
import io
import re

from pypdf import PdfReader
from pypdf.errors import PdfReadError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .errors import AppError
from .models import DocumentVersion, Project, User

ALLOWED = {".txt": "text/plain", ".pdf": "application/pdf"}
MIN_TEXT_CHARS = 10


def extract_text(filename: str, data: bytes, max_kb: int) -> tuple[str, str]:
    name = (filename or "").lower()
    ext = next((e for e in ALLOWED if name.endswith(e)), None)
    if ext is None:
        raise AppError(422, "INVALID_FILE_TYPE", "Only .txt files and text-based .pdf files are accepted.")
    if not data:
        raise AppError(422, "EMPTY_FILE", "The file is empty.")
    if len(data) > max_kb * 1024:
        raise AppError(413, "FILE_TOO_LARGE", f"The file exceeds the {max_kb} KB limit.")

    if ext == ".pdf":
        if not data.startswith(b"%PDF-"):
            raise AppError(422, "INVALID_PDF", "This file is not a valid PDF.")
        try:
            reader = PdfReader(io.BytesIO(data))
            text = "\n".join((page.extract_text() or "") for page in reader.pages)
        except (PdfReadError, Exception):
            raise AppError(422, "INVALID_PDF", "The PDF could not be read.")
        if not text.strip():
            raise AppError(422, "PDF_NO_TEXT", "This PDF has no extractable text (scanned PDFs are not supported).")
    else:
        if b"\x00" in data:
            raise AppError(422, "INVALID_TEXT", "This does not look like a plain-text file.")
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise AppError(422, "INVALID_TEXT", "Text files must be UTF-8 encoded.")

    text = re.sub(r"[ \t]+", " ", text).strip()
    if len(text) < MIN_TEXT_CHARS:
        raise AppError(422, "MISSING_CONTENT", "The document has too little text to compare.")
    return text, ALLOWED[ext]


def create_version(db: Session, project: Project, user: User, filename: str, data: bytes, max_kb: int) -> DocumentVersion:
    text, mime = extract_text(filename, data, max_kb)
    sha = hashlib.sha256(data).hexdigest()

    latest = db.scalar(select(DocumentVersion).where(DocumentVersion.project_id == project.id)
                       .order_by(DocumentVersion.version_number.desc()).limit(1))
    if latest and latest.sha256 == sha:
        raise AppError(409, "DUPLICATE_VERSION", f"This file is identical to version {latest.version_number}.")

    next_no = (db.scalar(select(func.max(DocumentVersion.version_number))
                         .where(DocumentVersion.project_id == project.id)) or 0) + 1
    version = DocumentVersion(org_id=project.org_id, project_id=project.id, version_number=next_no,
                              original_filename=filename[:255], mime_type=mime, size_bytes=len(data),
                              sha256=sha, content_text=text, original_bytes=data, uploaded_by=user.id)
    db.add(version)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError(409, "VERSION_CONFLICT", "Another upload happened at the same time. Please retry.")
    db.refresh(version)
    return version
