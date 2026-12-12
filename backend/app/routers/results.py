from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_session
from app.services import results
from app.services.exports import export_responses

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
):
    return results.list_responses(db, form_id, version_id, page, page_size)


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
