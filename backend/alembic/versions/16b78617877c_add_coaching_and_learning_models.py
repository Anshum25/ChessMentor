"""Add coaching and learning engine models

Revision ID: 16b78617877c
Revises: 16b78617877b
Create Date: 2026-07-13 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '16b78617877c'
down_revision: Union[str, None] = '16b78617877b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- moves table ---
    op.add_column('moves', sa.Column('time_taken_ms', sa.Integer(), nullable=True))

    # --- coaching_messages table ---
    op.create_table('coaching_messages',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('game_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('role', sa.String(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('context_move_number', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['game_id'], ['games.id'], ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_coaching_messages_game_id'), 'coaching_messages', ['game_id'], unique=False)
    op.create_index(op.f('ix_coaching_messages_id'), 'coaching_messages', ['id'], unique=False)
    op.create_index(op.f('ix_coaching_messages_user_id'), 'coaching_messages', ['user_id'], unique=False)

    # --- learning_profiles table ---
    op.create_table('learning_profiles',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('games_analyzed', sa.Integer(), nullable=False),
        sa.Column('opening_accuracy', sa.Float(), nullable=False),
        sa.Column('middlegame_accuracy', sa.Float(), nullable=False),
        sa.Column('endgame_accuracy', sa.Float(), nullable=False),
        sa.Column('tactics_stats', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('strengths', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('weaknesses', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('learning_streak', sa.Integer(), nullable=False),
        sa.Column('estimated_rating', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )
    op.create_index(op.f('ix_learning_profiles_id'), 'learning_profiles', ['id'], unique=False)

    # --- missions table ---

    op.create_table('missions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('learning_profile_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('description', sa.String(), nullable=False),
        sa.Column('type', sa.String(), nullable=False),
        sa.Column('status', sa.String(), nullable=False),
        sa.Column('target_value', sa.Integer(), nullable=False),
        sa.Column('current_value', sa.Integer(), nullable=False),
        sa.Column('metric_key', sa.String(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['learning_profile_id'], ['learning_profiles.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_missions_id'), 'missions', ['id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_missions_id'), table_name='missions')
    op.drop_table('missions')

    op.drop_index(op.f('ix_learning_profiles_id'), table_name='learning_profiles')
    op.drop_table('learning_profiles')

    op.drop_index(op.f('ix_coaching_messages_user_id'), table_name='coaching_messages')
    op.drop_index(op.f('ix_coaching_messages_id'), table_name='coaching_messages')
    op.drop_index(op.f('ix_coaching_messages_game_id'), table_name='coaching_messages')
    op.drop_table('coaching_messages')

    op.drop_column('moves', 'time_taken_ms')
