import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.documents.models import Document
from app.modules.documents.ports import FileStorage
from app.shared.db_types import utcnow


@dataclass(frozen=True)
class DocumentView:
    id: uuid.UUID
    deal_id: uuid.UUID
    file_name: str
    mime_type: str
    size_bytes: int
    uploaded_at: datetime
    delete_after: datetime
    deleted_at: datetime | None


def _view(d: Document) -> DocumentView:
    return DocumentView(d.id, d.deal_id, d.file_name, d.mime_type, d.size_bytes, d.uploaded_at, d.delete_after, d.deleted_at)


class DocumentsService:
    def __init__(self, session: Session, storage: FileStorage):
        self.session = session
        self.storage = storage

    def store(
        self, deal_id: uuid.UUID, file_name: str, content: bytes, mime_type: str, retention_days: int
    ) -> DocumentView:
        now = utcnow()
        doc_id = uuid.uuid4()
        suffix = Path(file_name).suffix.lower()[:10]
        relative = f"{now:%Y/%m}/{doc_id}{suffix}"  # never build paths from user-supplied names
        self.storage.save(relative, content)
        doc = Document(
            id=doc_id, deal_id=deal_id, storage_path=relative, file_name=file_name[:255], mime_type=mime_type,
            size_bytes=len(content), uploaded_at=now, delete_after=now + timedelta(days=retention_days),
        )
        self.session.add(doc)
        self.session.flush()
        return _view(doc)

    def latest_for_deal(self, deal_id: uuid.UUID) -> DocumentView | None:
        doc = self.session.scalar(
            select(Document).where(Document.deal_id == deal_id).order_by(Document.uploaded_at.desc()).limit(1)
        )
        return _view(doc) if doc else None

    def read(self, document_id: uuid.UUID) -> bytes:
        doc = self.session.get(Document, document_id)
        if not doc or doc.deleted_at:
            raise NotFound("The file is no longer available")
        return self.storage.read(doc.storage_path)

    def purge_expired(self) -> int:
        """Scenario C: delete files past their delete_after date and mark them as deleted."""
        now = utcnow()
        docs = self.session.scalars(
            select(Document).where(Document.deleted_at.is_(None), Document.delete_after <= now)
        ).all()
        for doc in docs:
            self.storage.delete(doc.storage_path)
            doc.deleted_at = now
        self.session.flush()
        return len(docs)
