"""Partial sessions and small transactional file attachments."""

import sqlalchemy as sa
from alembic import op

revision = "0003_sessions_files"
down_revision = "0002_customization"
branch_labels = None
depends_on = None

OLD_TYPES = (
    "'short_text','long_text','multiple_choice','dropdown','email','number','yes_no','rating'"
)
OLD_VALUE = "(text_value IS NOT NULL) + (number_value IS NOT NULL) + (boolean_value IS NOT NULL) + (selected_option_id IS NOT NULL)"


def upgrade():
    with op.batch_alter_table("questions") as batch:
        batch.drop_constraint("question_type", type_="check")
        batch.create_check_constraint("question_type", f"type IN ({OLD_TYPES},'file_upload')")
    with op.batch_alter_table("answers") as batch:
        batch.drop_constraint("one_answer_value", type_="check")
        batch.add_column(sa.Column("file_value", sa.JSON(none_as_null=True), nullable=True))
        batch.create_check_constraint(
            "one_answer_value", OLD_VALUE + " + (file_value IS NOT NULL) = 1"
        )
    op.create_table(
        "attachments",
        sa.Column("submission_id", sa.String(36), primary_key=True),
        sa.Column("question_id", sa.String(36), primary_key=True),
        sa.Column("content", sa.LargeBinary, nullable=False),
        sa.ForeignKeyConstraint(
            ["submission_id", "question_id"],
            ["answers.submission_id", "answers.question_id"],
            ondelete="CASCADE",
        ),
    )
    op.create_table(
        "response_sessions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "form_version_id",
            sa.String(36),
            sa.ForeignKey("form_versions.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("answers_json", sa.JSON, nullable=False),
        sa.Column("started_at", sa.DateTime, nullable=False),
        sa.Column("updated_at", sa.DateTime, nullable=False),
        sa.Column(
            "completed_submission_id",
            sa.String(36),
            sa.ForeignKey("submissions.id", ondelete="CASCADE"),
            unique=True,
        ),
    )
    op.create_index(
        "ix_response_sessions_form_version_id", "response_sessions", ["form_version_id"]
    )


def downgrade():
    if (
        op.get_bind()
        .execute(sa.text("SELECT count(*) FROM questions WHERE type='file_upload'"))
        .scalar()
    ):
        raise RuntimeError("Remove file questions before downgrading file support.")
    op.drop_table("response_sessions")
    op.drop_table("attachments")
    with op.batch_alter_table("answers") as batch:
        batch.drop_constraint("one_answer_value", type_="check")
        batch.drop_column("file_value")
        batch.create_check_constraint("one_answer_value", OLD_VALUE + " = 1")
    with op.batch_alter_table("questions") as batch:
        batch.drop_constraint("question_type", type_="check")
        batch.create_check_constraint("question_type", f"type IN ({OLD_TYPES})")
