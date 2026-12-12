from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect

from app.database import make_engine


def test_migration_upgrade_and_downgrade(tmp_path, monkeypatch):
    path = tmp_path / "migrations.db"
    monkeypatch.setenv("DATABASE_PATH", str(path))
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    command.upgrade(config, "head")
    engine = make_engine(path)
    assert {
        "forms",
        "form_versions",
        "questions",
        "question_options",
        "submissions",
        "answers",
    } <= set(inspect(engine).get_table_names())
    engine.dispose()
    command.downgrade(config, "base")
    engine = make_engine(path)
    assert inspect(engine).get_table_names() == ["alembic_version"]
    engine.dispose()
