import base64

from test_journeys import make_form, question, submit, uid


def file_answer(raw=b"%PDF-1.4\nA small fixture", name="note.pdf", content_type="application/pdf"):
    return {"name": name, "content_type": content_type, "data": base64.b64encode(raw).decode()}


def test_file_response_is_downloadable_retry_safe_and_deleted_with_form(client):
    form_id, slug, _revision, public = make_form(client, [question("file_upload")])
    key = uid()
    payload = file_answer()
    first = submit(client, slug, public, [payload], key)
    assert first.status_code == 201, first.text
    assert submit(client, slug, public, [payload], key).status_code == 200
    response_id = first.json()["submission_id"]
    question_id = public["definition"]["questions"][0]["id"]
    path = f"/api/v1/forms/{form_id}/responses/{response_id}/files/{question_id}"
    download = client.get(path)
    assert download.content == base64.b64decode(payload["data"])
    assert download.headers["x-content-type-options"] == "nosniff"
    assert "attachment" in download.headers["content-disposition"]
    detail = client.get(f"/api/v1/forms/{form_id}/responses/{response_id}").json()
    assert detail["answers"][0]["value"]["name"] == "note.pdf"
    assert "data" not in detail["answers"][0]["value"]
    assert (
        client.get(
            f"/api/v1/forms/{form_id}/summary", params={"version_id": public["version_id"]}
        ).status_code
        == 200
    )
    other, _slug, _revision, _public = make_form(client)
    assert client.get(path.replace(form_id, other)).status_code == 404
    assert client.delete(f"/api/v1/forms/{form_id}").status_code == 204
    assert client.get(path).status_code == 404


def test_invalid_files_and_incomplete_submissions_create_no_rows(client):
    form_id, slug, _revision, public = make_form(client, [question("file_upload"), question()])
    for value in [
        file_answer(raw=b"bad content"),
        file_answer(name="../note.pdf"),
        file_answer(raw=b"%PDF-" + b"x" * (2 * 1024 * 1024)),
        {"name": "note.pdf", "content_type": "application/pdf", "data": "not base64"},
    ]:
        assert submit(client, slug, public, [value, "Name"]).status_code == 422
    assert submit(client, slug, public, [file_answer(), None]).status_code == 422
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 0


def test_partial_progress_resumes_then_completes_without_becoming_two_responses(client):
    form_id, slug, _revision, public = make_form(client, [question(), question("email")])
    session_id = uid()
    payload = {
        "version_id": public["version_id"],
        "session_id": session_id,
        "answers": [{"question_id": public["definition"]["questions"][0]["id"], "value": "Ada"}],
    }
    for _ in range(2):
        assert client.post(f"/api/v1/public/forms/{slug}/sessions", json=payload).status_code == 200
    progress = client.get(f"/api/v1/public/forms/{slug}/sessions/{session_id}").json()
    assert progress["answers"][0]["value"] == "Ada"
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 0
    stats = client.get(f"/api/v1/forms/{form_id}/activity").json()
    assert (stats["started_count"], stats["partial_count"], stats["completion_rate"]) == (1, 1, 0)
    assert client.get("/api/v1/forms").json()["items"][0]["completion_rate"] == 0
    detail = client.get(f"/api/v1/forms/{form_id}/partials/{session_id}").json()
    assert detail["definition"] == public["definition"]
    completed = client.post(
        f"/api/v1/public/forms/{slug}/responses",
        json={
            "version_id": public["version_id"],
            "session_id": session_id,
            "request_key": uid(),
            "answers": [
                *payload["answers"],
                {
                    "question_id": public["definition"]["questions"][1]["id"],
                    "value": "ada@example.com",
                },
            ],
        },
    )
    assert completed.status_code == 201, completed.text
    # An already in-flight progress save must not reopen a completed response.
    client.post(f"/api/v1/public/forms/{slug}/sessions", json=payload)
    stats = client.get(f"/api/v1/forms/{form_id}/activity").json()
    assert (stats["started_count"], stats["partial_count"], stats["completion_rate"]) == (1, 0, 100)
    assert client.get("/api/v1/forms").json()["items"][0]["completion_rate"] == 100
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 1


def test_partial_sessions_do_not_cross_forms_or_closed_versions(client):
    first, slug, _revision, public = make_form(client)
    other, other_slug, _revision, other_public = make_form(client)
    session_id = uid()
    payload = {"version_id": public["version_id"], "session_id": session_id, "answers": []}
    assert client.post(f"/api/v1/public/forms/{slug}/sessions", json=payload).status_code == 200
    assert client.get(f"/api/v1/forms/{other}/partials/{session_id}").status_code == 404
    assert client.get(f"/api/v1/public/forms/{other_slug}/sessions/{session_id}").status_code == 404
    payload["version_id"] = other_public["version_id"]
    assert (
        client.post(f"/api/v1/public/forms/{other_slug}/sessions", json=payload).status_code == 409
    )
    client.post(f"/api/v1/forms/{first}/unpublish")
    assert client.get(f"/api/v1/public/forms/{slug}/sessions/{session_id}").status_code == 409


def test_existing_completed_responses_do_not_invent_tracked_starts(client):
    form_id, slug, _revision, public = make_form(client)
    submit(client, slug, public, ["Legacy result"])
    stats = client.get(f"/api/v1/forms/{form_id}/activity").json()
    assert stats["started_count"] == 0
    assert stats["completion_rate"] is None


def test_malformed_file_type_is_a_validation_error(client):
    form_id, slug, _revision, public = make_form(client, [question("file_upload")])
    value = file_answer()
    value["content_type"] = []
    assert submit(client, slug, public, [value]).status_code == 422
    assert client.get(f"/api/v1/forms/{form_id}/responses").json()["total"] == 0
