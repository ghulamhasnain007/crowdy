import re
import uuid
from datetime import datetime
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import NotFound, ValidationFailed
from app.modules.pipelines.models import Pipeline, PipelineStage
from app.shared.db_types import to_uuid, utcnow


DEFAULT_STAGES = {
    "lead": [
        ("new", "New Prospects"),
        ("contacted", "Contacted"),
        ("qualified", "Sales Qualified"),
        ("proposal", "Proposal Sent"),
        ("won", "Closed Won"),
        ("lost", "Closed Lost"),
        ("unqualified", "Unqualified"),
    ],
    "deal": [
        ("discovery", "Discovery"),
        ("proposal", "Proposal"),
        ("negotiation", "Negotiation"),
        ("won", "Closed Won"),
        ("lost", "Closed Lost"),
    ],
}


@dataclass(frozen=True)
class PipelineStageView:
    key: str
    name: str
    position: int


@dataclass(frozen=True)
class PipelineView:
    id: uuid.UUID
    entity_type: str
    name: str
    is_default: bool
    stages: list[PipelineStageView]
    created_at: datetime
    updated_at: datetime


class PipelinesService:
    def __init__(self, session: Session):
        self.session = session

    def ensure_defaults(self) -> None:
        for entity_type, stages in DEFAULT_STAGES.items():
            row = self.session.scalar(
                select(Pipeline).where(
                    Pipeline.entity_type == entity_type,
                    Pipeline.is_default.is_(True),
                )
            )
            if row:
                continue
            row = Pipeline(
                entity_type=entity_type,
                name="Default",
                is_default=True,
            )
            self.session.add(row)
            self.session.flush()
            self.session.add_all(
                PipelineStage(pipeline_id=row.id, key=key, name=name, position=position)
                for position, (key, name) in enumerate(stages)
            )
        self.session.flush()

    def list_pipelines(self, entity_type: str) -> list[PipelineView]:
        self._validate_type(entity_type)
        self.ensure_defaults()
        rows = self.session.scalars(
            select(Pipeline)
            .where(Pipeline.entity_type == entity_type)
            .order_by(Pipeline.is_default.desc(), Pipeline.name)
        ).all()
        return [self._view(row) for row in rows]

    def get(self, pipeline_id: uuid.UUID | str) -> PipelineView:
        row = self.session.get(Pipeline, to_uuid(pipeline_id))
        if not row:
            raise NotFound("Pipeline not found")
        return self._view(row)

    def default_pipeline(self, entity_type: str) -> PipelineView:
        self._validate_type(entity_type)
        self.ensure_defaults()
        row = self.session.scalar(
            select(Pipeline).where(
                Pipeline.entity_type == entity_type,
                Pipeline.is_default.is_(True),
            )
        )
        if not row:
            raise NotFound("Default pipeline not found")
        return self._view(row)

    def create_pipeline(self, entity_type: str, name: str, stages: list[dict]) -> PipelineView:
        self._validate_type(entity_type)
        clean_name = name.strip()
        if not clean_name:
            raise ValidationFailed("Pipeline name is required")
        if not stages:
            raise ValidationFailed("Add at least one stage")
        self._validate_stages(stages)
        pipeline = Pipeline(entity_type=entity_type, name=clean_name, is_default=False)
        self.session.add(pipeline)
        self.session.flush()
        self._replace_stages(pipeline, stages)
        self.session.flush()
        return self._view(pipeline)

    def update_pipeline(self, pipeline_id: uuid.UUID | str, name: str, stages: list[dict]) -> PipelineView:
        pipeline = self.session.get(Pipeline, to_uuid(pipeline_id))
        if not pipeline:
            raise NotFound("Pipeline not found")
        clean_name = name.strip()
        if not clean_name:
            raise ValidationFailed("Pipeline name is required")
        if not stages:
            raise ValidationFailed("A pipeline must have at least one stage")
        self._validate_stages(stages)
        pipeline.name = clean_name
        pipeline.updated_at = utcnow()
        self._replace_stages(pipeline, stages)
        self.session.flush()
        return self._view(pipeline)

    def stage_exists(self, pipeline_id: uuid.UUID | str, stage_key: str) -> bool:
        return self.session.scalar(
            select(PipelineStage.id).where(
                PipelineStage.pipeline_id == to_uuid(pipeline_id),
                PipelineStage.key == stage_key,
            )
        ) is not None

    def first_stage_key(self, pipeline_id: uuid.UUID | str) -> str:
        stage = self.session.scalar(
            select(PipelineStage)
            .where(PipelineStage.pipeline_id == to_uuid(pipeline_id))
            .order_by(PipelineStage.position, PipelineStage.id)
        )
        if not stage:
            raise ValidationFailed("Pipeline has no stages configured")
        return stage.key

    def stage_labels_map(self, pipeline_id: uuid.UUID | str) -> dict[str, str]:
        rows = self.session.scalars(
            select(PipelineStage).where(PipelineStage.pipeline_id == to_uuid(pipeline_id))
        ).all()
        return {row.key: row.name for row in rows}

    def delete_pipeline(self, pipeline_id: uuid.UUID | str) -> None:
        pipeline = self.session.get(Pipeline, to_uuid(pipeline_id))
        if not pipeline:
            raise NotFound("Pipeline not found")
        if pipeline.is_default:
            raise ValidationFailed("The default pipeline cannot be deleted")
        self.session.delete(pipeline)
        self.session.flush()

    @staticmethod
    def _validate_type(entity_type: str) -> None:
        if entity_type not in DEFAULT_STAGES:
            raise ValidationFailed("Pipeline type must be lead or deal")

    @staticmethod
    def _validate_stages(stages: list[dict]) -> None:
        keys: set[str] = set()
        for stage in stages:
            key = str(stage.get("key", "")).strip()
            name = str(stage.get("name", "")).strip()
            if not key or not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,47}", key):
                raise ValidationFailed("Each stage needs a valid stage key")
            if not name or len(name) > 80:
                raise ValidationFailed("Stage names must be between 1 and 80 characters")
            if key in keys:
                raise ValidationFailed("Stage keys must be unique within a pipeline")
            keys.add(key)

    def _replace_stages(self, pipeline: Pipeline, stages: list[dict]) -> None:
        existing = self.session.scalars(
            select(PipelineStage).where(PipelineStage.pipeline_id == pipeline.id)
        ).all()
        by_key = {row.key: row for row in existing}
        new_keys = {str(item["key"]).strip() for item in stages}
        for row in existing:
            if row.key not in new_keys:
                self.session.delete(row)
        for position, item in enumerate(stages):
            key = str(item["key"]).strip()
            name = str(item["name"]).strip()
            row = by_key.get(key)
            if row:
                row.name = name
                row.position = position
            else:
                self.session.add(
                    PipelineStage(
                        pipeline_id=pipeline.id,
                        key=key,
                        name=name,
                        position=position,
                    )
                )

    def _view(self, pipeline: Pipeline) -> PipelineView:
        stages = self.session.scalars(
            select(PipelineStage)
            .where(PipelineStage.pipeline_id == pipeline.id)
            .order_by(PipelineStage.position, PipelineStage.id)
        ).all()
        return PipelineView(
            id=pipeline.id,
            entity_type=pipeline.entity_type,
            name=pipeline.name,
            is_default=pipeline.is_default,
            stages=[PipelineStageView(row.key, row.name, row.position) for row in stages],
            created_at=pipeline.created_at,
            updated_at=pipeline.updated_at,
        )
