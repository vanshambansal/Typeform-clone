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
