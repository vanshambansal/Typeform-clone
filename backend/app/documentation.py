"""Serve interactive API documentation without a third-party CDN."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.staticfiles import StaticFiles


def configure_documentation(application: FastAPI) -> None:
    assets = Path(__file__).resolve().parent / "static" / "docs"
    application.mount("/static/docs", StaticFiles(directory=assets), name="docs-assets")

    @application.get("/docs", include_in_schema=False)
    def documentation():
        return get_swagger_ui_html(
            openapi_url=application.openapi_url,
            title=f"{application.title} - API documentation",
            swagger_js_url="/static/docs/swagger-ui-bundle.js",
            swagger_css_url="/static/docs/swagger-ui.css",
            swagger_favicon_url="/static/docs/favicon-32x32.png",
            swagger_ui_parameters={"validatorUrl": None},
        )
