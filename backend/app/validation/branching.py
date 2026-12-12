"""Small, deterministic branching: equality rules, forward jumps, no cycles."""

from app.errors import AppError


def validate_rules(questions: list[dict]) -> None:
    positions = {question["id"]: index for index, question in enumerate(questions)}
    errors = []
    for index, question in enumerate(questions):
        seen = set()
        for rule in question.get("rules", []):
            value, target = rule["value"], rule["target"]
            valid_value = (question["type"] == "yes_no" and type(value) is bool) or (
                question["type"] in {"multiple_choice", "dropdown"}
                and isinstance(value, str)
                and value in {option["id"] for option in question["options"]}
            )
            if (
                not valid_value
                or value in seen
                or (target != "end" and positions.get(target, -1) <= index)
            ):
                errors.append(
                    {
                        "question_id": question["id"],
                        "field": "rules",
                        "message": "Logic needs a unique available answer and a later question or ending.",
                    }
                )
            seen.add(value)
    if errors:
        raise AppError(
            "INVALID_LOGIC", "Review your question logic before publishing.", field_errors=errors
        )


def question_path(definition: dict, values: dict) -> list[dict]:
    questions = definition["questions"]
    positions = {question["id"]: index for index, question in enumerate(questions)}
    path, index = [], 0
    while index < len(questions):
        question = questions[index]
        path.append(question)
        rule = next(
            (
                rule
                for rule in question.get("rules", [])
                if rule["value"] == values.get(question["id"])
            ),
            None,
        )
        if rule and rule["target"] == "end":
            break
        index = positions[rule["target"]] if rule else index + 1
    return path
