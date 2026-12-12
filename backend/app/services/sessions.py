from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import write_transaction
from app.errors import AppError
from app.models import Form, FormVersion, ResponseSession
from app.models.definition import utc_now
from app.schemas.forms import SavePartial
from app.services.definitions import get_form, iso_timestamp, read_definition
from app.validation.answers import normalise_answers


def check_public_version(session: Session, slug: str, version_id: str) -> FormVersion:
    version = session.scalar(
        select(FormVersion)
        .join(Form)
        .where(
            Form.public_slug == slug, FormVersion.id == version_id, FormVersion.kind == "published"
        )
    )
    if version is None:
        raise AppError("FORM_UNAVAILABLE", "This form is unavailable.", 404)
    active = session.scalar(
        select(FormVersion.id).where(
            FormVersion.form_id == version.form_id, FormVersion.is_active.is_(True)
        )
    )
    if active is None:
        raise AppError("FORM_CLOSED", "This form is not accepting responses.", 409)
    return version


def session_body(item: ResponseSession) -> dict:
    return {
        "id": item.id,
        "version_id": item.form_version_id,
        "answers": item.answers_json,
        "completed": item.completed_submission_id is not None,
        "updated_at": iso_timestamp(item.updated_at),
    }


def save_partial(session: Session, slug: str, payload: SavePartial) -> dict:
    with write_transaction(session):
        version = check_public_version(session, slug, payload.version_id)
        item = session.get(ResponseSession, payload.session_id)
        if item and item.form_version_id != version.id:
            raise AppError("SESSION_CONFLICT", "Start a new response for this form version.", 409)
        if item is None:
            item = ResponseSession(id=payload.session_id, form_version_id=version.id)
            session.add(item)
        if not item.completed_submission_id:
            values = normalise_answers(
                read_definition(session, version), payload.answers, partial=True
            )
            item.answers_json = [
                {"question_id": key, "value": value} for key, value in values.items()
            ]
            item.updated_at = utc_now()
        session.flush()
        result = session_body(item)
    return result


def load_partial(session: Session, slug: str, session_id: str) -> dict:
    item = session.scalar(
        select(ResponseSession)
        .join(FormVersion)
        .join(Form)
        .where(Form.public_slug == slug, ResponseSession.id == session_id)
    )
    if item is None:
        raise AppError("SESSION_NOT_FOUND", "No saved progress was found.", 404)
    check_public_version(session, slug, item.form_version_id)
    return session_body(item)


def activity(session: Session, form_id: str, version_id: str | None, page: int) -> dict:
    get_form(session, form_id)
    statement = select(ResponseSession).join(FormVersion).where(FormVersion.form_id == form_id)
    if version_id:
        statement = statement.where(ResponseSession.form_version_id == version_id)
    rows = statement.subquery()
    started = session.scalar(select(func.count()).select_from(rows))
    completed = session.scalar(
        select(func.count()).select_from(rows).where(rows.c.completed_submission_id.is_not(None))
    )
    partials = statement.where(ResponseSession.completed_submission_id.is_(None))
    items = session.scalars(
        partials.order_by(ResponseSession.updated_at.desc()).offset((page - 1) * 20).limit(20)
    ).all()
    return {
        "started_count": started,
        "completed_count": completed,
        "partial_count": started - completed,
        "completion_rate": round(completed / started * 100, 1) if started else None,
        "items": [
            {
                "id": item.id,
                "version_id": item.form_version_id,
                "updated_at": iso_timestamp(item.updated_at),
                "answered_count": len(item.answers_json),
            }
            for item in items
        ],
        "page": page,
        "page_size": 20,
        "total": started - completed,
    }


def partial_detail(session: Session, form_id: str, session_id: str) -> dict:
    pair = session.execute(
        select(ResponseSession, FormVersion)
        .join(FormVersion)
        .where(
            ResponseSession.id == session_id,
            FormVersion.form_id == form_id,
            ResponseSession.completed_submission_id.is_(None),
        )
    ).first()
    if pair is None:
        raise AppError("SESSION_NOT_FOUND", "This partial response is no longer available.", 404)
    item, version = pair
    answers = [
        {
            "question_id": answer["question_id"],
            "value": {key: value for key, value in answer["value"].items() if key != "data"}
            if isinstance(answer["value"], dict)
            else answer["value"],
        }
        for answer in item.answers_json
    ]
    return {
        "id": item.id,
        "version_id": version.id,
        "version_number": version.version_number,
        "submitted_at": iso_timestamp(item.updated_at),
        "definition": read_definition(session, version),
        "answers": answers,
    }
