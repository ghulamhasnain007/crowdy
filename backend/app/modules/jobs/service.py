import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.jobs.models import BackgroundJob
from app.shared.db_types import utcnow


@dataclass(frozen=True)
class BackgroundJobView:
    id: uuid.UUID
    kind: str
    payload: dict
    attempts: int
    max_attempts: int

    @classmethod
    def from_model(cls, job: BackgroundJob) -> "BackgroundJobView":
        return cls(job.id, job.kind, dict(job.payload), job.attempts, job.max_attempts)


class JobsService:
    def __init__(self, session: Session):
        self.session = session

    def enqueue(
        self,
        kind: str,
        payload: dict,
        max_attempts: int,
        available_at: datetime | None = None,
    ) -> BackgroundJobView:
        job = BackgroundJob(
            kind=kind,
            payload=payload,
            max_attempts=max_attempts,
            available_at=available_at or utcnow(),
        )
        self.session.add(job)
        self.session.flush()
        return BackgroundJobView.from_model(job)

    def claim_ready(self, limit: int = 10) -> list[BackgroundJobView]:
        now = utcnow()
        jobs = self.session.scalars(
            select(BackgroundJob)
            .where(BackgroundJob.status == "queued", BackgroundJob.available_at <= now)
            .order_by(BackgroundJob.available_at, BackgroundJob.created_at)
            .with_for_update(skip_locked=True)
            .limit(limit)
        ).all()
        for job in jobs:
            job.status = "processing"
            job.attempts += 1
            job.locked_at = now
            job.updated_at = now
        self.session.flush()
        return [BackgroundJobView.from_model(job) for job in jobs]

    def recover_stale(self, stale_before: datetime) -> list[BackgroundJobView]:
        jobs = self.session.scalars(
            select(BackgroundJob)
            .where(
                BackgroundJob.status == "processing",
                BackgroundJob.locked_at < stale_before,
            )
            .with_for_update(skip_locked=True)
        ).all()
        exhausted: list[BackgroundJobView] = []
        now = utcnow()
        for job in jobs:
            job.locked_at = None
            job.updated_at = now
            if job.attempts >= job.max_attempts:
                job.status = "failed"
                exhausted.append(BackgroundJobView.from_model(job))
            else:
                job.status = "queued"
                job.available_at = now
                job.last_error = "Worker stopped before completing the job"
        self.session.flush()
        return exhausted

    def mark_succeeded(self, job_id: uuid.UUID) -> None:
        job = self.session.get(BackgroundJob, job_id)
        if not job:
            raise NotFound("Background job not found")
        job.status = "succeeded"
        job.locked_at = None
        job.last_error = None
        job.updated_at = utcnow()
        self.session.flush()

    def record_failure(
        self,
        job_id: uuid.UUID,
        error: str,
        retry_at: datetime,
    ) -> bool:
        job = self.session.get(BackgroundJob, job_id)
        if not job:
            raise NotFound("Background job not found")
        job.last_error = error[:500]
        job.locked_at = None
        job.updated_at = utcnow()
        if job.attempts >= job.max_attempts:
            job.status = "failed"
            self.session.flush()
            return False
        job.status = "queued"
        job.available_at = retry_at
        self.session.flush()
        return True
