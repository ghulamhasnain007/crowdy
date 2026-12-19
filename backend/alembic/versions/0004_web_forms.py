"""web_forms

Revision ID: 0004_web_forms
Revises: 88175a83c7da
"""
import sqlalchemy as sa
from alembic import op
import app.shared.db_types

revision = "0004_web_forms"
down_revision = "88175a83c7da"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if not inspector.has_table("web_forms"):
        op.create_table(
            "web_forms",
            sa.Column("id", sa.Uuid(), primary_key=True),
            sa.Column("name", sa.String(length=120), nullable=False),
            sa.Column("slug", sa.String(length=80), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("heading", sa.String(length=160), nullable=False, server_default="Connect with Our Team"),
            sa.Column("submit_label", sa.String(length=64), nullable=False, server_default="Submit Inquiry"),
            sa.Column(
                "success_message",
                sa.String(length=300),
                nullable=False,
                server_default="Thanks! Your inquiry has been received and our team will reach out shortly.",
            ),
            sa.Column("fields_config", sa.JSON(), nullable=False),
            sa.Column("include_styles", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column("ret_url", sa.String(length=500), nullable=True),
            sa.Column("campaign_id", sa.Uuid(), sa.ForeignKey("campaigns.id"), nullable=True),
            sa.Column("lead_source", sa.String(length=64), nullable=False, server_default="Web-to-Lead"),
            sa.Column("utm_source", sa.String(length=64), nullable=True),
            sa.Column("utm_medium", sa.String(length=64), nullable=True),
            sa.Column("utm_campaign", sa.String(length=64), nullable=True),
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column("submission_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
            sa.Column("updated_at", app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_web_forms_slug", "web_forms", ["slug"], unique=True)
        op.create_index("ix_web_forms_is_active", "web_forms", ["is_active"], unique=False)

    lead_cols = {c["name"] for c in inspector.get_columns("leads")}
    if "form_id" not in lead_cols:
        op.add_column("leads", sa.Column("form_id", sa.Uuid(), nullable=True))
        op.create_index("ix_leads_form_id", "leads", ["form_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_leads_form_id", table_name="leads")
    op.drop_column("leads", "form_id")
    op.drop_index("ix_web_forms_is_active", table_name="web_forms")
    op.drop_index("ix_web_forms_slug", table_name="web_forms")
    op.drop_table("web_forms")
