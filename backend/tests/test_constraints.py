import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.models import Answer, Form, FormVersion, Question, QuestionOption, Submission
from app.models.definition import utc_now


def published(session, form_id, number):
    version = FormVersion(
        form_id=form_id,
        kind="published",
        version_number=number,
        content_revision=number,
        title="Published",
        is_active=True,
        published_at=utc_now(),
    )
    session.add(version)
    session.flush()
    return version


def test_foreign_keys_enabled_on_each_connection(engine):
    with engine.connect() as first, engine.connect() as second:
        assert first.scalar(text("PRAGMA foreign_keys")) == 1
        assert second.scalar(text("PRAGMA foreign_keys")) == 1


def test_cannot_have_two_active_publications(session):
    form = Form()
    session.add(form)
    session.flush()
    published(session, form.id, 1)
    with pytest.raises(IntegrityError):
        published(session, form.id, 2)


def test_answer_cannot_reference_question_from_different_version(session):
    form = Form()
    session.add(form)
    session.flush()
    first = published(session, form.id, 1)
    first.is_active = False
    session.flush()
    second = published(session, form.id, 2)
    question = Question(form_version_id=second.id, position=0, type="short_text")
    response = Submission(form_version_id=first.id, request_key="retry")
    session.add_all([question, response])
    session.flush()
    session.add(
        Answer(
            submission_id=response.id,
            question_id=question.id,
            form_version_id=first.id,
            text_value="Invalid link",
        )
    )
    with pytest.raises(IntegrityError):
        session.flush()


def test_option_must_belong_to_answered_question(session):
    form = Form()
    session.add(form)
    session.flush()
    version = published(session, form.id, 1)
    questions = [
        Question(form_version_id=version.id, position=i, type="multiple_choice") for i in range(2)
    ]
    session.add_all(questions)
    session.flush()
    option = QuestionOption(question_id=questions[1].id, position=0, label="Other question")
    response = Submission(form_version_id=version.id, request_key="retry")
    session.add_all([option, response])
    session.flush()
    session.add(
        Answer(
            submission_id=response.id,
            question_id=questions[0].id,
            form_version_id=version.id,
            selected_option_id=option.id,
        )
    )
    with pytest.raises(IntegrityError):
        session.flush()


def test_health_checks_migrated_database(client):
    assert client.get("/api/v1/health").json() == {"status": "ok", "database": "ready"}
