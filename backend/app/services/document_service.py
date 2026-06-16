import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import CurrentUser
from app.core.settings import Settings
from app.models.document import Document
from app.services.audit_service import AuditService
from app.services.document_parser import extract_text
from app.services.rag_service import RagService


class DocumentService:
    ALLOWED = {".pdf", ".docx", ".doc", ".csv", ".xlsx", ".xls", ".html", ".htm", ".txt"}

    def __init__(self, db: Session):
        self.db = db
        self.settings = Settings()
        Path(self.settings.upload_dir).mkdir(parents=True, exist_ok=True)

    def list_documents(self, user: CurrentUser, *, department: str | None = None) -> list[Document]:
        stmt = select(Document).order_by(Document.updated_at.desc())
        if not user.is_admin:
            stmt = stmt.where(
                (Document.owner_username == user.username) | (Document.department == user.department)
            )
        if department and department != "All":
            stmt = stmt.where(Document.department == department)
        return list(self.db.scalars(stmt).all())

    def get(self, document_id: uuid.UUID) -> Document | None:
        return self.db.get(Document, document_id)

    async def upload(
        self,
        user: CurrentUser,
        file: UploadFile,
        *,
        department: str,
        tags: str = "",
    ) -> Document:
        if not file.filename:
            raise HTTPException(status_code=400, detail="Missing filename")

        suffix = Path(file.filename).suffix.lower()
        if suffix not in self.ALLOWED:
            raise HTTPException(status_code=400, detail=f"File type {suffix} not allowed")

        content = await file.read()
        max_bytes = self.settings.max_upload_mb * 1024 * 1024
        if len(content) > max_bytes:
            raise HTTPException(status_code=400, detail=f"File exceeds {self.settings.max_upload_mb}MB")

        doc_id = uuid.uuid4()
        stored_name = f"{doc_id}{suffix}"
        path = Path(self.settings.upload_dir) / stored_name
        path.write_bytes(content)

        doc = Document(
            id=doc_id,
            owner_username=user.username,
            filename=stored_name,
            original_filename=file.filename,
            content_type=file.content_type or "application/octet-stream",
            department=department,
            tags=tags,
            status="pending",
            file_path=str(path),
        )
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)

        AuditService(self.db).log(
            actor_username=user.username,
            action="document.upload",
            resource_type="document",
            resource_id=str(doc.id),
            detail=file.filename,
        )
        return doc

    def index_document(self, doc: Document) -> Document:
        rag = RagService()
        try:
            text = extract_text(Path(doc.file_path), doc.content_type)
            if not text.strip():
                raise ValueError("No extractable text")
            rag.delete_document_vectors(doc.id)
            count = rag.index_document(
                document_id=doc.id,
                filename=doc.original_filename,
                department=doc.department,
                text=text,
            )
            doc.status = "indexed"
            doc.chunk_count = count
            doc.error_message = None
        except Exception as e:
            doc.status = "failed"
            doc.error_message = str(e)[:500]
        self.db.commit()
        self.db.refresh(doc)
        return doc

    def reindex(self, user: CurrentUser, document_id: uuid.UUID) -> Document:
        doc = self.get(document_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        if not user.is_admin and doc.owner_username != user.username:
            raise HTTPException(status_code=403, detail="Not allowed")
        doc.status = "pending"
        self.db.commit()
        return self.index_document(doc)

    def delete(self, user: CurrentUser, document_id: uuid.UUID) -> None:
        doc = self.get(document_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        if not user.is_admin and doc.owner_username != user.username:
            raise HTTPException(status_code=403, detail="Not allowed")
        try:
            RagService().delete_document_vectors(doc.id)
        except Exception:
            pass
        path = Path(doc.file_path)
        if path.exists():
            path.unlink()
        self.db.delete(doc)
        self.db.commit()
        AuditService(self.db).log(
            actor_username=user.username,
            action="document.delete",
            resource_type="document",
            resource_id=str(document_id),
        )
