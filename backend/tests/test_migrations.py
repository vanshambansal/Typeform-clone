from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, text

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


def test_batch_upgrade_preserves_an_answered_historical_definition(tmp_path, monkeypatch):
    path = tmp_path / "historical.db"
    monkeypatch.setenv("DATABASE_PATH", str(path))
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    command.upgrade(config, "0002_customization")
    engine = make_engine(path)
    with engine.begin() as connection:
        connection.execute(
            text("INSERT INTO forms VALUES ('form','slug','2026-01-01','2026-01-01')")
        )
        connection.execute(
            text(
                "INSERT INTO form_versions (id,form_id,kind,version_number,content_revision,title,is_active,created_at,published_at,config_json) VALUES ('version','form','published',1,1,'Historical form',1,'2026-01-01','2026-01-01','{}')"
            )
        )
        connection.execute(
            text(
                "INSERT INTO questions (id,form_version_id,position,type,title,description,required,settings_json,rules_json) VALUES ('question','version',0,'short_text','Original question','',1,'{}','[]')"
            )
        )
        connection.execute(
            text("INSERT INTO submissions VALUES ('submission','version','key','2026-01-01')")
        )
        connection.execute(
            text(
                "INSERT INTO answers (submission_id,question_id,form_version_id,text_value) VALUES ('submission','question','version','Preserved answer')"
            )
        )
    engine.dispose()
    command.upgrade(config, "head")
    engine = make_engine(path)
    with engine.connect() as connection:
        assert (
            connection.execute(text("SELECT text_value FROM answers")).scalar()
            == "Preserved answer"
        )
        assert (
            connection.execute(text("SELECT title FROM questions")).scalar() == "Original question"
        )
        assert connection.exec_driver_sql("PRAGMA foreign_key_check").all() == []
        assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1
    engine.dispose()
