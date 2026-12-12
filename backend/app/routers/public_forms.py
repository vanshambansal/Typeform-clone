from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.database import get_session
from app.schemas.forms import SavePartial, SubmitResponse
from app.services.publishing import public_form
from app.services.sessions import load_partial, save_partial
from app.services.submissions import store_response

router = APIRouter(prefix="/public/forms", tags=["Public forms"])
Database = Annotated[Session, Depends(get_session)]


@router.get("/{slug}")
def load_form(slug: str, db: Database, response: Response):
    response.headers["Cache-Control"] = "no-store"
    return public_form(db, slug)


@router.post("/{slug}/responses")
def submit(slug: str, payload: SubmitResponse, db: Database, response: Response):
    result, created = store_response(db, slug, payload)
    response.status_code = 201 if created else 200
    return result


@router.post("/{slug}/sessions")
def save_progress(slug: str, payload: SavePartial, db: Database):
    return save_partial(db, slug, payload)


@router.get("/{slug}/sessions/{session_id}")
def saved_progress(slug: str, session_id: str, db: Database):
    return load_partial(db, slug, session_id)
