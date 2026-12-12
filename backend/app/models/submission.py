from datetime import datetime

from sqlalchemy import (
    JSON,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.definition import new_id, utc_now


class Submission(Base):
    __tablename__ = "submissions"
    __table_args__ = (
        UniqueConstraint("form_version_id", "request_key", name="unique_submission_retry"),
        UniqueConstraint("id", "form_version_id", name="submission_version_pair"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    form_version_id: Mapped[str] = mapped_column(
        ForeignKey("form_versions.id", ondelete="RESTRICT"), index=True
    )
    request_key: Mapped[str] = mapped_column(String(36))
    submitted_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, index=True)


class Answer(Base):
    __tablename__ = "answers"
    __table_args__ = (
        ForeignKeyConstraint(
            ["submission_id", "form_version_id"],
            ["submissions.id", "submissions.form_version_id"],
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["question_id", "form_version_id"],
            ["questions.id", "questions.form_version_id"],
            ondelete="RESTRICT",
        ),
        ForeignKeyConstraint(
            ["selected_option_id", "question_id"],
            ["question_options.id", "question_options.question_id"],
            ondelete="RESTRICT",
        ),
        CheckConstraint(
            "(text_value IS NOT NULL) + (number_value IS NOT NULL) + (boolean_value IS NOT NULL) + (selected_option_id IS NOT NULL) + (file_value IS NOT NULL) = 1",
            name="one_answer_value",
        ),
        CheckConstraint("boolean_value IS NULL OR boolean_value IN (0,1)", name="answer_boolean"),
        CheckConstraint(
            "number_value IS NULL OR typeof(number_value) IN ('integer','real')",
            name="answer_number",
        ),
    )

    submission_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    question_id: Mapped[str] = mapped_column(String(36), primary_key=True, index=True)
    form_version_id: Mapped[str] = mapped_column(String(36), index=True)
    text_value: Mapped[str | None] = mapped_column(Text)
    number_value: Mapped[float | None] = mapped_column(Float)
    boolean_value: Mapped[int | None] = mapped_column(Integer)
    selected_option_id: Mapped[str | None] = mapped_column(String(36), index=True)
    file_value: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))


class Attachment(Base):
    __tablename__ = "attachments"
    __table_args__ = (
        ForeignKeyConstraint(
            ["submission_id", "question_id"],
            ["answers.submission_id", "answers.question_id"],
            ondelete="CASCADE",
        ),
    )
    submission_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    question_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    content: Mapped[bytes] = mapped_column(LargeBinary)


class ResponseSession(Base):
    __tablename__ = "response_sessions"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    form_version_id: Mapped[str] = mapped_column(
        ForeignKey("form_versions.id", ondelete="CASCADE"), index=True
    )
    answers_json: Mapped[list] = mapped_column(JSON, default=list)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    completed_submission_id: Mapped[str | None] = mapped_column(
        ForeignKey("submissions.id", ondelete="CASCADE"), unique=True
    )
