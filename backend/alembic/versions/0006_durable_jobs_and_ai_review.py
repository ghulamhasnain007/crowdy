"""durable jobs and explicit AI review state

Revision ID: 0006_durable_jobs_and_ai_review
Revises: 0005_pipelines
"""
import sqlalchemy as sa
from alembic import op
import app.shared.db_types


revision = "0006_durable_jobs_and_ai_review"
down_revision = "0005_pipelines"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "background_jobs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=32), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=16), server_default="queued", nullable=False),
        sa.Column("attempts", sa.Integer(), server_default="0", nullable=False),
        sa.Column("max_attempts", sa.Integer(), nullable=False),
        sa.Column("available_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column("locked_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column("last_error", sa.Text(), nullable=True),
        sa.Column("created_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column("updated_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_background_jobs_status_available",
        "background_jobs",
        ["status", "available_at"],
        unique=False,
    )
    op.create_index(
        "ix_background_jobs_status_locked",
        "background_jobs",
        ["status", "locked_at"],
        unique=False,
    )

    op.add_column(
        "leads",
        sa.Column("ai_score_status", sa.String(length=16), server_default="legacy", nullable=False),
    )
    op.alter_column("leads", "ai_score_status", server_default="pending")
    op.add_column("leads", sa.Column("suggested_stage", sa.String(length=48), nullable=True))
    op.add_column(
        "leads",
        sa.Column("score_reviewed_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
    )
    op.add_column("leads", sa.Column("score_reviewed_by", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        "fk_leads_score_reviewed_by_users",
        "leads",
        "users",
        ["score_reviewed_by"],
        ["id"],
    )

    op.add_column(
        "queries",
        sa.Column("ai_triage_status", sa.String(length=16), server_default="legacy", nullable=False),
    )
    op.alter_column("queries", "ai_triage_status", server_default="pending")
    op.add_column("notifications", sa.Column("payload", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("notifications", "payload")
    op.drop_column("queries", "ai_triage_status")
    op.drop_constraint("fk_leads_score_reviewed_by_users", "leads", type_="foreignkey")
    op.drop_column("leads", "score_reviewed_by")
    op.drop_column("leads", "score_reviewed_at")
    op.drop_column("leads", "suggested_stage")
    op.drop_column("leads", "ai_score_status")
    op.drop_index("ix_background_jobs_status_locked", table_name="background_jobs")
    op.drop_index("ix_background_jobs_status_available", table_name="background_jobs")
    op.drop_table("background_jobs")
