"""crm schema

Revision ID: 0002
Revises: 0001
"""
import sqlalchemy as sa
from alembic import op
import app.shared.db_types


revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add CRM columns to contacts
    with op.batch_alter_table('contacts') as batch_op:
        batch_op.add_column(sa.Column('company_name', sa.String(length=100), nullable=True))
        batch_op.add_column(sa.Column('job_title', sa.String(length=100), nullable=True))
        batch_op.add_column(sa.Column('status', sa.String(length=24), server_default='active', nullable=False))
        batch_op.add_column(sa.Column('custom_fields', sa.JSON(), nullable=True))

    # Create queries table
    op.create_table(
        'queries',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('ticket_number', sa.String(length=32), nullable=False),
        sa.Column('contact_id', sa.Uuid(), nullable=False),
        sa.Column('assigned_agent_id', sa.Uuid(), nullable=True),
        sa.Column('subject', sa.String(length=255), nullable=False),
        sa.Column('category', sa.String(length=32), nullable=False),
        sa.Column('priority', sa.String(length=16), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('channel', sa.String(length=20), nullable=False),
        sa.Column('sentiment', sa.String(length=16), nullable=True),
        sa.Column('ai_metadata', sa.JSON(), nullable=True),
        sa.Column('ai_suggested_reply', sa.Text(), nullable=True),
        sa.Column('first_response_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('sla_due_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column('updated_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['assigned_agent_id'], ['users.id']),
        sa.ForeignKeyConstraint(['contact_id'], ['contacts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_queries_ticket_number'), 'queries', ['ticket_number'], unique=True)
    op.create_index(op.f('ix_queries_status'), 'queries', ['status'], unique=False)
    op.create_index('ix_queries_status_priority', 'queries', ['status', 'priority'], unique=False)
    op.create_index('ix_queries_contact_created', 'queries', ['contact_id', 'created_at'], unique=False)

    # Create query_messages table
    op.create_table(
        'query_messages',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('query_id', sa.Uuid(), nullable=False),
        sa.Column('sender_user_id', sa.Uuid(), nullable=True),
        sa.Column('sender_type', sa.String(length=16), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('channel', sa.String(length=20), nullable=False),
        sa.Column('is_internal_note', sa.Boolean(), nullable=False),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['query_id'], ['queries.id']),
        sa.ForeignKeyConstraint(['sender_user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_query_messages_query_created', 'query_messages', ['query_id', 'created_at'], unique=False)

    # Create leads table
    op.create_table(
        'leads',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('lead_number', sa.String(length=32), nullable=False),
        sa.Column('contact_id', sa.Uuid(), nullable=False),
        sa.Column('assigned_agent_id', sa.Uuid(), nullable=True),
        sa.Column('title', sa.String(length=150), nullable=False),
        sa.Column('source', sa.String(length=32), nullable=False),
        sa.Column('stage', sa.String(length=24), nullable=False),
        sa.Column('ai_score', sa.Integer(), nullable=False),
        sa.Column('score_grade', sa.String(length=16), nullable=False),
        sa.Column('score_rationale', sa.Text(), nullable=True),
        sa.Column('estimated_value', sa.Numeric(precision=14, scale=2), nullable=True),
        sa.Column('currency', sa.String(length=8), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('next_follow_up_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column('updated_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['assigned_agent_id'], ['users.id']),
        sa.ForeignKeyConstraint(['contact_id'], ['contacts.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_leads_lead_number'), 'leads', ['lead_number'], unique=True)
    op.create_index(op.f('ix_leads_stage'), 'leads', ['stage'], unique=False)
    op.create_index('ix_leads_stage_score', 'leads', ['stage', 'ai_score'], unique=False)
    op.create_index('ix_leads_contact_created', 'leads', ['contact_id', 'created_at'], unique=False)

    # Create activities table
    op.create_table(
        'activities',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('contact_id', sa.Uuid(), nullable=False),
        sa.Column('lead_id', sa.Uuid(), nullable=True),
        sa.Column('query_id', sa.Uuid(), nullable=True),
        sa.Column('deal_id', sa.Uuid(), nullable=True),
        sa.Column('author_user_id', sa.Uuid(), nullable=True),
        sa.Column('type', sa.String(length=24), nullable=False),
        sa.Column('summary', sa.String(length=255), nullable=False),
        sa.Column('detail', sa.Text(), nullable=True),
        sa.Column('due_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('is_completed', sa.Boolean(), nullable=False),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['author_user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['contact_id'], ['contacts.id']),
        sa.ForeignKeyConstraint(['deal_id'], ['deals.id']),
        sa.ForeignKeyConstraint(['lead_id'], ['leads.id']),
        sa.ForeignKeyConstraint(['query_id'], ['queries.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_activities_contact_created', 'activities', ['contact_id', 'created_at'], unique=False)
    op.create_index('ix_activities_lead_created', 'activities', ['lead_id', 'created_at'], unique=False)
    op.create_index('ix_activities_query_created', 'activities', ['query_id', 'created_at'], unique=False)

    # Update notifications table with query_id, lead_id
    with op.batch_alter_table('notifications') as batch_op:
        batch_op.add_column(sa.Column('query_id', sa.Uuid(), nullable=True))
        batch_op.add_column(sa.Column('lead_id', sa.Uuid(), nullable=True))
        batch_op.alter_column('deal_id', existing_type=sa.Uuid(), nullable=True)
        batch_op.create_foreign_key('fk_notifications_query_id', 'queries', ['query_id'], ['id'])
        batch_op.create_foreign_key('fk_notifications_lead_id', 'leads', ['lead_id'], ['id'])


def downgrade() -> None:
    op.drop_table('activities')
    op.drop_table('leads')
    op.drop_table('query_messages')
    op.drop_table('queries')
