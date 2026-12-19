import json
import logging

from pydantic import ValidationError

from app.errors import AIProviderUnavailable, AIResponseInvalid
from app.modules.ai.prompts import (
    LEAD_SCORE_PROMPT,
    REPLY_DRAFT_PROMPT,
    SUMMARIZE_PROMPT,
    TRIAGE_PROMPT,
)
from app.modules.ai.types import LeadScoreResult, QueryTriageResult

logger = logging.getLogger(__name__)


class GeminiAIEngine:
    """Real Google Gemini Flash engine via google-genai SDK."""

    def __init__(self, api_key: str, model: str = "gemini-2.5-flash"):
        from google import genai

        self._genai = genai
        self._client = genai.Client(api_key=api_key)
        self._model = model

    def _generate_text(self, prompt: str, *, json_mode: bool = False) -> str:
        from google.genai import types

        config = (
            types.GenerateContentConfig(
                temperature=0,
                response_mime_type="application/json",
            )
            if json_mode
            else None
        )
        try:
            response = self._client.models.generate_content(
                model=self._model,
                contents=[prompt],
                config=config,
            )
        except Exception as exc:
            logger.error("Gemini request failed (%s)", type(exc).__name__)
            raise AIProviderUnavailable("The AI service is temporarily unavailable") from exc
        if not response.text:
            raise AIResponseInvalid("The AI service returned an empty response")
        return response.text.strip()

    @staticmethod
    def _parse_json(text: str, result_type):
        try:
            data = json.loads(text)
            return result_type.model_validate(data)
        except (json.JSONDecodeError, TypeError, ValidationError) as exc:
            logger.warning("Gemini returned an invalid structured response (%s)", type(exc).__name__)
            raise AIResponseInvalid("The AI service returned an invalid response") from exc

    def triage_query(
        self,
        subject: str,
        message: str,
        sender_name: str,
        knowledge_base: str,
    ) -> QueryTriageResult:
        prompt = TRIAGE_PROMPT.format(
            knowledge_base=knowledge_base or "General business guidelines.",
            subject=subject,
            customer_name=sender_name,
            message=message,
        )
        return self._parse_json(self._generate_text(prompt, json_mode=True), QueryTriageResult)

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
        return self._generate_text(prompt)

    def score_lead(
        self,
        title: str,
        source: str,
        notes: str | None,
        estimated_value: str | None,
        contact_info: dict,
    ) -> LeadScoreResult:
        untrusted_notes = notes or "None provided"
        prompt = LEAD_SCORE_PROMPT.format(
            title=title,
            source=source,
            estimated_value=estimated_value or "Not specified",
            notes=untrusted_notes,
            name=f"{contact_info.get('first_name', '')} {contact_info.get('last_name', '')}".strip(),
            email=contact_info.get("email", ""),
            phone=contact_info.get("phone", ""),
            company=contact_info.get("company_name", "None"),
            job_title=contact_info.get("job_title", "None"),
        )
        return self._parse_json(self._generate_text(prompt, json_mode=True), LeadScoreResult)

    def summarize_thread(self, messages: list[dict]) -> str:
        history_lines = [
            f"[{m.get('sender_type', 'user')}]: {m.get('body', '')}"
            for m in messages
        ]
        history = "\n".join(history_lines)
        prompt = SUMMARIZE_PROMPT.format(conversation_history=history)
        return self._generate_text(prompt)
