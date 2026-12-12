from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import write_transaction
from app.errors import AppError
from app.models import Answer, Form, FormVersion, Submission
from app.schemas.forms import SubmitResponse
from app.services.definitions import iso_timestamp, read_definition
from app.validation.answers import normalise_answers


def read_answer(answer: Answer):
    if answer.text_value is not None:
        return answer.text_value
    if answer.number_value is not None:
        return answer.number_value
    if answer.boolean_value is not None:
        return bool(answer.boolean_value)
    return answer.selected_option_id


def receipt(submission: Submission) -> dict:
    return {"submission_id": submission.id, "submitted_at": iso_timestamp(submission.submitted_at)}


def insert_submission(
    session: Session, version: FormVersion, request_key: str, normalised: dict, definition: dict
) -> Submission:
    submission = Submission(form_version_id=version.id, request_key=request_key)
    session.add(submission)
    session.flush()
    columns = {
        "short_text": "text_value",
        "long_text": "text_value",
        "email": "text_value",
        "number": "number_value",
        "rating": "number_value",
        "yes_no": "boolean_value",
        "multiple_choice": "selected_option_id",
        "dropdown": "selected_option_id",
    }
    question_types = {question["id"]: question["type"] for question in definition["questions"]}
    for question_id, value in normalised.items():
        session.add(
            Answer(
                submission_id=submission.id,
                question_id=question_id,
                form_version_id=version.id,
                **{columns[question_types[question_id]]: value},
            )
        )
    session.flush()
    return submission


def store_response(session: Session, slug: str, payload: SubmitResponse) -> tuple[dict, bool]:
    with write_transaction(session):
        form = session.scalar(select(Form).where(Form.public_slug == slug))
        version = session.get(FormVersion, payload.version_id)
        if (
            form is None
            or version is None
            or version.form_id != form.id
            or version.kind != "published"
        ):
            raise AppError("FORM_NOT_FOUND", "This published form version could not be found.", 404)
        definition = read_definition(session, version)
        normalised = normalise_answers(definition, payload.answers)
        existing = session.scalar(
            select(Submission).where(
                Submission.form_version_id == version.id,
                Submission.request_key == payload.request_key,
            )
        )
        if existing is not None:
            stored = {
                answer.question_id: read_answer(answer)
                for answer in session.scalars(
                    select(Answer).where(Answer.submission_id == existing.id)
                )
            }
            if stored != normalised:
                raise AppError(
                    "IDEMPOTENCY_CONFLICT",
                    "This submission key was already used with different answers.",
                    409,
                )
            return receipt(existing), False
        active = session.scalar(
            select(FormVersion.id).where(
                FormVersion.form_id == form.id, FormVersion.is_active.is_(True)
            )
        )
        if active is None:
            raise AppError(
                "FORM_CLOSED",
                "This form is no longer accepting new responses. Your answers are still on this page.",
                409,
            )
        submission = insert_submission(
            session, version, payload.request_key, normalised, definition
        )
        result = receipt(submission)
    return result, True
