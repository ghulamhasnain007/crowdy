from app.modules.ai.ports import AIEngine
from app.modules.ai.types import LeadScoreResult, QueryTriageResult


class AIService:
    def __init__(self, engine: AIEngine):
        self.engine = engine

    def triage_query(
        self,
        subject: str,
        message: str,
        sender_name: str,
        knowledge_base: str,
    ) -> QueryTriageResult:
        return self.engine.triage_query(
            subject=subject,
            message=message,
            sender_name=sender_name,
            knowledge_base=knowledge_base,
        )

    def generate_reply_draft(
        self,
        subject: str,
        messages: list[dict],
        knowledge_base: str,
        customer_name: str,
    ) -> str:
        return self.engine.generate_reply_draft(
            subject=subject,
            messages=messages,
            knowledge_base=knowledge_base,
            customer_name=customer_name,
        )

    def score_lead(
        self,
        title: str,
        source: str,
        notes: str | None,
        estimated_value: str | None,
        contact_info: dict,
    ) -> LeadScoreResult:
        return self.engine.score_lead(
            title=title,
            source=source,
            notes=notes,
            estimated_value=estimated_value,
            contact_info=contact_info,
        )

    def summarize_thread(self, messages: list[dict]) -> str:
        return self.engine.summarize_thread(messages=messages)
