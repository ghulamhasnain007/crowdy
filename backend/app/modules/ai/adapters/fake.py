from app.modules.ai.types import LeadScoreResult, QueryTriageResult
from app.shared.enums import LeadScoreGrade, LeadStage, QueryCategory, QueryPriority, Sentiment


class FakeAIEngine:
    """Deterministic, keyless AI adapter for unit tests and local dev."""

    def triage_query(
        self,
        subject: str,
        message: str,
        sender_name: str,
        knowledge_base: str,
    ) -> QueryTriageResult:
        text = f"{subject} {message}".lower()
        category = QueryCategory.GENERAL
        priority = QueryPriority.MEDIUM
        sentiment = Sentiment.NEUTRAL

        if any(w in text for w in ("urgent", "asap", "emergency", "broken", "critical")):
            priority = QueryPriority.URGENT
            sentiment = Sentiment.URGENT
        elif any(w in text for w in ("price", "cost", "quote", "pricing", "discount")):
            category = QueryCategory.PRICING
            priority = QueryPriority.HIGH
        elif any(w in text for w in ("bug", "error", "fail", "issue", "technical")):
            category = QueryCategory.TECHNICAL
            priority = QueryPriority.HIGH
        elif any(w in text for w in ("buy", "demo", "purchase", "enterprise", "sales")):
            category = QueryCategory.SALES
            priority = QueryPriority.HIGH
        elif any(w in text for w in ("angry", "unacceptable", "refund", "complaint", "terrible")):
            category = QueryCategory.COMPLAINT
            priority = QueryPriority.HIGH
            sentiment = Sentiment.NEGATIVE
        elif any(w in text for w in ("invoice", "bill", "payment", "card")):
            category = QueryCategory.BILLING

        reply = (
            f"Hello {sender_name},\n\n"
            f"Thank you for contacting us regarding '{subject}'. "
            f"We have received your message and our team is looking into this. "
            f"We will follow up with you shortly.\n\nBest regards,\nCustomer Support Team"
        )

        return QueryTriageResult(
            category=category,
            priority=priority,
            sentiment=sentiment,
            summary=f"Inquiry from {sender_name}: {subject[:50]}",
            detected_intent=f"Intent: {category.value.title()} request",
            suggested_reply=reply,
            suggested_tags=[category.value, priority.value],
        )

    def generate_reply_draft(
        self,
        subject: str,
        messages: list[dict],
        knowledge_base: str,
        customer_name: str,
    ) -> str:
        last_msg = messages[-1]["body"] if messages else ""
        return (
            f"Dear {customer_name},\n\n"
            f"Thank you for your patience regarding '{subject}'. In response to: \"{last_msg[:60]}...\", "
            f"we are pleased to assist you. Our support specialists have reviewed the case and will ensure "
            f"everything is resolved according to standard guidelines.\n\n"
            f"Please let us know if you need any additional assistance.\n\n"
            f"Best regards,\nSupport & Relationship Team"
        )

    def score_lead(
        self,
        title: str,
        source: str,
        notes: str | None,
        estimated_value: str | None,
        contact_info: dict,
    ) -> LeadScoreResult:
        score = 50
        text = f"{title} {notes or ''}".lower()
        company = contact_info.get("company_name") or ""
        email = contact_info.get("email") or ""

        if company:
            score += 15
        if "@" in email and not any(email.endswith(dom) for dom in ("gmail.com", "yahoo.com", "hotmail.com")):
            score += 15  # corporate domain
        if any(w in text for w in ("enterprise", "immediate", "ready", "decision", "high", "50+")):
            score += 15
        if estimated_value and float(estimated_value or 0) > 5000:
            score += 10

        score = min(score, 100)
        if score >= 80:
            grade = LeadScoreGrade.HOT
            stage = LeadStage.QUALIFIED
            action = "High intent enterprise prospect. Assign senior sales rep and book demo immediately."
            rationale = "Corporate domain with specified business requirements and high value potential."
        elif score >= 50:
            grade = LeadScoreGrade.WARM
            stage = LeadStage.CONTACTED
            action = "Follow up with introductory email and qualification questions."
            rationale = "Valid prospect details with good interest, requiring preliminary discovery."
        else:
            grade = LeadScoreGrade.COLD
            stage = LeadStage.NEW
            action = "Enroll in standard newsletter / nurturing sequence."
            rationale = "Limited business details provided; requires further qualification."

        return LeadScoreResult(
            score=score,
            score_grade=grade,
            rationale=rationale,
            suggested_stage=stage,
            next_best_action=action,
        )

    def summarize_thread(self, messages: list[dict]) -> str:
        count = len(messages)
        return (
            f"• Inquiry Thread: {count} message(s) exchanged.\n"
            f"• Current Status: Customer contacted team; awaiting agent next steps.\n"
            f"• Next Action: Review conversation and send drafted response."
        )
