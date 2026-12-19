import json

from app.modules.ai.prompts import (
    LEAD_SCORE_PROMPT,
    REPLY_DRAFT_PROMPT,
    SUMMARIZE_PROMPT,
    TRIAGE_PROMPT,
)
from app.modules.ai.types import LeadScoreResult, QueryTriageResult
from app.shared.enums import LeadScoreGrade, LeadStage, QueryCategory, QueryPriority, Sentiment


class GeminiAIEngine:
    """Real Google Gemini Flash engine via google-genai SDK."""

    def __init__(self, api_key: str, model: str = "gemini-2.5-flash"):
        from google import genai

        self._genai = genai
        self._client = genai.Client(api_key=api_key)
        self._model = model

    def triage_query(
        self,
        subject: str,
        message: str,
        sender_name: str,
        knowledge_base: str,
    ) -> QueryTriageResult:
        from google.genai import types

        prompt = TRIAGE_PROMPT.format(
            knowledge_base=knowledge_base or "General business guidelines.",
            subject=subject,
            customer_name=sender_name,
            message=message,
        )
        try:
            resp = self._client.models.generate_content(
                model=self._model,
                contents=[prompt],
                config=types.GenerateContentConfig(temperature=0, response_mime_type="application/json"),
            )
            data = json.loads(resp.text)
            return QueryTriageResult(
                category=data.get("category", QueryCategory.GENERAL),
                priority=data.get("priority", QueryPriority.MEDIUM),
                sentiment=data.get("sentiment", Sentiment.NEUTRAL),
                summary=data.get("summary", subject),
                detected_intent=data.get("detected_intent", "Customer inquiry"),
                suggested_reply=data.get("suggested_reply", ""),
                suggested_tags=data.get("suggested_tags", []),
            )
        except Exception:
            # Fallback gracefully if external AI has connection issues
            return QueryTriageResult(
                category=QueryCategory.GENERAL,
                priority=QueryPriority.MEDIUM,
                sentiment=Sentiment.NEUTRAL,
                summary=subject,
                detected_intent="Customer inquiry",
                suggested_reply=f"Hello {sender_name}, thank you for contacting us regarding '{subject}'. We will assist you shortly.",
                suggested_tags=["general"],
            )

    def generate_reply_draft(
        self,
        subject: str,
        messages: list[dict],
        knowledge_base: str,
        customer_name: str,
    ) -> str:
        history_lines = [
            f"[{m.get('sender_type', 'user')}]: {m.get('body', '')}"
            for m in messages
        ]
        history = "\n".join(history_lines)
        prompt = REPLY_DRAFT_PROMPT.format(
            knowledge_base=knowledge_base or "Standard customer service guidelines.",
            conversation_history=history,
            customer_name=customer_name,
            subject=subject,
        )
        try:
            resp = self._client.models.generate_content(
                model=self._model,
                contents=[prompt],
            )
            return resp.text.strip()
        except Exception as exc:
            return f"Hello {customer_name},\n\nThank you for reaching out regarding '{subject}'. Our team is reviewing the details and will follow up with you shortly."

    def score_lead(
        self,
        title: str,
        source: str,
        notes: str | None,
        estimated_value: str | None,
        contact_info: dict,
    ) -> LeadScoreResult:
        from google.genai import types

        prompt = LEAD_SCORE_PROMPT.format(
            title=title,
            source=source,
            estimated_value=estimated_value or "Not specified",
            notes=notes or "None provided",
            name=f"{contact_info.get('first_name', '')} {contact_info.get('last_name', '')}".strip(),
            email=contact_info.get("email", ""),
            phone=contact_info.get("phone", ""),
            company=contact_info.get("company_name", "None"),
            job_title=contact_info.get("job_title", "None"),
        )
        try:
            resp = self._client.models.generate_content(
                model=self._model,
                contents=[prompt],
                config=types.GenerateContentConfig(temperature=0, response_mime_type="application/json"),
            )
            data = json.loads(resp.text)
            return LeadScoreResult(
                score=int(data.get("score", 50)),
                score_grade=data.get("score_grade", LeadScoreGrade.WARM),
                rationale=data.get("rationale", "Standard evaluation"),
                suggested_stage=data.get("suggested_stage", LeadStage.CONTACTED),
                next_best_action=data.get("next_best_action", "Reach out via email or phone."),
            )
        except Exception:
            return LeadScoreResult(
                score=60,
                score_grade=LeadScoreGrade.WARM,
                rationale="Lead created via inbound form.",
                suggested_stage=LeadStage.NEW,
                next_best_action="Follow up with the customer.",
            )

    def summarize_thread(self, messages: list[dict]) -> str:
        history_lines = [
            f"[{m.get('sender_type', 'user')}]: {m.get('body', '')}"
            for m in messages
        ]
        history = "\n".join(history_lines)
        prompt = SUMMARIZE_PROMPT.format(conversation_history=history)
        try:
            resp = self._client.models.generate_content(
                model=self._model,
                contents=[prompt],
            )
            return resp.text.strip()
        except Exception:
            return "• Active customer conversation thread."
