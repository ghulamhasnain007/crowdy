from dataclasses import dataclass, field


@dataclass(frozen=True)
class QueryTriageResult:
    category: str
    priority: str
    sentiment: str
    summary: str
    detected_intent: str
    suggested_reply: str
    suggested_tags: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class LeadScoreResult:
    score: int
    score_grade: str  # hot, warm, cold
    rationale: str
    suggested_stage: str
    next_best_action: str
