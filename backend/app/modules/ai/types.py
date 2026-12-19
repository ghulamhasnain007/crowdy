from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.shared.enums import LeadScoreGrade, LeadStage, QueryCategory, QueryPriority, Sentiment


class QueryTriageResult(BaseModel):
    model_config = ConfigDict(extra="ignore")

    category: QueryCategory
    priority: QueryPriority
    sentiment: Sentiment
    summary: str
    detected_intent: str
    suggested_reply: str
    suggested_tags: list[str]


class LeadScoreResult(BaseModel):
    model_config = ConfigDict(extra="ignore")

    score: int = Field(strict=True, ge=0, le=100)
    score_grade: LeadScoreGrade
    rationale: str
    suggested_stage: LeadStage
    next_best_action: str

    @model_validator(mode="after")
    def grade_matches_score(self):
        expected = (
            LeadScoreGrade.HOT if self.score >= 80
            else LeadScoreGrade.WARM if self.score >= 50
            else LeadScoreGrade.COLD
        )
        if self.score_grade != expected:
            raise ValueError("score_grade does not match score")
        return self
