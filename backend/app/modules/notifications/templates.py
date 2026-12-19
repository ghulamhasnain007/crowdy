"""Customer and staff message text templates."""
from dataclasses import dataclass


@dataclass(frozen=True)
class MessageContext:
    first_name: str
    name: str
    phone: str
    company_name: str
    currency: str
    amount: str = ""
    validity_days: int = 7
    document_type: str = ""
    stage: str = ""
    review_reason: str = ""
    deal_link: str = ""


def query_confirmation_email(ticket_number: str, subject: str, customer_name: str, company_name: str) -> tuple[str, str]:
    subj = f"[{ticket_number}] We received your inquiry: {subject}"
    body = (
        f"Hi {customer_name},\n\n"
        f"Thank you for contacting {company_name}. We have received your inquiry regarding '{subject}' "
        f"under ticket reference {ticket_number}.\n\n"
        f"Our support team has been notified and will respond as soon as possible.\n\n"
        f"Best regards,\n{company_name} Customer Support"
    )
    return subj, body


def query_reply_email(ticket_number: str, subject: str, customer_name: str, reply_body: str, company_name: str) -> tuple[str, str]:
    subj = f"[{ticket_number}] Re: {subject}"
    body = (
        f"Hi {customer_name},\n\n"
        f"{reply_body}\n\n"
        f"---\n"
        f"Inquiry Reference: {ticket_number}\n"
        f"Best regards,\n{company_name} Customer Team"
    )
    return subj, body


def lead_confirmation_email(lead_number: str, title: str, customer_name: str, company_name: str) -> tuple[str, str]:
    subj = f"Thank you for your interest in {company_name} [Ref: {lead_number}]"
    body = (
        f"Hi {customer_name},\n\n"
        f"Thank you for your interest in {company_name}. We have logged your request ({title}) "
        f"under reference {lead_number}.\n\n"
        f"One of our sales specialists will review your requirements and reach out shortly.\n\n"
        f"Best regards,\n{company_name} Sales Team"
    )
    return subj, body
