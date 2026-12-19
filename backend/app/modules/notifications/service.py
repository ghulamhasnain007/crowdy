import time
import uuid
from typing import Callable

from sqlalchemy import select
from sqlalchemy.orm import Session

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
        retry_delays: tuple[float, ...] = (1, 3, 9),
    ):
        self.session, self.email, self.whatsapp, self.retry_delays = session, email, whatsapp, retry_delays

    def send_query_confirmation(
        self,
        query_id: uuid.UUID,
        ticket_number: str,
        subject: str,
        customer_name: str,
        company_name: str,
        email: str,
        phone: str,
    ) -> None:
        subj, body = templates.query_confirmation_email(ticket_number, subject, customer_name, company_name)
        if email:
            self._deliver(
                query_id=query_id,
                channel=Channel.EMAIL,
                kind=NotificationKind.QUERY_CONFIRMATION,
                recipient=email,
                send=lambda: self.email.send(email, subj, body),
            )

    def send_query_reply(
        self,
        query_id: uuid.UUID,
        ticket_number: str,
        subject: str,
        customer_name: str,
        reply_body: str,
        company_name: str,
        email: str,
        phone: str,
    ) -> None:
        subj, body = templates.query_reply_email(ticket_number, subject, customer_name, reply_body, company_name)
        if email:
            self._deliver(
                query_id=query_id,
                channel=Channel.EMAIL,
                kind=NotificationKind.QUERY_REPLY,
                recipient=email,
                send=lambda: self.email.send(email, subj, body),
            )

    def send_lead_confirmation(
        self,
        lead_id: uuid.UUID,
        lead_number: str,
        title: str,
        customer_name: str,
        company_name: str,
        email: str,
        phone: str,
    ) -> None:
        subj, body = templates.lead_confirmation_email(lead_number, title, customer_name, company_name)
        if email:
            self._deliver(
                lead_id=lead_id,
                channel=Channel.EMAIL,
                kind=NotificationKind.LEAD_RECEIVED,
                recipient=email,
                send=lambda: self.email.send(email, subj, body),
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

    def _deliver(
        self,
        channel: Channel,
        kind: NotificationKind,
        recipient: str,
        send: Callable[[], str],
        query_id: uuid.UUID | None = None,
        lead_id: uuid.UUID | None = None,
        deal_id: uuid.UUID | None = None,
    ) -> None:
        note = Notification(
            query_id=query_id,
            lead_id=lead_id,
            deal_id=deal_id,
            channel=channel,
            kind=kind,
            recipient=recipient or "",
        )
        self.session.add(note)
        if not recipient:
            note.status, note.error_text = NotificationStatus.SKIPPED, "No recipient configured"
            self.session.flush()
            return
        last_error = ""
        attempts = len(self.retry_delays) + 1
        for attempt in range(attempts):
            try:
                note.provider_message_id = (send() or "")[:128]
                note.status, note.sent_at, note.error_text = NotificationStatus.SENT, utcnow(), None
                break
            except Exception as exc:
                last_error = f"{type(exc).__name__}: {exc}"[:500]
                if attempt < attempts - 1:
                    time.sleep(self.retry_delays[attempt])
        else:
            note.status, note.error_text = NotificationStatus.FAILED, last_error
        self.session.flush()
