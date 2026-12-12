"""Idempotent sample data. Run explicitly with `python -m scripts.seed`."""

from datetime import timedelta
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

from sqlalchemy.orm import Session

from app.config import Settings
from app.database import make_engine, write_transaction
from app.models import Form, FormVersion
from app.models.definition import new_id, utc_now
from app.schemas.forms import AnswerInput, DraftInput
from app.services.definitions import copy_definition, read_definition
from app.services.submissions import insert_submission
from app.validation.answers import normalise_answers, validate_publication


def sample_question(
    kind: str,
    title: str,
    required: bool = True,
    options: list[str] | None = None,
    description: str = "",
) -> dict:
    return {
        "id": new_id(),
        "type": kind,
        "title": title,
        "description": description,
        "required": required,
        "settings": {"steps": 5} if kind == "rating" else {},
        "options": [{"id": new_id(), "label": label} for label in options or []],
    }


def fixtures() -> list[tuple[str, dict, list[list]]]:
    feedback = {
        "title": "Customer feedback",
        "questions": [
            sample_question(
                "short_text",
                "First things first, what’s your name?",
                description="We like to put a name to a conversation.",
            ),
            sample_question(
                "email",
                "And your email address?",
                required=False,
                description="Only if you’d like us to follow up.",
            ),
            sample_question(
                "multiple_choice",
                "What brought you here?",
                options=["Exploring the product", "Getting some support", "A little of both"],
            ),
            sample_question(
                "rating",
                "How was your experience?",
                description="From “room to grow” to “made my day”.",
            ),
            sample_question(
                "long_text",
                "Anything you’d like us to know?",
                required=False,
                description="The little details make a big difference.",
            ),
            sample_question("yes_no", "Would you recommend us to a friend?"),
        ],
    }
    names = ["Alex", "Jordan", "Sam", "Taylor", "Morgan", "Riley", "Casey", "Jamie"]
    comments = [
        "Thoughtful and easy to use.",
        "A little more guidance would help.",
        "Loved how simple it felt.",
        "The support team was great.",
        "Looking forward to what comes next.",
        "A good experience overall.",
        "The details really make a difference.",
        "Exactly what I was looking for.",
    ]
    feedback_rows = [
        [
            name,
            f"{name.lower()}@example.com",
            index % 3,
            [5, 3, 5, 4, 4, 5, 4, 5][index],
            comments[index],
            index != 1,
        ]
        for index, name in enumerate(names)
    ]
    event = {
        "title": "Event registration",
        "questions": [
            sample_question("short_text", "Hey there. What’s your name?"),
            sample_question("email", "Where should we send your invitation?"),
            sample_question(
                "dropdown",
                "Which session speaks to you?",
                options=[
                    "Designing better conversations",
                    "From feedback to action",
                    "Building with curiosity",
                ],
            ),
            sample_question(
                "number",
                "How many of our events have you attended?",
                description="First time? Zero is a perfectly good answer.",
            ),
            sample_question("yes_no", "Would you like a reminder before the event?"),
            sample_question("long_text", "Anything else we should know?", required=False),
        ],
    }
    event_rows = [
        [
            name,
            f"{name.lower()}@example.com",
            index % 3,
            index,
            index % 2 == 0,
            "Excited to join!" if index % 2 == 0 else None,
        ]
        for index, name in enumerate(names[:5])
    ]
    return [
        ("customer-feedback", feedback, feedback_rows),
        ("event-registration", event, event_rows),
    ]


def seed_database(path: Path | None = None) -> list[str]:
    engine = make_engine(Path(path) if path else Settings().resolved_database_path)
    messages = []
    for slug, source, rows in fixtures():
        form_id = str(uuid5(NAMESPACE_URL, f"typeform-clone/demo/{slug}"))
        with Session(engine, expire_on_commit=False) as session, write_transaction(session):
            if session.get(Form, form_id):
                messages.append(f"Kept existing {slug}")
                continue
            start = utc_now() - timedelta(days=7)
            form = Form(
                id=form_id,
                public_slug=str(uuid5(NAMESPACE_URL, f"typeform-clone/public/{slug}")),
                created_at=start,
                updated_at=start + timedelta(days=1),
            )
            session.add(form)
            session.flush()
            draft = FormVersion(
                form_id=form.id, kind="draft", title=source["title"], created_at=start
            )
            session.add(draft)
            session.flush()
            copy_definition(session, source, draft)
            validate_publication(DraftInput.model_validate(read_definition(session, draft)))
            version = FormVersion(
                form_id=form.id,
                kind="published",
                version_number=1,
                content_revision=1,
                title=source["title"],
                is_active=True,
                created_at=start + timedelta(days=1),
                published_at=start + timedelta(days=1),
            )
            session.add(version)
            session.flush()
            copy_definition(session, read_definition(session, draft), version)
            definition = read_definition(session, version)
            for row_index, values in enumerate(rows):
                supplied = []
                for question, value in zip(definition["questions"], values, strict=True):
                    if question["type"] in {"multiple_choice", "dropdown"}:
                        value = question["options"][value]["id"]
                    supplied.append(AnswerInput(question_id=question["id"], value=value))
                answers = normalise_answers(definition, supplied)
                submission = insert_submission(session, version, new_id(), answers, definition)
                submission.submitted_at = start + timedelta(days=2, hours=row_index * 5)
            messages.append(f"Created {source['title']} with {len(rows)} responses")
    engine.dispose()
    return messages


if __name__ == "__main__":
    for message in seed_database():
        print(message)
