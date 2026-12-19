import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.contacts.models import Contact
from app.shared.db_types import to_uuid, utcnow


@dataclass(frozen=True)
class ContactView:
    id: uuid.UUID
    first_name: str
    last_name: str
    email: str
    phone: str
    company_name: str | None
    job_title: str | None
    status: str
    source: str
    consent_given: bool
    created_at: datetime
    updated_at: datetime

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    @classmethod
    def from_model(cls, c: Contact) -> "ContactView":
        return cls(
            id=c.id,
            first_name=c.first_name,
            last_name=c.last_name,
            email=c.email,
            phone=c.phone,
            company_name=c.company_name,
            job_title=c.job_title,
            status=c.status,
            source=c.source,
            consent_given=c.consent_given,
            created_at=c.created_at,
            updated_at=c.updated_at,
        )


class ContactsService:
    def __init__(self, session: Session):
        self.session = session

    def upsert_contact(
        self,
        first_name: str,
        last_name: str,
        email: str,
        phone: str,
        company_name: str | None = None,
        job_title: str | None = None,
        source: str = "web_form",
        consent_at: datetime | None = None,
    ) -> ContactView:
        email = email.strip().lower()
        phone = phone.strip()
        existing = (
            self.session.query(Contact)
            .filter(or_(Contact.email == email, Contact.phone == phone))
            .first()
        )
        if existing:
            existing.first_name = first_name.strip()
            existing.last_name = last_name.strip()
            if company_name:
                existing.company_name = company_name.strip()
            if job_title:
                existing.job_title = job_title.strip()
            if consent_at:
                existing.consent_given = True
                existing.consent_at = consent_at
            existing.updated_at = utcnow()
            self.session.flush()
            return ContactView.from_model(existing)

        contact = Contact(
            first_name=first_name.strip(),
            last_name=last_name.strip(),
            email=email,
            phone=phone,
            company_name=company_name.strip() if company_name else None,
            job_title=job_title.strip() if job_title else None,
            source=source,
            consent_given=True,
            consent_at=consent_at or utcnow(),
        )
        self.session.add(contact)
        self.session.flush()
        return ContactView.from_model(contact)

    def get(self, contact_id: uuid.UUID | str) -> ContactView:
        row = self.session.get(Contact, to_uuid(contact_id))
        if not row:
            raise NotFound("Contact not found")
        return ContactView.from_model(row)

    def get_by_email(self, email: str) -> ContactView | None:
        row = self.session.query(Contact).filter_by(email=email.strip().lower()).first()
        return ContactView.from_model(row) if row else None

    def list(self, search: str | None = None, limit: int = 50, offset: int = 0) -> tuple[list[ContactView], int]:
        q = select(Contact)
        if search:
            s = f"%{search.strip().lower()}%"
            q = q.filter(
                or_(
                    Contact.first_name.ilike(s),
                    Contact.last_name.ilike(s),
                    Contact.email.ilike(s),
                    Contact.phone.ilike(s),
                    Contact.company_name.ilike(s),
                )
            )
        total = self.session.query(Contact).count()
        rows = self.session.scalars(q.order_by(Contact.created_at.desc()).limit(limit).offset(offset)).all()
        return [ContactView.from_model(r) for r in rows], total

    def update(self, contact_id: uuid.UUID | str, **kwargs) -> ContactView:
        row = self.session.get(Contact, to_uuid(contact_id))
        if not row:
            raise NotFound("Contact not found")
        for k, v in kwargs.items():
            if hasattr(row, k) and v is not None:
                setattr(row, k, v)
        row.updated_at = utcnow()
        self.session.flush()
        return ContactView.from_model(row)
