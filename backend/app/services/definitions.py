from datetime import UTC, datetime

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.errors import AppError
from app.models import Form, FormVersion, Question, QuestionOption
from app.models.definition import new_id
from app.schemas.customization import FormConfig
from app.schemas.forms import DraftInput


def iso_timestamp(value: datetime) -> str:
    return value.replace(tzinfo=UTC).isoformat() if value.tzinfo is None else value.isoformat()


def get_form(session: Session, form_id: str) -> Form:
    form = session.get(Form, form_id)
    if form is None:
        raise AppError("FORM_NOT_FOUND", "This form could not be found.", 404)
    return form


def get_draft(session: Session, form_id: str) -> FormVersion:
    get_form(session, form_id)
    return session.scalar(
        select(FormVersion).where(FormVersion.form_id == form_id, FormVersion.kind == "draft")
    )


def check_revision(draft: FormVersion, expected: int) -> None:
    if draft.content_revision != expected:
        raise AppError(
            "DRAFT_CONFLICT",
            "This form was changed in another tab. Your edits are still here; reload to review the latest saved version.",
            409,
            current_revision=draft.content_revision,
        )


def read_definition(session: Session, version: FormVersion) -> dict:
    questions = session.scalars(
        select(Question).where(Question.form_version_id == version.id).order_by(Question.position)
    ).all()
    options = (
        session.scalars(
            select(QuestionOption)
            .where(QuestionOption.question_id.in_([question.id for question in questions]))
            .order_by(QuestionOption.position)
        ).all()
        if questions
        else []
    )
    by_question = {}
    for option in options:
        by_question.setdefault(option.question_id, []).append(
            {"id": option.id, "label": option.label}
        )
    return {
        "title": version.title,
        "config": FormConfig.model_validate(version.config_json).model_dump(),
        "questions": [
            {
                "id": question.id,
                "type": question.type,
                "title": question.title,
                "description": question.description,
                "required": question.required,
                "settings": question.settings_json,
                "options": by_question.get(question.id, []),
                "rules": question.rules_json,
            }
            for question in questions
        ],
    }


def synchronise_draft(session: Session, draft: FormVersion, incoming: DraftInput) -> None:
    if draft.kind != "draft":
        raise AppError("IMMUTABLE_VERSION", "Published definitions cannot be edited.", 409)
    old_questions = {
        question.id: question
        for question in session.scalars(
            select(Question).where(Question.form_version_id == draft.id)
        )
    }
    incoming_ids = {question.id for question in incoming.questions}
    existing = (
        session.scalars(select(Question).where(Question.id.in_(incoming_ids))).all()
        if incoming_ids
        else []
    )
    if any(question.form_version_id != draft.id for question in existing):
        raise AppError(
            "FOREIGN_IDENTIFIER", "A question identifier belongs to another definition.", 409
        )
    all_option_ids = {option.id for question in incoming.questions for option in question.options}
    existing_options = (
        session.scalars(select(QuestionOption).where(QuestionOption.id.in_(all_option_ids))).all()
        if all_option_ids
        else []
    )
    target_question = {
        option.id: question.id for question in incoming.questions for option in question.options
    }
    if any(target_question[option.id] != option.question_id for option in existing_options):
        raise AppError(
            "FOREIGN_IDENTIFIER", "An option identifier belongs to another question.", 409
        )

    # Move old positions out of both the old and new ranges before swapping rows.
    offset = (
        max([question.position for question in old_questions.values()], default=0)
        + len(incoming.questions)
        + 1
    )
    session.execute(
        update(Question)
        .where(Question.form_version_id == draft.id)
        .values(position=Question.position + offset)
    )
    removed = set(old_questions) - incoming_ids
    if removed:
        session.execute(delete(Question).where(Question.id.in_(removed)))
    for position, value in enumerate(incoming.questions):
        question = old_questions.get(value.id)
        if question is None:
            question = Question(id=value.id, form_version_id=draft.id)
            session.add(question)
        question.position = position
        question.type, question.title = value.type, value.title
        question.description, question.required = value.description, value.required
        question.settings_json = value.settings
        question.rules_json = [rule.model_dump() for rule in value.rules]
    session.flush()

    for value in incoming.questions:
        old_options = {
            option.id: option
            for option in session.scalars(
                select(QuestionOption).where(QuestionOption.question_id == value.id)
            )
        }
        offset = (
            max([option.position for option in old_options.values()], default=0)
            + len(value.options)
            + 1
        )
        session.execute(
            update(QuestionOption)
            .where(QuestionOption.question_id == value.id)
            .values(position=QuestionOption.position + offset)
        )
        deleted_ids = set(old_options) - {option.id for option in value.options}
        if deleted_ids:
            session.execute(delete(QuestionOption).where(QuestionOption.id.in_(deleted_ids)))
        for position, item in enumerate(value.options):
            option = old_options.get(item.id)
            if option is None:
                option = QuestionOption(id=item.id, question_id=value.id)
                session.add(option)
            option.position, option.label = position, item.label
        session.flush()
    draft.title = incoming.title
    draft.config_json = incoming.config.model_dump()


def copy_definition(session: Session, source: dict, target: FormVersion) -> None:
    target.title = source["title"]
    target.config_json = source.get("config", FormConfig().model_dump())
    question_ids = {value["id"]: new_id() for value in source["questions"]}
    option_ids = {
        option["id"]: new_id() for value in source["questions"] for option in value["options"]
    }
    question_pairs = []
    for position, value in enumerate(source["questions"]):
        question = Question(
            id=question_ids[value["id"]],
            form_version_id=target.id,
            position=position,
            type=value["type"],
            title=value["title"],
            description=value["description"],
            required=value["required"],
            settings_json=value["settings"],
            rules_json=[
                {
                    "value": option_ids.get(rule["value"], rule["value"]),
                    "target": question_ids.get(rule["target"], rule["target"]),
                }
                for rule in value.get("rules", [])
            ],
        )
        session.add(question)
        question_pairs.append((question, value))
    session.flush()
    for question, value in question_pairs:
        for position, option in enumerate(value["options"]):
            session.add(
                QuestionOption(
                    id=option_ids[option["id"]],
                    question_id=question.id,
                    position=position,
                    label=option["label"],
                )
            )
    session.flush()
