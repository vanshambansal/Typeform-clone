from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.database import write_transaction
from app.errors import AppError
from app.models import Form, FormVersion
from app.models.definition import utc_now
from app.schemas.forms import DraftInput
from app.services.definitions import (
    check_revision,
    copy_definition,
    get_draft,
    get_form,
    read_definition,
)
from app.services.forms import draft_response
from app.validation.answers import validate_publication


def publish(session: Session, form_id: str, expected_revision: int) -> tuple[dict, bool]:
    with write_transaction(session):
        draft = get_draft(session, form_id)
        check_revision(draft, expected_revision)
        definition = read_definition(session, draft)
        validate_publication(DraftInput.model_validate(definition))
        target = session.scalar(
            select(FormVersion).where(
                FormVersion.form_id == form_id,
                FormVersion.kind == "published",
                FormVersion.content_revision == draft.content_revision,
            )
        )
        created = target is None
        if target is None:
            number = (
                session.scalar(
                    select(func.max(FormVersion.version_number)).where(
                        FormVersion.form_id == form_id
                    )
                )
                or 0
            ) + 1
            target = FormVersion(
                form_id=form_id,
                kind="published",
                version_number=number,
                content_revision=draft.content_revision,
                title=draft.title,
                published_at=utc_now(),
                is_active=False,
            )
            session.add(target)
            session.flush()
            copy_definition(session, definition, target)
        session.execute(
            update(FormVersion)
            .where(FormVersion.form_id == form_id, FormVersion.is_active.is_(True))
            .values(is_active=False)
        )
        target.is_active = True
        form = session.get(Form, form_id)
        form.updated_at = utc_now()
        session.flush()
        result = {
            "version_id": target.id,
            "version_number": target.version_number,
            "published_revision": target.content_revision,
            "public_path": f"/f/{form.public_slug}",
            "form": draft_response(session, form, draft)["form"],
        }
    return result, created


def unpublish(session: Session, form_id: str) -> dict:
    with write_transaction(session):
        form = get_form(session, form_id)
        session.execute(
            update(FormVersion)
            .where(FormVersion.form_id == form_id, FormVersion.is_active.is_(True))
            .values(is_active=False)
        )
        form.updated_at = utc_now()
        result = draft_response(session, form, get_draft(session, form_id))
    return result


def public_form(session: Session, slug: str) -> dict:
    pair = session.execute(
        select(Form, FormVersion)
        .join(FormVersion, FormVersion.form_id == Form.id)
        .where(Form.public_slug == slug, FormVersion.is_active.is_(True))
    ).first()
    if pair is None:
        raise AppError("FORM_UNAVAILABLE", "This form is not accepting responses right now.", 404)
    form, version = pair
    return {
        "form_id": form.id,
        "version_id": version.id,
        "version_number": version.version_number,
        "definition": read_definition(session, version),
    }
