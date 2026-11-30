"""set default role to 'user'

Revision ID: b1c2d3e4f5a6
Revises: 98ddc5a303aa
Create Date: 2026-11-30 12:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b1c2d3e4f5a6'
down_revision: Union[str, Sequence[str], None] = '98ddc5a303aa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # משתמשים ישנים עם התפקיד הישן 'developer' הופכים ל-'user'
    op.execute("UPDATE users SET role = 'user' WHERE role = 'developer'")
    # ברירת המחדל לתפקיד בטבלה: 'user'
    op.alter_column('users', 'role', existing_type=sa.String(), server_default='user')


def downgrade() -> None:
    op.alter_column('users', 'role', existing_type=sa.String(), server_default='developer')
    op.execute("UPDATE users SET role = 'developer' WHERE role = 'user'")
