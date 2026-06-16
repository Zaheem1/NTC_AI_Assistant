import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.auth import CurrentUser, get_current_user
from app.dependencies.db import get_db
from app.schemas.document import DocumentOut
from app.services.document_service import DocumentService

router = APIRouter()


class DocumentTagsUpdate(BaseModel):
    tags: str


def _index_bg(document_id: uuid.UUID) -> None:
    from app.database.session import SessionLocal

    db = SessionLocal()
    try:
        doc = DocumentService(db).get(document_id)
        if doc:
            DocumentService(db).index_document(doc)
    finally:
        db.close()


@router.get("", response_model=list[DocumentOut])
def list_documents(
    department: str | None = Query(default=None),
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return DocumentService(db).list_documents(user, department=department)


@router.post("/upload", response_model=DocumentOut, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    department: str = Form(default="IT"),
    tags: str = Form(default=""),
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    svc = DocumentService(db)
    doc = await svc.upload(user, file, department=department, tags=tags)
    background_tasks.add_task(_index_bg, doc.id)
    return doc


@router.patch("/{document_id}/tags", response_model=DocumentOut)
def update_tags(
    document_id: uuid.UUID,
    payload: DocumentTagsUpdate,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    svc = DocumentService(db)
    doc = svc.get(document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if not user.is_admin and doc.owner_username != user.username:
        raise HTTPException(status_code=403, detail="Not allowed")
    doc.tags = payload.tags
    db.commit()
    db.refresh(doc)
    return doc


@router.post("/{document_id}/reindex", response_model=DocumentOut)
def reindex_document(
    document_id: uuid.UUID,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return DocumentService(db).reindex(user, document_id)


@router.delete("/{document_id}", status_code=204)
def delete_document(
    document_id: uuid.UUID,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    DocumentService(db).delete(user, document_id)
