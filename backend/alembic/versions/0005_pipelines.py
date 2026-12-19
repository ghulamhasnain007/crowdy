"""configurable lead and deal pipelines

Revision ID: 0005_pipelines
Revises: 0004_web_forms
"""
import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from alembic import op

import app.shared.db_types

revision = "0005_pipelines"
down_revision = "0004_web_forms"
branch_labels = None
depends_on = None

LEAD_PIPELINE_ID = uuid.UUID("11111111-1111-4111-8111-111111111111")
DEAL_PIPELINE_ID = uuid.UUID("22222222-2222-4222-8222-222222222222")

LEAD_STAGES = [
    ("new", "New Prospects"),
    ("contacted", "Contacted"),
    ("qualified", "Sales Qualified"),
    ("proposal", "Proposal Sent"),
    ("won", "Closed Won"),
    ("lost", "Closed Lost"),
    ("unqualified", "Unqualified"),
]
DEAL_STAGES = [
    ("discovery", "Discovery"),
    ("proposal", "Proposal"),
    ("negotiation", "Negotiation"),
    ("won", "Closed Won"),
    ("lost", "Closed Lost"),
]


def upgrade() -> None:
    op.create_table(
        "pipelines",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("entity_type", sa.String(length=16), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("is_default", sa.Boolean(), nullable=False),
        sa.Column("created_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column("updated_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_pipelines_entity_type", "pipelines", ["entity_type"], unique=False)
    op.create_index("ix_pipelines_type_default", "pipelines", ["entity_type", "is_default"], unique=False)
    op.create_table(
        "pipeline_stages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("pipeline_id", sa.Uuid(), nullable=False),
        sa.Column("key", sa.String(length=48), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["pipeline_id"], ["pipelines.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("pipeline_id", "key", name="uq_pipeline_stages_pipeline_key"),
    )
    op.create_index(
        "ix_pipeline_stages_pipeline_position",
        "pipeline_stages",
        ["pipeline_id", "position"],
        unique=False,
    )

    now = datetime.now(timezone.utc)
    pipeline_table = sa.table(
        "pipelines",
        sa.column("id", sa.Uuid()),
        sa.column("entity_type", sa.String()),
        sa.column("name", sa.String()),
        sa.column("is_default", sa.Boolean()),
        sa.column("created_at", app.shared.db_types.UtcDateTime(timezone=True)),
        sa.column("updated_at", app.shared.db_types.UtcDateTime(timezone=True)),
    )
    op.bulk_insert(
        pipeline_table,
        [
            {
                "id": LEAD_PIPELINE_ID,
                "entity_type": "lead",
                "name": "Default",
                "is_default": True,
                "created_at": now,
                "updated_at": now,
            },
            {
                "id": DEAL_PIPELINE_ID,
                "entity_type": "deal",
                "name": "Default",
                "is_default": True,
                "created_at": now,
                "updated_at": now,
            },
        ],
    )
    stage_table = sa.table(
        "pipeline_stages",
        sa.column("id", sa.Uuid()),
        sa.column("pipeline_id", sa.Uuid()),
        sa.column("key", sa.String()),
        sa.column("name", sa.String()),
        sa.column("position", sa.Integer()),
    )
    op.bulk_insert(
        stage_table,
        [
            {
                "id": uuid.uuid4(),
                "pipeline_id": pipeline_id,
                "key": key,
                "name": name,
                "position": position,
            }
            for pipeline_id, stages in (
                (LEAD_PIPELINE_ID, LEAD_STAGES),
                (DEAL_PIPELINE_ID, DEAL_STAGES),
            )
            for position, (key, name) in enumerate(stages)
        ],
    )

    op.add_column("leads", sa.Column("pipeline_id", sa.Uuid(), nullable=True))
    op.add_column("deals", sa.Column("pipeline_id", sa.Uuid(), nullable=True))
    leads = sa.table("leads", sa.column("pipeline_id", sa.Uuid()))
    deals = sa.table("deals", sa.column("pipeline_id", sa.Uuid()))
    op.execute(leads.update().values(pipeline_id=LEAD_PIPELINE_ID))
    op.execute(deals.update().values(pipeline_id=DEAL_PIPELINE_ID))
    with op.batch_alter_table("leads") as batch:
        batch.alter_column("stage", existing_type=sa.String(length=24), type_=sa.String(length=48))
        batch.alter_column("pipeline_id", existing_type=sa.Uuid(), nullable=False)
        batch.create_foreign_key("fk_leads_pipeline_id", "pipelines", ["pipeline_id"], ["id"])
        batch.create_index("ix_leads_pipeline_id", ["pipeline_id"], unique=False)
    with op.batch_alter_table("deals") as batch:
        batch.alter_column("stage", existing_type=sa.String(length=24), type_=sa.String(length=48))
        batch.alter_column("pipeline_id", existing_type=sa.Uuid(), nullable=False)
        batch.create_foreign_key("fk_deals_pipeline_id", "pipelines", ["pipeline_id"], ["id"])
        batch.create_index("ix_deals_pipeline_id", ["pipeline_id"], unique=False)


def downgrade() -> None:
    with op.batch_alter_table("deals") as batch:
        batch.drop_index("ix_deals_pipeline_id")
        batch.drop_constraint("fk_deals_pipeline_id", type_="foreignkey")
        batch.drop_column("pipeline_id")
    with op.batch_alter_table("leads") as batch:
        batch.drop_index("ix_leads_pipeline_id")
        batch.drop_constraint("fk_leads_pipeline_id", type_="foreignkey")
        batch.drop_column("pipeline_id")
    op.drop_index("ix_pipeline_stages_pipeline_position", table_name="pipeline_stages")
    op.drop_table("pipeline_stages")
    op.drop_index("ix_pipelines_type_default", table_name="pipelines")
    op.drop_index("ix_pipelines_entity_type", table_name="pipelines")
    op.drop_table("pipelines")
