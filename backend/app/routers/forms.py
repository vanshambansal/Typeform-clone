from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.database import get_session
from app.schemas.forms import CreateForm, RenameForm, RevisionInput, SaveDraft
from app.services import forms, publishing

router = APIRouter(prefix="/forms", tags=["Forms"])
Database = Annotated[Session, Depends(get_session)]


@router.get("")
def list_forms(
    db: Database,
    search: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(24, ge=1, le=100),
    sort: Literal["updated", "created", "name"] = "updated",
):
    return forms.list_forms(db, search, page, page_size, sort)


@router.post("", status_code=201)
def create_form(payload: CreateForm, db: Database):
    return forms.create_form(db, payload.title)


@router.get("/{form_id}/draft")
def get_draft(form_id: str, db: Database):
    return forms.load_draft(db, form_id)


@router.put("/{form_id}/draft")
def save_draft(form_id: str, payload: SaveDraft, db: Database):
    return forms.save_draft(db, form_id, payload.expected_revision, payload.draft)


@router.patch("/{form_id}")
def rename_form(form_id: str, payload: RenameForm, db: Database):
    return forms.rename_form(db, form_id, payload.expected_revision, payload.title)


@router.delete("/{form_id}", status_code=204)
def delete_form(form_id: str, db: Database):
    forms.delete_form(db, form_id)
    return Response(status_code=204)


@router.post("/{form_id}/duplicate", status_code=201)
def duplicate_form(form_id: str, payload: RevisionInput, db: Database):
    return forms.duplicate_form(db, form_id, payload.expected_revision)


@router.post("/{form_id}/publish")
def publish(form_id: str, payload: RevisionInput, db: Database, response: Response):
    result, created = publishing.publish(db, form_id, payload.expected_revision)
    response.status_code = 201 if created else 200
    return result


@router.post("/{form_id}/unpublish")
def unpublish(form_id: str, db: Database):
    return publishing.unpublish(db, form_id)
