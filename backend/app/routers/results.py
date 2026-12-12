from typing import Annotated
from urllib.parse import quote

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_session
from app.errors import AppError
from app.models import Answer, Attachment, FormVersion, Submission
from app.services import results
from app.services.exports import export_responses
from app.services.sessions import activity, partial_detail

router = APIRouter(prefix="/forms", tags=["Results"])
Database = Annotated[Session, Depends(get_session)]


@router.get("/{form_id}/versions")
def versions(form_id: str, db: Database):
    return results.versions(db, form_id)


@router.get("/{form_id}/responses")
def responses(
    form_id: str,
    db: Database,
    version_id: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = Query("", max_length=200),
):
    return results.list_responses(db, form_id, version_id, page, page_size, search)


@router.get("/{form_id}/responses/{submission_id}")
def detail(form_id: str, submission_id: str, db: Database):
    return results.response_detail(db, form_id, submission_id)


@router.get("/{form_id}/summary")
def summary(form_id: str, version_id: str, db: Database):
    return results.summary(db, form_id, version_id)


@router.get("/{form_id}/export.csv")
def export_csv(form_id: str, version_id: str, db: Database):
    return Response(
        export_responses(db, form_id, version_id),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="responses.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/{form_id}/activity")
def response_activity(
    form_id: str, db: Database, version_id: str | None = None, page: int = Query(1, ge=1)
):
    return activity(db, form_id, version_id, page)


@router.get("/{form_id}/partials/{session_id}")
def partial_response(form_id: str, session_id: str, db: Database):
    return partial_detail(db, form_id, session_id)


@router.get("/{form_id}/responses/{submission_id}/files/{question_id}")
def download_file(form_id: str, submission_id: str, question_id: str, db: Database):
    item = db.execute(
        select(Attachment, Answer.file_value)
        .join(
            Answer,
            (Answer.submission_id == Attachment.submission_id)
            & (Answer.question_id == Attachment.question_id),
        )
        .join(Submission, Submission.id == Answer.submission_id)
        .join(FormVersion, FormVersion.id == Submission.form_version_id)
        .where(
            FormVersion.form_id == form_id,
            Attachment.submission_id == submission_id,
            Attachment.question_id == question_id,
        )
    ).first()
    if not item:
        raise AppError("FILE_NOT_FOUND", "This attachment could not be found.", 404)
    attachment, metadata = item
    return Response(
        attachment.content,
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": "attachment; filename*=UTF-8''"
            + quote(metadata["name"], safe=""),
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        },
    )
