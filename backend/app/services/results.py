from collections import Counter, defaultdict
from statistics import mean

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session

from app.errors import AppError
from app.models import Answer, FormVersion, QuestionOption, Submission
from app.services.definitions import get_form, iso_timestamp, read_definition
from app.services.submissions import read_answer


def get_version(session: Session, form_id: str, version_id: str) -> FormVersion:
    get_form(session, form_id)
    version = session.get(FormVersion, version_id)
    if version is None or version.form_id != form_id or version.kind != "published":
        raise AppError("VERSION_NOT_FOUND", "This published version could not be found.", 404)
    return version


def versions(session: Session, form_id: str) -> dict:
    get_form(session, form_id)
    counts = dict(
        session.execute(
            select(Submission.form_version_id, func.count(Submission.id)).group_by(
                Submission.form_version_id
            )
        ).all()
    )
    rows = session.scalars(
        select(FormVersion)
        .where(FormVersion.form_id == form_id, FormVersion.kind == "published")
        .order_by(FormVersion.version_number.desc())
    ).all()
    return {
        "items": [
            {
                "id": version.id,
                "version_number": version.version_number,
                "title": version.title,
                "is_active": version.is_active,
                "published_at": iso_timestamp(version.published_at),
                "response_count": counts.get(version.id, 0),
            }
            for version in rows
        ]
    }


def list_responses(
    session: Session,
    form_id: str,
    version_id: str | None,
    page: int,
    page_size: int,
    search: str = "",
) -> dict:
    get_form(session, form_id)
    version = get_version(session, form_id, version_id) if version_id else None
    statement = (
        select(Submission, FormVersion.version_number)
        .join(FormVersion, FormVersion.id == Submission.form_version_id)
        .where(FormVersion.form_id == form_id)
    )
    if version:
        statement = statement.where(Submission.form_version_id == version.id)
    if search.strip():
        term = search.strip()
        matches = [
            Answer.text_value.contains(term, autoescape=True),
            QuestionOption.label.contains(term, autoescape=True),
            cast(Answer.number_value, String).contains(term, autoescape=True),
            cast(Answer.file_value, String).contains(term, autoescape=True),
        ]
        if term.lower() in {"yes", "no"}:
            matches.append(Answer.boolean_value == (1 if term.lower() == "yes" else 0))
        matching_answers = (
            select(Answer.submission_id)
            .outerjoin(QuestionOption, QuestionOption.id == Answer.selected_option_id)
            .where(or_(*matches))
        )
        statement = statement.where(Submission.id.in_(matching_answers))
    total = session.scalar(select(func.count()).select_from(statement.subquery()))
    rows = session.execute(
        statement.order_by(Submission.submitted_at.desc(), Submission.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    grouped = defaultdict(list)
    if rows:
        answers = session.scalars(
            select(Answer).where(
                Answer.submission_id.in_([submission.id for submission, _number in rows])
            )
        )
        for answer in answers:
            grouped[answer.submission_id].append(
                {"question_id": answer.question_id, "value": read_answer(answer)}
            )
    return {
        "items": [
            {
                "id": submission.id,
                "version_id": submission.form_version_id,
                "version_number": number,
                "submitted_at": iso_timestamp(submission.submitted_at),
                "answers": grouped[submission.id],
            }
            for submission, number in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "definition": read_definition(session, version) if version else None,
    }


def response_detail(session: Session, form_id: str, submission_id: str) -> dict:
    pair = session.execute(
        select(Submission, FormVersion)
        .join(FormVersion, FormVersion.id == Submission.form_version_id)
        .where(Submission.id == submission_id, FormVersion.form_id == form_id)
    ).first()
    if pair is None:
        raise AppError("RESPONSE_NOT_FOUND", "This response could not be found.", 404)
    submission, version = pair
    answers = session.scalars(select(Answer).where(Answer.submission_id == submission.id)).all()
    return {
        "id": submission.id,
        "version_id": version.id,
        "version_number": version.version_number,
        "submitted_at": iso_timestamp(submission.submitted_at),
        "definition": read_definition(session, version),
        "answers": [
            {"question_id": answer.question_id, "value": read_answer(answer)} for answer in answers
        ],
    }


def summary(session: Session, form_id: str, version_id: str) -> dict:
    version = get_version(session, form_id, version_id)
    definition = read_definition(session, version)
    total = session.scalar(
        select(func.count(Submission.id)).where(Submission.form_version_id == version.id)
    )
    values = defaultdict(list)
    for answer in session.scalars(select(Answer).where(Answer.form_version_id == version.id)):
        values[answer.question_id].append(read_answer(answer))
    output = []
    for question in definition["questions"]:
        answers = values[question["id"]]
        counts = Counter(value for value in answers if not isinstance(value, dict))
        choices = []
        if question["type"] in {"multiple_choice", "dropdown"}:
            choices = [(option["id"], option["label"]) for option in question["options"]]
        elif question["type"] == "yes_no":
            choices = [(True, "Yes"), (False, "No")]
        elif question["type"] == "rating":
            choices = [
                (number, str(number)) for number in range(1, question["settings"]["steps"] + 1)
            ]
        item = {
            "question_id": question["id"],
            "title": question["title"],
            "type": question["type"],
            "answered_count": len(answers),
            "skipped_count": total - len(answers),
            "distribution": [
                {
                    "value": value,
                    "label": label,
                    "count": counts[value],
                    "percentage": round(counts[value] / len(answers) * 100, 2) if answers else 0,
                }
                for value, label in choices
            ],
        }
        if question["type"] in {"number", "rating"}:
            item.update(
                average=mean(answers) if answers else None,
                minimum=min(answers) if answers else None,
                maximum=max(answers) if answers else None,
            )
        output.append(item)
    return {
        "version_id": version.id,
        "version_number": version.version_number,
        "response_count": total,
        "questions": output,
    }
