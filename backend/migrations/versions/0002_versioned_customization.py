"""Versioned appearance, endings and forward-only logic."""

import sqlalchemy as sa
from alembic import op

revision = "0002_customization"
down_revision = "37391a9d8e20"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "form_versions", sa.Column("config_json", sa.JSON(), nullable=False, server_default="{}")
    )
    op.add_column(
        "questions", sa.Column("rules_json", sa.JSON(), nullable=False, server_default="[]")
    )


def downgrade():
    op.drop_column("questions", "rules_json")
    op.drop_column("form_versions", "config_json")
