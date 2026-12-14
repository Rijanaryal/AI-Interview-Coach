"""production hardening: timestamps, interview metadata, cascading FKs

Revision ID: b3d9e2f41a07
Revises: 1f4c7c47ae12
Create Date: 2026-12-11 12:00:00

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "b3d9e2f41a07"
down_revision: Union[str, Sequence[str], None] = "1f4c7c47ae12"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# (table, column, referred table) for every FK that should cascade on delete.
_FKS = [
    ("interviews", "user_id", "users"),
    ("questions", "interview_id", "interviews"),
    ("answers", "question_id", "questions"),
    ("feedback", "answer_id", "answers"),
]


def _now() -> sa.TextClause:
    return sa.text("CURRENT_TIMESTAMP")


def _existing_fk_name(table: str, column: str) -> str | None:
    inspector = sa.inspect(op.get_bind())
    for fk in inspector.get_foreign_keys(table):
        if fk["constrained_columns"] == [column]:
            return fk["name"]
    return None


def _rebuild_fks(ondelete: str | None) -> None:
    for table, column, referred in _FKS:
        name = f"fk_{table}_{column}_{referred}"
        with op.batch_alter_table(table) as batch:
            existing = _existing_fk_name(table, column)
            if existing:
                batch.drop_constraint(existing, type_="foreignkey")
            batch.create_foreign_key(name, referred, [column], ["id"], ondelete=ondelete)


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False))
        batch.add_column(sa.Column("created_at", sa.DateTime(timezone=True), server_default=_now(), nullable=False))

    with op.batch_alter_table("interviews") as batch:
        batch.add_column(sa.Column("role", sa.String(length=200), nullable=True))
        batch.add_column(sa.Column("topic", sa.String(length=300), nullable=True))
        batch.add_column(sa.Column("difficulty", sa.String(length=20), server_default="medium", nullable=False))
        batch.add_column(sa.Column("updated_at", sa.DateTime(timezone=True), server_default=_now(), nullable=False))
        batch.add_column(sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True))

    with op.batch_alter_table("questions") as batch:
        batch.add_column(sa.Column("created_at", sa.DateTime(timezone=True), server_default=_now(), nullable=False))

    for table in ("answers", "feedback"):
        with op.batch_alter_table(table) as batch:
            batch.add_column(sa.Column("updated_at", sa.DateTime(timezone=True), server_default=_now(), nullable=False))

    # Old rows: treat the interview title as the role so AI prompts keep working.
    op.execute("UPDATE interviews SET role = title WHERE role IS NULL")

    _rebuild_fks("CASCADE")


def downgrade() -> None:
    _rebuild_fks(None)

    for table in ("feedback", "answers"):
        with op.batch_alter_table(table) as batch:
            batch.drop_column("updated_at")
    with op.batch_alter_table("questions") as batch:
        batch.drop_column("created_at")
    with op.batch_alter_table("interviews") as batch:
        for column in ("completed_at", "updated_at", "difficulty", "topic", "role"):
            batch.drop_column(column)
    with op.batch_alter_table("users") as batch:
        batch.drop_column("created_at")
        batch.drop_column("is_active")
