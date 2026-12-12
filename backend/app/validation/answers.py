import math

from email_validator import EmailNotValidError, validate_email

from app.errors import AppError
from app.schemas.forms import CHOICE_TYPES, DraftInput
from app.validation.branching import question_path, validate_rules
from app.validation.uploads import validate_file


def validate_publication(definition: DraftInput) -> None:
    validate_rules(definition.model_dump()["questions"])
    errors = []
    if not definition.config.ending.title.strip():
        errors.append({"field": "config.ending.title", "message": "Add a thank-you screen title."})
    if sum(question.type == "file_upload" for question in definition.questions) > 3:
        errors.append(
            {"field": "questions", "message": "Use at most three file questions per form."}
        )
    if not definition.title.strip():
        errors.append({"field": "title", "message": "Give your form a name."})
    if not definition.questions:
        errors.append({"field": "questions", "message": "Add at least one question."})
    for question in definition.questions:
        if not question.title.strip():
            errors.append(
                {"question_id": question.id, "field": "title", "message": "Add question text."}
            )
        if question.type in CHOICE_TYPES and (
            len(question.options) < 2
            or any(not option.label.strip() for option in question.options)
        ):
            errors.append(
                {
                    "question_id": question.id,
                    "field": "options",
                    "message": "Add at least two choices with labels.",
                }
            )
    if errors:
        raise AppError(
            "FORM_INCOMPLETE", "Your form needs a few finishing touches.", field_errors=errors
        )


def normalise_answers(definition: dict, supplied: list, partial: bool = False) -> dict:
    questions = {question["id"]: question for question in definition["questions"]}
    values = {}
    errors = []
    for answer in supplied:
        question_id, value = answer.question_id, answer.value
        if question_id not in questions:
            errors.append(
                {
                    "question_id": question_id,
                    "field": "value",
                    "message": "This question does not belong to this form version.",
                }
            )
        elif question_id in values:
            errors.append(
                {
                    "question_id": question_id,
                    "field": "value",
                    "message": "Answer each question only once.",
                }
            )
        else:
            values[question_id] = value

    normalised = {}
    for question in question_path(definition, values):
        question_id = question["id"]
        value = values.get(question_id)
        missing = value is None or (isinstance(value, str) and not value.strip())
        message = None
        if missing:
            if question["required"] and not partial:
                message = "Please answer this question."
        else:
            kind = question["type"]
            if kind == "file_upload":
                try:
                    value = validate_file(value)
                except ValueError as exc:
                    message = str(exc)
            elif kind in {"short_text", "long_text", "email"}:
                limit = question["settings"].get(
                    "max_length", 10000 if kind == "long_text" else 1000
                )
                if not isinstance(value, str) or len(value) > limit:
                    message = f"Enter text up to {limit} characters."
                elif kind == "email":
                    try:
                        value = validate_email(value.strip(), check_deliverability=False).normalized
                    except EmailNotValidError:
                        message = "Enter a valid email address."
                else:
                    value = value.strip()
            elif kind in {"number", "rating"}:
                try:
                    finite = type(value) in (int, float) and math.isfinite(value)
                except OverflowError:
                    finite = False
                if not finite:
                    message = "Enter a finite number."
                elif kind == "rating" and (
                    value != int(value) or not 1 <= value <= question["settings"]["steps"]
                ):
                    message = f"Choose a rating from 1 to {question['settings']['steps']}."
            elif kind == "yes_no" and type(value) is not bool:
                message = "Choose Yes or No."
            elif kind in CHOICE_TYPES and (
                not isinstance(value, str)
                or value not in {option["id"] for option in question["options"]}
            ):
                message = "Choose an available option."
            if message is None:
                normalised[question_id] = value
        if message and not partial:
            errors.append({"question_id": question_id, "field": "value", "message": message})
    if errors:
        raise AppError("INVALID_ANSWERS", "Please check your answers.", field_errors=errors)
    return normalised
