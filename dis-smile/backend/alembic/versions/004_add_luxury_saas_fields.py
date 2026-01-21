"""Add luxury SaaS fields

Revision ID: 004_add_luxury_saas_fields
Revises: 003_add_premium_saas_fields
Create Date: 2025-01-02 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import sqlite

# revision identifiers, used by Alembic.
revision = '004_add_luxury_saas_fields'
down_revision = '003_add_premium_saas_fields'
branch_labels = None
depends_on = None


def upgrade():
    """Add luxury SaaS fields to users table"""
    # Add new columns if they don't exist
    try:
        op.add_column('users', sa.Column('avatar_url', sa.Text(), nullable=True))
    except:
        pass  # Column might already exist
    
    try:
        op.add_column('users', sa.Column('tax_number', sa.String(50), nullable=True))
    except:
        pass
    
    try:
        op.add_column('users', sa.Column('company_name', sa.String(255), nullable=True))
    except:
        pass


def downgrade():
    """Remove luxury SaaS fields"""
    try:
        op.drop_column('users', 'company_name')
        op.drop_column('users', 'tax_number')
        op.drop_column('users', 'avatar_url')
    except:
        pass