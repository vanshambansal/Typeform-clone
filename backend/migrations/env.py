from logging.config import fileConfig

from alembic import context

from app import models  # noqa: F401 - register all metadata before autogeneration
from app.config import Settings
from app.database import Base, make_engine

config = context.config
if config.config_file_name:
    fileConfig(config.config_file_name)

settings = Settings()
engine = make_engine(settings.resolved_database_path)

if context.is_offline_mode():
    context.configure(url=engine.url, target_metadata=Base.metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
else:
    with engine.connect() as connection:
        # SQLite batch migrations rebuild referenced tables. Disable enforcement
        # only on this migration connection, then check every relationship before
        # committing and restore enforcement. App connections always keep it on.
        driver = connection.connection.driver_connection
        driver.execute("PRAGMA foreign_keys=OFF")
        try:
            context.configure(
                connection=connection, target_metadata=Base.metadata, render_as_batch=True
            )
            with context.begin_transaction():
                context.run_migrations()
            if connection.exec_driver_sql("PRAGMA foreign_key_check").fetchall():
                raise RuntimeError("Migration would leave broken database relationships.")
            connection.commit()
        finally:
            connection.rollback()
            driver.execute("PRAGMA foreign_keys=ON")
