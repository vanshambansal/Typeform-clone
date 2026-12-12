from typing import Any, Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictBool,
    StrictInt,
    field_validator,
    model_validator,
)

from app.schemas.customization import BranchRule, FormConfig

QuestionType = Literal[
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
    "file_upload",
]
CHOICE_TYPES = {"multiple_choice", "dropdown"}


def canonical_id(value: str) -> str:
    return str(UUID(value))


class InputModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class OptionInput(InputModel):
    id: str
    label: str = Field(default="", max_length=500)

    _valid_id = field_validator("id")(canonical_id)


class QuestionInput(InputModel):
    id: str
    type: QuestionType
    title: str = Field(default="", max_length=1000)
    description: str = Field(default="", max_length=5000)
    required: StrictBool = False
    settings: dict[str, Any] = Field(default_factory=dict)
    options: list[OptionInput] = Field(default_factory=list, max_length=50)
    rules: list[BranchRule] = Field(default_factory=list, max_length=50)

    _valid_id = field_validator("id")(canonical_id)

    @model_validator(mode="after")
    def valid_configuration(self):
        if len({option.id for option in self.options}) != len(self.options):
            raise ValueError("Option identifiers must be unique.")
        if self.type not in CHOICE_TYPES and self.options:
            raise ValueError("Only choice questions can contain options.")
        if self.type == "rating":
            steps = self.settings.get("steps", 5)
            if set(self.settings) - {"steps"} or type(steps) is not int or not 3 <= steps <= 10:
                raise ValueError("Rating steps must be an integer from 3 to 10.")
            self.settings = {"steps": steps}
        elif self.type in {"short_text", "long_text", "email", "number"}:
            allowed = {"placeholder"}
            if self.type in {"short_text", "long_text"}:
                allowed.add("max_length")
            if set(self.settings) - allowed:
                raise ValueError("Unsupported settings for this question type.")
            limit = 10000 if self.type == "long_text" else 1000
            maximum = self.settings.get("max_length")
            if "max_length" in self.settings and (
                type(maximum) is not int or not 1 <= maximum <= limit
            ):
                raise ValueError(f"Maximum characters must be an integer from 1 to {limit}.")
            placeholder = self.settings.get("placeholder")
            if "placeholder" in self.settings and (
                not isinstance(placeholder, str) or len(placeholder) > 200
            ):
                raise ValueError("Placeholder text must be at most 200 characters.")
        elif self.settings:
            raise ValueError("This question type has no configurable settings.")
        return self


class DraftInput(InputModel):
    title: str = Field(max_length=200)
    questions: list[QuestionInput] = Field(default_factory=list, max_length=100)
    config: FormConfig = Field(default_factory=FormConfig)

    @model_validator(mode="after")
    def unique_identifiers(self):
        if len({question.id for question in self.questions}) != len(self.questions):
            raise ValueError("Question identifiers must be unique.")
        options = [option.id for question in self.questions for option in question.options]
        if len(set(options)) != len(options):
            raise ValueError("Option identifiers must be unique across the definition.")
        return self


class CreateForm(InputModel):
    title: str = Field(default="Untitled form", max_length=200)


class RevisionInput(InputModel):
    expected_revision: StrictInt = Field(ge=1)


class SaveDraft(RevisionInput):
    draft: DraftInput


class RenameForm(RevisionInput):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def nonempty_title(cls, value):
        if not value.strip():
            raise ValueError("Give your form a name.")
        return value.strip()


class AnswerInput(InputModel):
    question_id: str
    value: Any

    _valid_id = field_validator("question_id")(canonical_id)


class SubmitResponse(InputModel):
    version_id: str
    request_key: str
    answers: list[AnswerInput] = Field(max_length=100)
    session_id: str | None = None

    _valid_ids = field_validator("version_id", "request_key")(canonical_id)

    @field_validator("session_id")
    @classmethod
    def valid_session(cls, value):
        return canonical_id(value) if value is not None else None


class SavePartial(InputModel):
    version_id: str
    session_id: str
    answers: list[AnswerInput] = Field(max_length=100)
    _valid_ids = field_validator("version_id", "session_id")(canonical_id)
