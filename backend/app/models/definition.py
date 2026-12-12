from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def new_id() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(UTC)


class Form(Base):
    __tablename__ = "forms"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    public_slug: Mapped[str] = mapped_column(String(36), unique=True, default=new_id)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now, index=True)


class FormVersion(Base):
    __tablename__ = "form_versions"
    __table_args__ = (
        CheckConstraint("kind IN ('draft', 'published')", name="version_kind"),
        CheckConstraint("content_revision >= 1", name="positive_revision"),
        CheckConstraint("is_active IN (0, 1)", name="active_boolean"),
        CheckConstraint(
            "(kind = 'draft' AND version_number IS NULL AND is_active = 0 AND published_at IS NULL) OR (kind = 'published' AND version_number > 0 AND version_number IS NOT NULL AND published_at IS NOT NULL)",
            name="version_lifecycle",
        ),
        UniqueConstraint("form_id", "version_number", name="unique_version_number"),
        Index("one_draft_per_form", "form_id", unique=True, sqlite_where=text("kind = 'draft'")),
        Index("one_active_publication", "form_id", unique=True, sqlite_where=text("is_active = 1")),
        Index(
            "one_publication_per_revision",
            "form_id",
            "content_revision",
            unique=True,
            sqlite_where=text("kind = 'published'"),
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(12))
    version_number: Mapped[int | None] = mapped_column(Integer)
    content_revision: Mapped[int] = mapped_column(Integer, default=1)
    title: Mapped[str] = mapped_column(String(200), default="Untitled form")
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    published_at: Mapped[datetime | None] = mapped_column(DateTime)
    config_json: Mapped[dict] = mapped_column(JSON, default=dict)


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (
        UniqueConstraint("form_version_id", "position", name="unique_question_position"),
        UniqueConstraint("id", "form_version_id", name="question_version_pair"),
        CheckConstraint("position >= 0 AND typeof(position) = 'integer'", name="question_position"),
        CheckConstraint(
            "type IN ('short_text','long_text','multiple_choice','dropdown','email','number','yes_no','rating','file_upload')",
            name="question_type",
        ),
        CheckConstraint("required IN (0, 1)", name="required_boolean"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    form_version_id: Mapped[str] = mapped_column(
        ForeignKey("form_versions.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(Integer)
    type: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(1000), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    settings_json: Mapped[dict] = mapped_column(JSON, default=dict)
    rules_json: Mapped[list] = mapped_column(JSON, default=list)


class QuestionOption(Base):
    __tablename__ = "question_options"
    __table_args__ = (
        UniqueConstraint("question_id", "position", name="unique_option_position"),
        UniqueConstraint("id", "question_id", name="option_question_pair"),
        CheckConstraint("position >= 0 AND typeof(position) = 'integer'", name="option_position"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    question_id: Mapped[str] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int] = mapped_column(Integer)
    label: Mapped[str] = mapped_column(String(500), default="")
