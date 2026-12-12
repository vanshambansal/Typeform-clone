import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import sessionmaker
from starlette.exceptions import HTTPException

from app.config import Settings
from app.database import make_engine
from app.documentation import configure_documentation
from app.errors import AppError
from app.routers import forms, public_forms, results

logger = logging.getLogger(__name__)


def create_app(database_path: Path | None = None) -> FastAPI:
    settings = Settings(**({"database_path": database_path} if database_path else {}))
    application = FastAPI(
        title="Typeform clone API", version="0.1.0", docs_url=None, redoc_url=None
    )
    configure_documentation(application)
    application.state.engine = make_engine(settings.resolved_database_path)
    application.state.session_factory = sessionmaker(
        application.state.engine, expire_on_commit=False
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type"],
    )
    application.include_router(forms.router, prefix="/api/v1")
    application.include_router(public_forms.router, prefix="/api/v1")
    application.include_router(results.router, prefix="/api/v1")

    @application.exception_handler(AppError)
    async def domain_error(_request: Request, exc: AppError):
        return JSONResponse(status_code=exc.status, content=exc.body())

    @application.exception_handler(RequestValidationError)
    async def invalid_request(_request: Request, exc: RequestValidationError):
        fields = []
        for error in exc.errors():
            location = error.get("loc", ())
            entry = {"field": ".".join(str(part) for part in location), "message": error["msg"]}
            # Map nested definition errors back to the question the creator can edit.
            question_position = (
                location.index("questions") + 1 if "questions" in location else len(location)
            )
            if question_position < len(location) and isinstance(exc.body, dict):
                index = location[question_position]
                draft_body = exc.body.get("draft")
                questions = draft_body.get("questions", []) if isinstance(draft_body, dict) else []
                if (
                    isinstance(questions, list)
                    and isinstance(index, int)
                    and 0 <= index < len(questions)
                    and isinstance(questions[index], dict)
                ):
                    entry["question_id"] = questions[index].get("id")
            fields.append(entry)
        return JSONResponse(
            status_code=422,
            content=AppError(
                "INVALID_REQUEST", "Please check the highlighted fields.", field_errors=fields
            ).body(),
        )

    @application.exception_handler(HTTPException)
    async def http_error(_request: Request, exc: HTTPException):
        return JSONResponse(
            status_code=exc.status_code,
            content=AppError("HTTP_ERROR", str(exc.detail), exc.status_code).body(),
        )

    @application.exception_handler(IntegrityError)
    async def integrity_error(_request: Request, _exc: IntegrityError):
        logger.warning("A database constraint rejected a write", exc_info=True)
        return JSONResponse(
            status_code=409,
            content=AppError(
                "DATA_CONFLICT", "The data changed. Reload and try again.", 409
            ).body(),
        )

    @application.exception_handler(OperationalError)
    async def database_error(_request: Request, exc: OperationalError):
        busy = "locked" in str(exc).lower() or "busy" in str(exc).lower()
        logger.error("Database operation failed", exc_info=True)
        status = 503 if busy else 500
        return JSONResponse(
            status_code=status,
            content=AppError(
                "DATABASE_BUSY" if busy else "DATABASE_ERROR",
                "The database is busy. Please try again."
                if busy
                else "The database is not ready. Check migrations.",
                status,
            ).body(),
        )

    @application.exception_handler(Exception)
    async def unexpected_error(_request: Request, _exc: Exception):
        logger.exception("Unexpected application failure")
        return JSONResponse(
            status_code=500,
            content=AppError(
                "INTERNAL_ERROR", "Something went wrong. Please try again.", 500
            ).body(),
        )

    @application.get("/api/v1/health")
    def health():
        with application.state.engine.connect() as connection:
            connection.execute(text("SELECT count(*) FROM forms"))
        return {"status": "ok", "database": "ready"}

    return application


app = create_app()
