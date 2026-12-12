from test_journeys import make_form, question, submit


def test_form_sorting_paginates_and_preserves_workspace_totals(client):
    forms = [
        client.post("/api/v1/forms", json={"title": title}).json()
        for title in ["Zebra", "alpha", "Beta"]
    ]
    listing = client.get("/api/v1/forms", params={"sort": "name", "page_size": 2}).json()
    assert [item["title"] for item in listing["items"]] == ["alpha", "Beta"]
    assert (listing["total"], listing["workspace_total"], listing["total_response_count"]) == (
        3,
        3,
        0,
    )
    assert (
        client.get("/api/v1/forms", params={"sort": "name", "page": 2, "page_size": 2}).json()[
            "items"
        ][0]["title"]
        == "Zebra"
    )
    assert (
        client.get("/api/v1/forms", params={"sort": "created"}).json()["items"][0]["title"]
        == "Beta"
    )
    client.patch(
        f"/api/v1/forms/{forms[0]['form']['id']}",
        json={"expected_revision": 1, "title": "Zebra revised"},
    )
    assert client.get("/api/v1/forms").json()["items"][0]["title"] == "Zebra revised"
    filtered = client.get("/api/v1/forms", params={"search": "alpha"}).json()
    assert (filtered["total"], filtered["workspace_total"]) == (1, 3)
    assert client.get("/api/v1/forms", params={"sort": "unknown"}).status_code == 422


def test_response_search_uses_historical_labels_and_filters_before_pagination(client):
    form_id, slug, _, public = make_form(
        client, [question(), question("multiple_choice"), question("yes_no"), question("number")]
    )
    options = public["definition"]["questions"][1]["options"]
    first = submit(
        client, slug, public, ["sample 50%_complete", options[0]["id"], False, 12.5]
    ).json()["submission_id"]
    second = submit(client, slug, public, ["sample quiet", options[1]["id"], True, 99]).json()[
        "submission_id"
    ]
    make_form(client)
    path = f"/api/v1/forms/{form_id}/responses"
    for term in ["%_", "First", "No", "12.5"]:
        result = client.get(
            path, params={"search": term, "version_id": public["version_id"]}
        ).json()
        assert result["total"] == 1
        assert result["items"][0]["id"] == first
    result = client.get(path, params={"search": "sample", "page_size": 1, "page": 2}).json()
    assert result["total"] == 2
    assert result["items"][0]["id"] == first
    assert client.get(path, params={"search": "Yes"}).json()["items"][0]["id"] == second
    assert client.get(path, params={"search": "missing"}).json()["total"] == 0


def test_text_settings_are_versioned_and_enforced_on_submission(client):
    item = question()
    item["settings"] = {"max_length": 3, "placeholder": "Your first name"}
    form_id, slug, revision, public = make_form(client, [item])
    assert public["definition"]["questions"][0]["settings"] == item["settings"]
    assert submit(client, slug, public, ["Long name"]).status_code == 422
    assert submit(client, slug, public, ["Ada"]).status_code == 201
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    draft["questions"][0]["settings"]["max_length"] = 20
    saved = client.put(
        f"/api/v1/forms/{form_id}/draft", json={"expected_revision": revision, "draft": draft}
    ).json()
    client.post(f"/api/v1/forms/{form_id}/publish", json={"expected_revision": saved["revision"]})
    assert submit(client, slug, public, ["Long name"]).status_code == 422
    updated = client.get(f"/api/v1/public/forms/{slug}").json()
    assert submit(client, slug, updated, ["Long name"]).status_code == 201


def test_invalid_text_settings_are_rejected_without_a_server_error(client):
    form_id, _, revision, _ = make_form(client)
    draft = client.get(f"/api/v1/forms/{form_id}/draft").json()["draft"]
    for settings in [
        {"max_length": None},
        {"max_length": True},
        {"max_length": 0},
        {"max_length": 1001},
        {"placeholder": None},
        {"placeholder": "x" * 201},
    ]:
        draft["questions"][0]["settings"] = settings
        assert (
            client.put(
                f"/api/v1/forms/{form_id}/draft",
                json={"expected_revision": revision, "draft": draft},
            ).status_code
            == 422
        )
