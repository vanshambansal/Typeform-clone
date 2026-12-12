from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Form, Question, Submission
from scripts.seed import seed_database


def test_seed_is_idempotent_and_preserves_unrelated_work(engine):
    path = engine.url.database
    with Session(engine) as session, session.begin():
        session.add(Form(public_slug="unrelated-work"))
    seed_database(path)
    seed_database(path)
    with Session(engine) as session:
        assert session.scalar(select(func.count(Form.id))) == 3
        assert session.scalar(select(func.count(Submission.id))) == 13
        assert set(session.scalars(select(Question.type))) == {
            "short_text",
            "long_text",
            "email",
            "number",
            "multiple_choice",
            "dropdown",
            "yes_no",
            "rating",
        }
