from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.config import Config
from app.modules.activities.service import ActivitiesService
from app.modules.ai.ports import AIEngine
from app.modules.ai.service import AIService
from app.modules.audit.service import AuditService
from app.modules.auth.service import AuthService
from app.modules.contacts.service import ContactsService
from app.modules.deals.service import DealsService
from app.modules.documents.adapters.local import LocalStorage
from app.modules.documents.ports import FileStorage
from app.modules.documents.service import DocumentsService
from app.modules.leads.service import LeadsService
from app.modules.marketing.service import MarketingService
from app.modules.notifications.adapters.console import ConsoleEmail, ConsoleWhatsApp
from app.modules.notifications.ports import EmailSender, WhatsAppSender
from app.modules.notifications.service import NotificationsService
from app.modules.pipelines.service import PipelinesService
from app.modules.queries.service import QueriesService
from app.modules.settings.service import SettingsService


@dataclass
class Adapters:
    storage: FileStorage
    ai: AIEngine
    # email: EmailSender
    # whatsapp: WhatsAppSender


def build_adapters(cfg: Config) -> Adapters:
    if cfg.ai_provider == "gemini":
        from app.modules.ai.adapters.gemini import GeminiAIEngine

        ai: AIEngine = GeminiAIEngine(cfg.gemini_api_key, cfg.gemini_model)
    else:
        from app.modules.ai.adapters.fake import FakeAIEngine

        ai = FakeAIEngine()

    # if cfg.email_provider == "smtp":
    #     from app.modules.notifications.adapters.smtp import SmtpEmail

    #     email: EmailSender = SmtpEmail(cfg.smtp_host, cfg.smtp_port, cfg.smtp_user, cfg.smtp_password, cfg.smtp_from)
    # else:
    #     email = ConsoleEmail()

    # if cfg.whatsapp_provider == "twilio":
    #     from app.modules.notifications.adapters.twilio import TwilioWhatsApp

    #     whatsapp: WhatsAppSender = TwilioWhatsApp(
    #         cfg.twilio_account_sid, cfg.twilio_auth_token, cfg.twilio_whatsapp_from
    #     )
    # else:
    #     whatsapp = ConsoleWhatsApp()

    # return Adapters(LocalStorage(cfg.storage_dir), ai, email, whatsapp)
    return Adapters(LocalStorage(cfg.storage_dir), ai)


class Services:
    """One session, one instance of every module's public interface."""

    def __init__(self, session: Session, adapters: Adapters, cfg: Config):
        delays = tuple(float(x) for x in cfg.notify_retry_delays.split(",") if x.strip())
        self.session = session
        self.settings = SettingsService(session)
        self.contacts = ContactsService(session)
        self.queries = QueriesService(session)
        self.leads = LeadsService(session)
        self.deals = DealsService(session)
        self.pipelines = PipelinesService(session)
        self.marketing = MarketingService(session)
        self.activities = ActivitiesService(session)
        self.ai = AIService(adapters.ai)
        self.documents = DocumentsService(session, adapters.storage)
        # self.notifications = NotificationsService(session, adapters.email, adapters.whatsapp, delays)
        self.audit = AuditService(session)
        self.auth = AuthService(session, cfg.jwt_secret, cfg.jwt_minutes)

    def commit(self) -> None:
        self.session.commit()
