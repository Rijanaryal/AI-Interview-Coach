"""Store product feedback and problem reports separately from interview answers."""

import sqlalchemy as sa
from alembic import op

revision = "d72b6ea35c84"
down_revision = "c4e8a1b92d30"


def upgrade() -> None:
    op.create_table(
        "support_messages",
        sa.Column("reference", sa.String(32), primary_key=True),
        sa.Column("kind", sa.String(16), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("email", sa.String(254), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("support_messages")
