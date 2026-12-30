"""add token_version, is_active, timestamps, and trip closet link

Revision ID: a90a873820f6
Revises: 
Create Date: 2026-12-28 11:30:49.525937

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a90a873820f6'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    with op.batch_alter_table('closet_items', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                'created_at',
                sa.DateTime(),
                server_default=sa.text('CURRENT_TIMESTAMP'),
                nullable=False,
            )
        )
        batch_op.create_index(batch_op.f('ix_closet_items_user_id'), ['user_id'], unique=False)

    with op.batch_alter_table('outfits', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                'created_at',
                sa.DateTime(),
                server_default=sa.text('CURRENT_TIMESTAMP'),
                nullable=False,
            )
        )
        batch_op.create_index(batch_op.f('ix_outfits_user_id'), ['user_id'], unique=False)

    with op.batch_alter_table('timeline_logs', schema=None) as batch_op:
        batch_op.alter_column(
            'created_at',
            existing_type=sa.DATETIME(),
            server_default=sa.text('CURRENT_TIMESTAMP'),
            nullable=False,
        )
        batch_op.create_index(batch_op.f('ix_timeline_logs_user_id'), ['user_id'], unique=False)

    with op.batch_alter_table('trip_items', schema=None) as batch_op:
        batch_op.add_column(sa.Column('closet_item_id', sa.Integer(), nullable=True))
        batch_op.alter_column(
            'packed',
            existing_type=sa.BOOLEAN(),
            server_default=sa.text('0'),
            nullable=False,
        )
        batch_op.create_index(batch_op.f('ix_trip_items_closet_item_id'), ['closet_item_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_trip_items_trip_id'), ['trip_id'], unique=False)

    with op.batch_alter_table('trips', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                'created_at',
                sa.DateTime(),
                server_default=sa.text('CURRENT_TIMESTAMP'),
                nullable=False,
            )
        )
        batch_op.create_index(batch_op.f('ix_trips_user_id'), ['user_id'], unique=False)

    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('token_version', sa.Integer(), server_default=sa.text('0'), nullable=False)
        )
        batch_op.add_column(
            sa.Column('is_active', sa.Boolean(), server_default=sa.text('1'), nullable=False)
        )
        batch_op.alter_column(
            'created_at',
            existing_type=sa.DATETIME(),
            server_default=sa.text('CURRENT_TIMESTAMP'),
            nullable=False,
        )


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.alter_column(
            'created_at',
            existing_type=sa.DATETIME(),
            nullable=True,
        )
        batch_op.drop_column('is_active')
        batch_op.drop_column('token_version')

    with op.batch_alter_table('trips', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_trips_user_id'))
        batch_op.drop_column('created_at')

    with op.batch_alter_table('trip_items', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_trip_items_trip_id'))
        batch_op.drop_index(batch_op.f('ix_trip_items_closet_item_id'))
        batch_op.alter_column(
            'packed',
            existing_type=sa.BOOLEAN(),
            nullable=True,
        )
        batch_op.drop_column('closet_item_id')

    with op.batch_alter_table('timeline_logs', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_timeline_logs_user_id'))
        batch_op.alter_column(
            'created_at',
            existing_type=sa.DATETIME(),
            nullable=True,
        )

    with op.batch_alter_table('outfits', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_outfits_user_id'))
        batch_op.drop_column('created_at')

    with op.batch_alter_table('closet_items', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_closet_items_user_id'))
        batch_op.drop_column('created_at')
