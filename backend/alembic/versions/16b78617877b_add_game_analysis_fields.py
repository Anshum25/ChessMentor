# Mako script.mako for alembic
"""Add game analysis fields

Revision ID: 16b78617877b
Revises: 8a63e5e3f965
Create Date: 2026-07-11 18:39:29.165088

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '16b78617877b'
down_revision: Union[str, None] = '8a63e5e3f965'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- games table ---
    op.execute("CREATE TYPE analysisstatus AS ENUM ('NONE', 'ANALYZING', 'COMPLETED', 'FAILED')")
    op.add_column('games', sa.Column('analysis_status', sa.Enum('NONE', 'ANALYZING', 'COMPLETED', 'FAILED', name='analysisstatus'), nullable=False, server_default='NONE'))
    op.add_column('games', sa.Column('accuracy_white', sa.Float(), nullable=True))
    op.add_column('games', sa.Column('accuracy_black', sa.Float(), nullable=True))
    op.add_column('games', sa.Column('acpl_white', sa.Float(), nullable=True))
    op.add_column('games', sa.Column('acpl_black', sa.Float(), nullable=True))
    op.add_column('games', sa.Column('opening_name', sa.String(), nullable=True))

    # --- moves table ---
    op.add_column('moves', sa.Column('evaluation', sa.Integer(), nullable=True))
    op.add_column('moves', sa.Column('best_move', sa.String(), nullable=True))
    op.add_column('moves', sa.Column('principal_variation', sa.String(), nullable=True))
    op.add_column('moves', sa.Column('search_depth', sa.Integer(), nullable=True))
    op.add_column('moves', sa.Column('centipawn_loss', sa.Integer(), nullable=True))
    op.add_column('moves', sa.Column('classification', sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column('moves', 'classification')
    op.drop_column('moves', 'centipawn_loss')
    op.drop_column('moves', 'search_depth')
    op.drop_column('moves', 'principal_variation')
    op.drop_column('moves', 'best_move')
    op.drop_column('moves', 'evaluation')

    op.drop_column('games', 'opening_name')
    op.drop_column('games', 'acpl_black')
    op.drop_column('games', 'acpl_white')
    op.drop_column('games', 'accuracy_black')
    op.drop_column('games', 'accuracy_white')
    op.drop_column('games', 'analysis_status')
    op.execute("DROP TYPE analysisstatus")

