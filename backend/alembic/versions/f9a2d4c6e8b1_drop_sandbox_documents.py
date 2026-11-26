"""drop sandbox_documents (Sandbox is a static page again)

Revision ID: f9a2d4c6e8b1
Revises: e7b3c5a9d1f4
Create Date: 2026-11-26 19:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'f9a2d4c6e8b1'
down_revision: Union[str, None] = 'e7b3c5a9d1f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_table('sandbox_documents')


def downgrade() -> None:
    op.create_table(
        'sandbox_documents',
        sa.Column('key', sa.String(length=100), nullable=False),
        sa.Column('content', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_by_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('key'),
    )
