import csv
from io import StringIO

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Answer, Submission
from app.services.definitions import iso_timestamp, read_definition
from app.services.results import get_version
from app.services.submissions import read_answer


def safe_cell(value):
    # Quotes alone do not stop spreadsheets from executing user-supplied formulas.
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


def export_responses(session: Session, form_id: str, version_id: str) -> str:
    version = get_version(session, form_id, version_id)
    definition = read_definition(session, version)
    answers = {}
    for answer in session.scalars(select(Answer).where(Answer.form_version_id == version.id)):
        answers.setdefault(answer.submission_id, {})[answer.question_id] = read_answer(answer)
    output = StringIO(newline="")
    writer = csv.writer(output)
    writer.writerow(
        [
            "Response ID",
            "Submitted at (UTC)",
            "Version",
            *[safe_cell(f"{i + 1}. {q['title']}") for i, q in enumerate(definition["questions"])],
        ]
    )
    for submission in session.scalars(
        select(Submission)
        .where(Submission.form_version_id == version.id)
        .order_by(Submission.submitted_at, Submission.id)
    ):
        cells = []
        for question in definition["questions"]:
            value = answers.get(submission.id, {}).get(question["id"], "")
            if question["type"] in {"multiple_choice", "dropdown"}:
                value = next((o["label"] for o in question["options"] if o["id"] == value), "")
            elif type(value) is bool:
                value = "Yes" if value else "No"
            elif isinstance(value, dict):
                value = value.get("name", "")
            cells.append(safe_cell(value))
        writer.writerow(
            [submission.id, iso_timestamp(submission.submitted_at), version.version_number, *cells]
        )
    return "\ufeff" + output.getvalue()
