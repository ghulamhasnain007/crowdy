import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.notifications import templates
from app.modules.notifications.models import Notification
from app.modules.notifications.ports import EmailSender, WhatsAppSender
from app.shared.db_types import utcnow
from app.shared.enums import Channel, NotificationKind, NotificationStatus


class NotificationsService:
    def __init__(
        self,
        session: Session,
        email: EmailSender,
        whatsapp: WhatsAppSender,
    ):
        self.session, self.email, self.whatsapp = session, email, whatsapp

    def queue_query_confirmation(
        self,
        query_id: uuid.UUID,
        ticket_number: str,
        subject: str,
        customer_name: str,
        company_name: str,
        email: str,
        phone: str,
    ) -> uuid.UUID | None:
        subj, body = templates.query_confirmation_email(ticket_number, subject, customer_name, company_name)
        return self._queue(
            query_id=query_id,
            channel=Channel.EMAIL,
            kind=NotificationKind.QUERY_CONFIRMATION,
            recipient=email,
            subject=subj,
            body=body,
        )

    def queue_query_reply(
        self,
        query_id: uuid.UUID,
        ticket_number: str,
        subject: str,
        customer_name: str,
        reply_body: str,
        company_name: str,
        email: str,
        phone: str,
    ) -> uuid.UUID | None:
        subj, body = templates.query_reply_email(ticket_number, subject, customer_name, reply_body, company_name)
        return self._queue(
            query_id=query_id,
            channel=Channel.EMAIL,
            kind=NotificationKind.QUERY_REPLY,
            recipient=email,
            subject=subj,
            body=body,
        )

    def queue_lead_confirmation(
        self,
        lead_id: uuid.UUID,
        lead_number: str,
        title: str,
        customer_name: str,
        company_name: str,
        email: str,
        phone: str,
    ) -> uuid.UUID | None:
        subj, body = templates.lead_confirmation_email(lead_number, title, customer_name, company_name)
        return self._queue(
            lead_id=lead_id,
            channel=Channel.EMAIL,
            kind=NotificationKind.LEAD_RECEIVED,
            recipient=email,
            subject=subj,
            body=body,
        )

    def list_for_query(self, query_id: uuid.UUID) -> list[dict]:
        rows = self.session.scalars(
            select(Notification).where(Notification.query_id == query_id).order_by(Notification.created_at)
        )
        return [
            {
                "id": n.id,
                "channel": n.channel,
                "kind": n.kind,
                "recipient": n.recipient,
                "status": n.status,
                "sent_at": n.sent_at,
                "error_text": n.error_text,
            }
            for n in rows
        ]

    def list_for_lead(self, lead_id: uuid.UUID) -> list[dict]:
        rows = self.session.scalars(
            select(Notification).where(Notification.lead_id == lead_id).order_by(Notification.created_at)
        )
        return [
            {
                "id": n.id,
                "channel": n.channel,
                "kind": n.kind,
                "recipient": n.recipient,
                "status": n.status,
                "sent_at": n.sent_at,
                "error_text": n.error_text,
            }
            for n in rows
        ]

    def list_for_deal(self, deal_id: uuid.UUID) -> list[dict]:
        rows = self.session.scalars(
            select(Notification).where(Notification.deal_id == deal_id).order_by(Notification.created_at)
        )
        return [
            {
                "id": n.id,
                "channel": n.channel,
                "kind": n.kind,
                "recipient": n.recipient,
                "status": n.status,
                "sent_at": n.sent_at,
                "error_text": n.error_text,
            }
            for n in rows
        ]

    def _queue(
        self,
        *,
        channel: Channel,
        kind: NotificationKind,
        recipient: str,
        subject: str,
        body: str,
        query_id: uuid.UUID | None = None,
        lead_id: uuid.UUID | None = None,
    ) -> uuid.UUID | None:
        note = Notification(
            query_id=query_id,
            lead_id=lead_id,
            channel=channel,
            kind=kind,
            recipient=recipient or "",
            status=NotificationStatus.QUEUED if recipient else NotificationStatus.SKIPPED,
            payload={"subject": subject, "body": body} if recipient else None,
            error_text=None if recipient else "No recipient configured",
        )
        self.session.add(note)
        if not recipient:
            self.session.flush()
            return None
        self.session.flush()
        return note.id

    def deliver(self, notification_id: uuid.UUID) -> None:
        note = self.session.get(Notification, notification_id)
        if not note:
            raise NotFound("Notification not found")
        if note.status != NotificationStatus.QUEUED:
            return
        if not note.payload:
            raise ValueError("Queued notification has no message payload")

        if note.channel == Channel.EMAIL:
            message_id = self.email.send(
                note.recipient,
                note.payload["subject"],
                note.payload["body"],
            )
        elif note.channel == Channel.WHATSAPP:
            message_id = self.whatsapp.send(note.recipient, note.payload["body"])
        else:
            raise ValueError(f"Unsupported notification channel: {note.channel}")

        note.provider_message_id = (message_id or "")[:128]
        note.status = NotificationStatus.SENT
        note.sent_at = utcnow()
        note.error_text = None
        self.session.flush()

    def mark_failed(self, notification_id: uuid.UUID, error: str) -> None:
        note = self.session.get(Notification, notification_id)
        if not note:
            raise NotFound("Notification not found")
        if note.status != NotificationStatus.QUEUED:
            return
        note.status = NotificationStatus.FAILED
        note.error_text = error[:500]
        self.session.flush()
