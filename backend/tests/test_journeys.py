from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4

import pytest


def uid():
    return str(uuid4())


def question(kind="short_text", title="Your name?", required=True):
    return {
        "id": uid(),
        "type": kind,
        "title": title,
        "description": "",
        "required": required,
        "settings": {"steps": 5} if kind == "rating" else {},
        "options": [{"id": uid(), "label": label} for label in ["First", "Second"]]
        if kind in {"multiple_choice", "dropdown"}
        else [],
    }


def make_form(client, questions=None):
    created = client.post("/api/v1/forms", json={"title": "Feedback"}).json()
    form_id = created["form"]["id"]
    definition = {
        "title": "Feedback",
        "questions": questions if questions is not None else [question()],
    }
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": 1, "draft": definition}
    )
    assert saved.status_code == 200, saved.text
    revision = saved.json()["revision"]
    published = client.post(
        f"/api/v1/forms/{form_id}/publish", json={"expected_revision": revision}
    )
    assert published.status_code == 201, published.text
    slug = created["form"]["public_slug"]
    public = client.get(f"/api/v1/public/forms/{slug}").json()
    return form_id, slug, revision, public


def submit(client, slug, public, values, key=None):
    return client.post(
        f"/api/v1/public/forms/{slug}/responses",
        json={
            "version_id": public["version_id"],
            "request_key": key or uid(),
            "answers": [
                {"question_id": item["id"], "value": value}
                for item, value in zip(public["definition"]["questions"], values, strict=True)
            ],
        },
    )


def test_complete_short_text_journey_and_results(client):
    form_id, slug, _revision, public = make_form(client)
    response = submit(client, slug, public, ["Ada"])
    assert response.status_code == 201, response.text
    detail = client.get(
        f"/api/v1/forms/{form_id}/responses/{response.json()['submission_id']}"
    ).json()
    assert detail["definition"]["questions"][0]["title"] == "Your name?"
    assert detail["answers"][0]["value"] == "Ada"
    assert client.get("/api/v1/forms").json()["items"][0]["response_count"] == 1


@pytest.mark.parametrize(
    ("kind", "value"),
    [
        ("short_text", "hello"),
        ("long_text", "line one\nline two"),
        ("email", "ada@example.com"),
        ("number", -2.5),
        ("yes_no", False),
        ("rating", 4),
        ("multiple_choice", "option"),
        ("dropdown", "option"),
    ],
)
def test_all_question_types(client, kind, value):
    form_id, slug, _revision, public = make_form(client, [question(kind)])
    if value == "option":
        value = public["definition"]["questions"][0]["options"][0]["id"]
    response = submit(client, slug, public, [value])
    assert response.status_code == 201, response.text
    detail = client.get(
        f"/api/v1/forms/{form_id}/responses/{response.json()['submission_id']}"
    ).json()
    assert detail["answers"][0]["value"] == value


@pytest.mark.parametrize(
    ("kind", "value"),
    [
        ("number", True),
        ("number", "21"),
        ("email", "invalid"),
        ("rating", 6),
        ("rating", 1.5),
        ("yes_no", 0),
        ("multiple_choice", "not-an-option"),
        ("short_text", "  "),
    ],
)
def test_invalid_answers_do_not_create_partial_rows(client, kind, value):
    form_id, slug, _revision, public = make_form(client, [question(kind)])
    response = submit(client, slug, public, [value])
    assert response.status_code == 422, response.text
    assert (
        response.json()["error"]["field_errors"][0]["question_id"]
        == public["definition"]["questions"][0]["id"]
    )
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 0


def test_history_survives_draft_deletion_and_old_version_can_finish(client):
    form_id, slug, revision, old = make_form(client)
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft",
        json={
            "expected_revision": revision,
            "draft": {"title": "New form", "questions": [question("rating", "Rate it")]},
        },
    ).json()
    client.post(f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved["revision"]})
    assert client.get(f"/api/v1/public/forms/{slug}").json()["definition"]["title"] == "New form"
    response = submit(client, slug, old, ["Original answer"])
    assert response.status_code == 201, response.text
    detail = client.get(
        f"/api/v1/forms/{form_id}/responses/{response.json()['submission_id']}"
    ).json()
    assert detail["definition"] == old["definition"]


def test_retry_after_unpublish_and_changed_payload_conflict(client):
    form_id, slug, _revision, public = make_form(client)
    key = uid()
    first = submit(client, slug, public, ["Ada"], key)
    client.post(f"/api/v1/forms/{form_id}/unpublish")
    assert client.get(f"/api/v1/public/forms/{slug}").status_code == 404
    repeated = submit(client, slug, public, ["Ada"], key)
    assert repeated.status_code == 200
    assert repeated.json() == first.json()
    assert submit(client, slug, public, ["Other"], key).status_code == 409
    assert submit(client, slug, public, ["New visitor"]).json()["error"]["code"] == "FORM_CLOSED"


def test_draft_revision_conflict_keeps_saved_contents(client):
    form_id, _slug, revision, _public = make_form(client)
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    draft["title"] = "Newer tab"
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    )
    assert saved.status_code == 200
    draft["title"] = "Stale tab"
    conflict = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    )
    assert conflict.status_code == 409
    assert conflict.json()["error"]["current_revision"] == revision + 1
    assert client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]["title"] == "Newer tab"


def test_reordering_preserves_ids_and_unique_positions(client):
    form_id, _slug, revision, _public = make_form(client, [question(), question("multiple_choice")])
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    ids = [item["id"] for item in draft["questions"]]
    draft["questions"].reverse()
    draft["questions"][0]["options"].reverse()
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    )
    assert saved.status_code == 200, saved.text
    assert [item["id"] for item in saved.json()["draft"]["questions"]] == ids[::-1]


def test_publication_reuses_revision_and_can_reactivate(client):
    form_id, slug, revision, public = make_form(client)
    for _ in range(2):
        repeated = client.post(
            f"/api/v1/forms/{form_id}/publish", json={"expected_revision": revision}
        )
        assert repeated.status_code == 200
        assert repeated.json()["version_id"] == public["version_id"]
        client.post(f"/api/v1/forms/{form_id}/unpublish")
    client.post(f"/api/v1/forms/{form_id}/publish", json={"expected_revision": revision})
    assert client.get(f"/api/v1/public/forms/{slug}").status_code == 200
    assert len(client.get(f"/api/v1/forms/{form_id}/versions").json()["items"]) == 1


def test_duplicate_has_fresh_ids_no_history_and_delete_cascades(client):
    form_id, slug, revision, public = make_form(client, [question("multiple_choice")])
    submit(client, slug, public, [public["definition"]["questions"][0]["options"][0]["id"]])
    original = client.get(f"/api/v1/forms/{form_id}/draft").json()
    clone = client.post(
        f"/api/v1/forms/{form_id}/duplicate", json={"expected_revision": revision}
    ).json()
    assert clone["form"]["is_published"] is False
    assert clone["form"]["response_count"] == 0
    assert clone["draft"]["questions"][0]["id"] != original["draft"]["questions"][0]["id"]
    assert (
        clone["draft"]["questions"][0]["options"][0]["id"]
        != original["draft"]["questions"][0]["options"][0]["id"]
    )
    assert client.delete(f"/api/v1/forms/{form_id}").status_code == 204
    assert client.get(f"/api/v1/public/forms/{slug}").status_code == 404
    assert client.get("/api/v1/forms").json()["total"] == 1


def test_foreign_draft_ids_cannot_be_reassigned(client):
    first, _slug, _rev, _public = make_form(client)
    second, _slug, revision, _public = make_form(client)
    draft = client.get(f"/api/v1/forms/{first}/draft").json()["draft"]
    response = client.put(
        f"/api/v1/forms/{second}/draft", json={"expected_revision": revision, "draft": draft}
    )
    assert response.status_code == 409


def test_incomplete_draft_saves_but_does_not_publish(client):
    created = client.post("/api/v1/forms", json={}).json()
    form_id = created["form"]["id"]
    draft = {"title": "", "questions": [question("multiple_choice", "")]}
    draft["questions"][0]["options"] = []
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": 1, "draft": draft}
    ).json()
    response = client.post(
        f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved["revision"]}
    )
    assert response.status_code == 422
    assert client.get(f"/api/v1/public/forms/{created['form']['public_slug']}").status_code == 404


@pytest.mark.parametrize("draft", [None, [], {"questions": None}, {"questions": [None]}])
def test_malformed_draft_returns_structured_validation_error(client, draft):
    created = client.post("/api/v1/forms", json={}).json()
    response = client.put(
        f"/api/v1/forms/{created['form']['id']}/draft",
        json={"expected_revision": 1, "draft": draft},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_summary_counts_skipped_false_zero_and_keeps_versions_separate(client):
    form_id, slug, revision, public = make_form(
        client, [question("yes_no", required=False), question("number", required=False)]
    )
    assert submit(client, slug, public, [False, 0]).status_code == 201
    assert submit(client, slug, public, [True, 4]).status_code == 201
    assert submit(client, slug, public, [None, None]).status_code == 201
    result = client.get(
        f"/api/v1/forms/{form_id}/summary", params={"version_id": public["version_id"]}
    ).json()
    boolean, numeric = result["questions"]
    assert result["response_count"] == 3
    assert boolean["answered_count"] == 2
    assert boolean["skipped_count"] == 1
    assert [item["percentage"] for item in boolean["distribution"]] == [50, 50]
    assert (numeric["minimum"], numeric["maximum"], numeric["average"]) == (0, 4, 2)
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft",
        json={
            "expected_revision": revision,
            "draft": {"title": "Replacement", "questions": [question("rating")]},
        },
    ).json()
    published = client.post(
        f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved["revision"]}
    ).json()
    fresh = client.get(
        f"/api/v1/forms/{form_id}/summary", params={"version_id": published["version_id"]}
    ).json()
    assert fresh["response_count"] == 0
    assert fresh["questions"][0]["average"] is None
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 3


def test_unrepresentable_number_returns_validation_error(client):
    form_id, slug, _revision, public = make_form(client, [question("number")])
    response = submit(client, slug, public, [10**1000])
    assert response.status_code == 422
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 0


def test_concurrent_saves_accept_one_revision_and_reject_the_other(client):
    form_id, _slug, revision, _public = make_form(client)
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    ready = Barrier(2)

    def save(title):
        ready.wait(timeout=5)
        return client.put(
            f"/api/v1/forms/{form_id}/draft",
            json={"expected_revision": revision, "draft": {**draft, "title": title}},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(save, ["One writer", "Other writer"]))
    assert sorted(response.status_code for response in responses) == [200, 409]
    winner = next(response.json() for response in responses if response.status_code == 200)
    assert client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"] == winner["draft"]


def test_concurrent_retries_return_one_persisted_submission(client):
    form_id, slug, _revision, public = make_form(client)
    key = uid()
    ready = Barrier(2)

    def send(_index):
        ready.wait(timeout=5)
        return submit(client, slug, public, ["Same response"], key)

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(send, range(2)))
    assert sorted(response.status_code for response in responses) == [200, 201]
    assert responses[0].json() == responses[1].json()
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 1


def test_csv_uses_historical_labels_and_quotes_user_text(client):
    import csv
    from io import StringIO

    form_id, slug, _revision, public = make_form(
        client, [question("short_text"), question("multiple_choice")]
    )
    option = public["definition"]["questions"][1]["options"][0]["id"]
    submit(client, slug, public, ['=SUM(1,2)\nquoted "text"', option])
    exported = client.get(
        f"/api/v1/forms/{form_id}/export.csv", params={"version_id": public["version_id"]}
    )
    assert exported.status_code == 200
    rows = list(csv.reader(StringIO(exported.text.lstrip("\ufeff"))))
    assert rows[1][3] == '\'=SUM(1,2)\nquoted "text"'
    assert rows[1][4] == "First"
    assert "attachment" in exported.headers["content-disposition"]


def test_customization_is_versioned_and_duplicate_is_independent(client):
    form_id, slug, revision, original = make_form(client)
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    draft["config"]["theme"]["background"] = "#123456"
    draft["config"]["ending"]["title"] = "Much appreciated"
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    ).json()
    assert client.get(f"/api/v1/public/forms/{slug}").json() == original
    client.post(f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved["revision"]})
    assert (
        client.get(f"/api/v1/public/forms/{slug}").json()["definition"]["config"] == draft["config"]
    )
    clone = client.post(
        f"/api/v1/forms/{form_id}/duplicate", json={"expected_revision": saved["revision"]}
    ).json()
    assert clone["draft"]["config"] == draft["config"]


def test_branching_skips_required_questions_and_remaps_copied_identifiers(client):
    first, skipped, last = question("yes_no"), question(), question("rating")
    first["rules"] = [{"value": True, "target": last["id"]}]
    form_id, slug, revision, public = make_form(client, [first, skipped, last])
    published_first, _skipped, published_last = public["definition"]["questions"]
    assert published_first["rules"][0]["target"] == published_last["id"]
    result = submit(client, slug, public, [True, None, 4])
    assert result.status_code == 201, result.text
    assert len(client.get(f"/api/v1/forms/{form_id}/responses").json()["items"][0]["answers"]) == 2
    assert submit(client, slug, public, [False, None, 4]).status_code == 422
    clone = client.post(
        f"/api/v1/forms/{form_id}/duplicate", json={"expected_revision": revision}
    ).json()["draft"]
    assert clone["questions"][0]["rules"][0]["target"] == clone["questions"][2]["id"]


def test_backward_branch_is_rejected_at_publication(client):
    form_id, _slug, revision, _public = make_form(client, [question("yes_no")])
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    draft["questions"][0]["rules"] = [{"value": True, "target": draft["questions"][0]["id"]}]
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    ).json()
    response = client.post(
        f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved["revision"]}
    )
    assert response.status_code == 422


def test_incomplete_ending_can_autosave_but_cannot_publish(client):
    form_id, _slug, revision, _public = make_form(client)
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    draft["config"]["ending"]["title"] = ""
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    )
    assert saved.status_code == 200
    response = client.post(
        f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved.json()["revision"]}
    )
    assert response.status_code == 422
    assert response.json()["error"]["field_errors"][0]["field"] == "config.ending.title"
