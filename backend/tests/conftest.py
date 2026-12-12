import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import models  # noqa: F401
from app.database import Base, make_engine
from app.main import create_app


@pytest.fixture
def engine(tmp_path):
    database = make_engine(tmp_path / "test.db")
    Base.metadata.create_all(database)
    yield database
    database.dispose()


@pytest.fixture
def session(engine):
    with Session(engine) as value:
        yield value


@pytest.fixture
def client(tmp_path):
    application = create_app(tmp_path / "api.db")
    Base.metadata.create_all(application.state.engine)
    with TestClient(application) as value:
        yield value
    application.state.engine.dispose()
