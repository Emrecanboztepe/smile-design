"""Add Premium SaaS fields to User table

Revision ID: 003_add_premium_saas_fields
Revises: 002_add_purchase_attempts_table
Create Date: 2024-12-29 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '003_add_premium_saas_fields'
down_revision = '002'
branch_labels = None
depends_on = None


def upgrade():
    """Add Premium SaaS fields to users table"""
    # Add new columns to users table
    op.add_column('users', sa.Column('account_type', sa.String(20), nullable=False, server_default='individual'))
    op.add_column('users', sa.Column('phone', sa.String(20), nullable=True))
    op.add_column('users', sa.Column('tax_number', sa.String(50), nullable=True))
    op.add_column('users', sa.Column('company_name', sa.String(255), nullable=True))


def downgrade():
    """Remove Premium SaaS fields from users table"""
    # Remove columns from users table
    op.drop_column('users', 'company_name')
    op.drop_column('users', 'tax_number')
    op.drop_column('users', 'phone')
    op.drop_column('users', 'account_type')