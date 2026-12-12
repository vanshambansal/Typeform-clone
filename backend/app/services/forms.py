from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.database import write_transaction
from app.models import Form, FormVersion, Question, ResponseSession, Submission
from app.models.definition import utc_now
from app.schemas.customization import FormConfig
from app.schemas.forms import DraftInput
from app.services.definitions import (
    check_revision,
    copy_definition,
    get_draft,
    get_form,
    iso_timestamp,
    read_definition,
    synchronise_draft,
)


def summaries(session: Session, pairs: list) -> list[dict]:
    if not pairs:
        return []
    form_ids = [form.id for form, _draft in pairs]
    active = {
        version.form_id: version
        for version in session.scalars(
            select(FormVersion).where(
                FormVersion.form_id.in_(form_ids), FormVersion.is_active.is_(True)
            )
        )
    }
    response_counts = dict(
        session.execute(
            select(FormVersion.form_id, func.count(Submission.id))
            .join(Submission, Submission.form_version_id == FormVersion.id)
            .where(FormVersion.form_id.in_(form_ids))
            .group_by(FormVersion.form_id)
        ).all()
    )
    question_counts = dict(
        session.execute(
            select(Question.form_version_id, func.count(Question.id))
            .where(Question.form_version_id.in_([draft.id for _form, draft in pairs]))
            .group_by(Question.form_version_id)
        ).all()
    )
    starts_query = (
        select(FormVersion.form_id, func.count(ResponseSession.id))
        .join(ResponseSession, ResponseSession.form_version_id == FormVersion.id)
        .where(FormVersion.form_id.in_(form_ids))
        .group_by(FormVersion.form_id)
    )
    started_counts = dict(session.execute(starts_query).all())
    completed_counts = dict(
        session.execute(
            starts_query.where(ResponseSession.completed_submission_id.is_not(None))
        ).all()
    )
    output = []
    for form, draft in pairs:
        published = active.get(form.id)
        output.append(
            {
                "id": form.id,
                "public_slug": form.public_slug,
                "public_path": f"/f/{form.public_slug}",
                "title": draft.title,
                "revision": draft.content_revision,
                "is_published": published is not None,
                "has_unpublished_changes": published is not None
                and published.content_revision != draft.content_revision,
                "active_version_id": published.id if published else None,
                "active_version_number": published.version_number if published else None,
                "response_count": response_counts.get(form.id, 0),
                "completion_rate": round(
                    completed_counts.get(form.id, 0) / started_counts[form.id] * 100, 1
                )
                if started_counts.get(form.id)
                else None,
                "question_count": question_counts.get(draft.id, 0),
                "created_at": iso_timestamp(form.created_at),
                "updated_at": iso_timestamp(form.updated_at),
            }
        )
    return output


def draft_response(session: Session, form: Form, draft: FormVersion) -> dict:
    session.flush()
    return {
        "form": summaries(session, [(form, draft)])[0],
        "revision": draft.content_revision,
        "draft": read_definition(session, draft),
    }


def list_forms(
    session: Session, search: str, page: int, page_size: int, sort: str = "updated"
) -> dict:
    statement = (
        select(Form, FormVersion)
        .join(FormVersion, FormVersion.form_id == Form.id)
        .where(FormVersion.kind == "draft")
    )
    if search:
        statement = statement.where(FormVersion.title.contains(search, autoescape=True))
    total = session.scalar(select(func.count()).select_from(statement.subquery()))
    order = {
        "updated": Form.updated_at.desc(),
        "created": Form.created_at.desc(),
        "name": func.lower(FormVersion.title),
    }
    pairs = session.execute(
        statement.order_by(order[sort], Form.id).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return {
        "items": summaries(session, pairs),
        "total": total,
        "workspace_total": session.scalar(select(func.count()).select_from(Form)),
        "total_response_count": session.scalar(select(func.count()).select_from(Submission)),
        "page": page,
        "page_size": page_size,
    }


def create_form(session: Session, title: str) -> dict:
    with write_transaction(session):
        form = Form()
        session.add(form)
        session.flush()
        config = FormConfig().model_dump()
        # Match new-form styling without changing historical configuration defaults.
        config["theme"]["background"] = "#fafafa"
        draft = FormVersion(
            form_id=form.id, kind="draft", title=title or "Untitled form", config_json=config
        )
        session.add(draft)
        session.flush()
        result = draft_response(session, form, draft)
    return result


def load_draft(session: Session, form_id: str) -> dict:
    draft = get_draft(session, form_id)
    return draft_response(session, session.get(Form, form_id), draft)


def save_draft(
    session: Session, form_id: str, expected_revision: int, incoming: DraftInput
) -> dict:
    with write_transaction(session):
        draft = get_draft(session, form_id)
        check_revision(draft, expected_revision)
        form = session.get(Form, form_id)
        if read_definition(session, draft) != incoming.model_dump():
            synchronise_draft(session, draft, incoming)
            draft.content_revision += 1
            form.updated_at = utc_now()
        result = draft_response(session, form, draft)
    return result


def rename_form(session: Session, form_id: str, expected_revision: int, title: str) -> dict:
    with write_transaction(session):
        draft = get_draft(session, form_id)
        check_revision(draft, expected_revision)
        form = session.get(Form, form_id)
        if draft.title != title:
            draft.title = title
            draft.content_revision += 1
            form.updated_at = utc_now()
        result = draft_response(session, form, draft)
    return result


def duplicate_form(session: Session, form_id: str, expected_revision: int) -> dict:
    with write_transaction(session):
        source = get_draft(session, form_id)
        check_revision(source, expected_revision)
        definition = read_definition(session, source)
        form = Form()
        session.add(form)
        session.flush()
        draft = FormVersion(form_id=form.id, kind="draft", title=source.title)
        session.add(draft)
        session.flush()
        copy_definition(session, definition, draft)
        draft.title = f"{source.title[:193]} (copy)"
        result = draft_response(session, form, draft)
    return result


def delete_form(session: Session, form_id: str) -> None:
    with write_transaction(session):
        get_form(session, form_id)
        versions = select(FormVersion.id).where(FormVersion.form_id == form_id)
        # Answers cascade from submissions first; historical definition references
        # otherwise deliberately restrict deletion of answered questions/options.
        session.execute(delete(Submission).where(Submission.form_version_id.in_(versions)))
        session.execute(delete(Form).where(Form.id == form_id))
