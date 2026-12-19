"""marketing and campaign attribution schema

Revision ID: 0003
Revises: 0002
"""
import sqlalchemy as sa
from alembic import op
import app.shared.db_types


revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create campaigns table
    op.create_table(
        'campaigns',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=150), nullable=False),
        sa.Column('code', sa.String(length=64), nullable=False),
        sa.Column('type', sa.String(length=32), nullable=False),
        sa.Column('status', sa.String(length=24), nullable=False),
        sa.Column('budget', sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column('actual_cost', sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column('expected_revenue', sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column('start_date', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('end_date', app.shared.db_types.UtcDateTime(timezone=True), nullable=True),
        sa.Column('utm_source', sa.String(length=64), nullable=True),
        sa.Column('utm_medium', sa.String(length=64), nullable=True),
        sa.Column('utm_campaign', sa.String(length=64), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column('updated_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_campaigns_code'), 'campaigns', ['code'], unique=True)
    op.create_index(op.f('ix_campaigns_status'), 'campaigns', ['status'], unique=False)
    op.create_index(op.f('ix_campaigns_utm_campaign'), 'campaigns', ['utm_campaign'], unique=False)
    op.create_index(op.f('ix_campaigns_utm_source'), 'campaigns', ['utm_source'], unique=False)
    op.create_index('ix_campaigns_status_type', 'campaigns', ['status', 'type'], unique=False)

    # Create audience_segments table
    op.create_table(
        'audience_segments',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('filter_criteria', sa.JSON(), nullable=False),
        sa.Column('member_count', sa.Integer(), nullable=False),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.Column('updated_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )

    # Add campaign and UTM columns to leads
    with op.batch_alter_table('leads') as batch_op:
        batch_op.add_column(sa.Column('campaign_id', sa.Uuid(), nullable=True))
        batch_op.add_column(sa.Column('utm_source', sa.String(length=64), nullable=True))
        batch_op.add_column(sa.Column('utm_medium', sa.String(length=64), nullable=True))
        batch_op.add_column(sa.Column('utm_campaign', sa.String(length=64), nullable=True))
        batch_op.create_foreign_key('fk_leads_campaign_id', 'campaigns', ['campaign_id'], ['id'])
        batch_op.create_index('ix_leads_campaign_id', ['campaign_id'], unique=False)

    # Add campaign_id column to deals
    with op.batch_alter_table('deals') as batch_op:
        batch_op.add_column(sa.Column('campaign_id', sa.Uuid(), nullable=True))
        batch_op.create_foreign_key('fk_deals_campaign_id', 'campaigns', ['campaign_id'], ['id'])
        batch_op.create_index('ix_deals_campaign_id', ['campaign_id'], unique=False)

    # Create campaign_members table
    op.create_table(
        'campaign_members',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('campaign_id', sa.Uuid(), nullable=False),
        sa.Column('lead_id', sa.Uuid(), nullable=True),
        sa.Column('contact_id', sa.Uuid(), nullable=True),
        sa.Column('deal_id', sa.Uuid(), nullable=True),
        sa.Column('status', sa.String(length=24), nullable=False),
        sa.Column('attributed_revenue', sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column('created_at', app.shared.db_types.UtcDateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['campaign_id'], ['campaigns.id']),
        sa.ForeignKeyConstraint(['contact_id'], ['contacts.id']),
        sa.ForeignKeyConstraint(['deal_id'], ['deals.id']),
        sa.ForeignKeyConstraint(['lead_id'], ['leads.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_camp_members_camp_contact', 'campaign_members', ['campaign_id', 'contact_id'], unique=False)
    op.create_index('ix_camp_members_camp_lead', 'campaign_members', ['campaign_id', 'lead_id'], unique=False)
    op.create_index(op.f('ix_campaign_members_campaign_id'), 'campaign_members', ['campaign_id'], unique=False)


def downgrade() -> None:
    op.drop_table('campaign_members')
    with op.batch_alter_table('deals') as batch_op:
        batch_op.drop_constraint('fk_deals_campaign_id', type_='foreignkey')
        batch_op.drop_index('ix_deals_campaign_id')
        batch_op.drop_column('campaign_id')
    with op.batch_alter_table('leads') as batch_op:
        batch_op.drop_constraint('fk_leads_campaign_id', type_='foreignkey')
        batch_op.drop_index('ix_leads_campaign_id')
        batch_op.drop_column('utm_campaign')
        batch_op.drop_column('utm_medium')
        batch_op.drop_column('utm_source')
        batch_op.drop_column('campaign_id')
    op.drop_table('audience_segments')
    op.drop_table('campaigns')
