from typing import Protocol

from app.modules.ai.types import LeadScoreResult, QueryTriageResult


class AIEngine(Protocol):
    def triage_query(
        self,
        subject: str,
        message: str,
        sender_name: str,
        knowledge_base: str,
    ) -> QueryTriageResult: ...

    def generate_reply_draft(
        self,
        subject: str,
        messages: list[dict],
        knowledge_base: str,
        customer_name: str,
    ) -> str: ...

    def score_lead(
        self,
        title: str,
        source: str,
        notes: str | None,
        estimated_value: str | None,
        contact_info: dict,
    ) -> LeadScoreResult: ...

    def summarize_thread(self, messages: list[dict]) -> str: ...
