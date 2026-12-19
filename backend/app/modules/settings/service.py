"""Settings module. Values are stored as strings and parsed/validated on read and write."""
from dataclasses import asdict, dataclass
from decimal import Decimal, InvalidOperation

from sqlalchemy.orm import Session

from app.errors import ValidationFailed
from app.modules.settings.models import Setting

SPEC: dict[str, tuple[str, str, str]] = {
    "company_name": ("str", "Global CRM Solutions", "Organization name displayed to customers"),
    "currency": ("str", "USD", "Default currency for leads and deals"),
    "support_email": ("str", "support@example.com", "Support team email address"),
    "sales_email": ("str", "sales@example.com", "Sales team email address"),
    "sla_response_hours": ("int", "4", "Target hours for first reply to customer inquiries"),
    "ai_auto_triage": ("bool", "true", "Automatically sort and summarize incoming customer inquiries"),
    "knowledge_base": (
        "str",
        "We are an enterprise software and consulting firm. Our office hours are Monday to Friday 9am-6pm. Enterprise pricing is tailored with volume discounts available for 50+ users. Priority support is included with all commercial plans.",
        "Company facts and FAQs used by the AI assistant when drafting replies",
    ),
    "reviewer_email": ("str", "admin@example.com", "Admin email for system notifications"),
    "reviewer_whatsapp": ("str", "", "WhatsApp number for urgent alerts"),
}


@dataclass(frozen=True)
class SettingsSnapshot:
    company_name: str
    currency: str
    support_email: str
    sales_email: str
    sla_response_hours: int
    ai_auto_triage: bool
    knowledge_base: str
    reviewer_email: str
    reviewer_whatsapp: str

    def to_dict(self) -> dict:
        return {
            k: str(v).lower() if isinstance(v, bool) else str(v)
            for k, v in asdict(self).items()
        }


def _parse(key: str, raw: str):
    kind = SPEC[key][0]
    raw = (raw or "").strip()
    try:
        if kind == "int":
            value = int(raw)
            if value < 0:
                raise ValueError
            return value
        if kind == "decimal":
            value = Decimal(raw)
            if not value.is_finite() or value < 0:
                raise ValueError
            return value
        if kind == "bool":
            lowered = raw.lower()
            if lowered in ("true", "1", "yes"):
                return True
            if lowered in ("false", "0", "no"):
                return False
            raise ValueError
    except (InvalidOperation, ValueError):
        if kind == "bool":
            raise ValidationFailed(f"{key} must be true or false")
        raise ValidationFailed(f"{key} must be a non-negative {'whole number' if kind == 'int' else 'number'}")
    return raw


class SettingsService:
    def __init__(self, session: Session):
        self.session = session

    def seed_defaults(self) -> None:
        existing = {s.key for s in self.session.query(Setting.key)}
        for key, (_, default, _) in SPEC.items():
            if key not in existing:
                self.session.add(Setting(key=key, value=default))
        self.session.flush()

    def _raw(self) -> dict[str, str]:
        return {s.key: s.value for s in self.session.query(Setting)}

    def snapshot(self) -> SettingsSnapshot:
        raw = self._raw()
        vals = {key: _parse(key, raw.get(key, spec[1])) for key, spec in SPEC.items()}
        return SettingsSnapshot(
            company_name=vals["company_name"],
            currency=vals["currency"],
            support_email=vals["support_email"],
            sales_email=vals["sales_email"],
            sla_response_hours=int(vals["sla_response_hours"]),
            ai_auto_triage=bool(vals["ai_auto_triage"]),
            knowledge_base=vals["knowledge_base"],
            reviewer_email=vals["reviewer_email"],
            reviewer_whatsapp=vals["reviewer_whatsapp"],
        )

    def list_items(self) -> list[dict]:
        raw = self._raw()
        return [
            {"key": key, "value": raw.get(key, default), "type": kind, "description": desc}
            for key, (kind, default, desc) in SPEC.items()
        ]

    def update(self, changes: dict[str, str]) -> SettingsSnapshot:
        unknown = [k for k in changes if k not in SPEC]
        if unknown:
            raise ValidationFailed(f"Unknown setting: {', '.join(unknown)}")
        for key, value in changes.items():
            parsed = _parse(key, value)
            row = self.session.get(Setting, key)
            normalized = (
                str(parsed).lower()
                if isinstance(parsed, bool)
                else str(parsed).strip()
            )
            if row:
                row.value = normalized
            else:
                self.session.add(Setting(key=key, value=normalized))
        self.session.flush()
        return self.snapshot()
