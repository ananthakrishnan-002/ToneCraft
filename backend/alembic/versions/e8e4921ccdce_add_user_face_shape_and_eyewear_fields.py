"""add_user_face_shape_and_eyewear_fields

Revision ID: e8e4921ccdce
Revises: a90a873820f6
Create Date: 2026-12-29 10:25:54.549335

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e8e4921ccdce'
down_revision: Union[str, Sequence[str], None] = 'a90a873820f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('face_shape', sa.String(length=32), nullable=True))
        batch_op.add_column(sa.Column('face_shape_confidence', sa.Float(), nullable=True))
        batch_op.add_column(sa.Column('face_ratios_json', sa.Text(), nullable=True))
        batch_op.add_column(sa.Column('recommended_frames_json', sa.Text(), nullable=True))
        batch_op.add_column(sa.Column('hair_texture', sa.String(length=32), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('hair_texture')
        batch_op.drop_column('recommended_frames_json')
        batch_op.drop_column('face_ratios_json')
        batch_op.drop_column('face_shape_confidence')
        batch_op.drop_column('face_shape')
