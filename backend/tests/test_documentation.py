import re


def test_swagger_assets_are_local_and_openapi_remains_available(client):
    response = client.get("/docs")
    assert response.status_code == 200
    urls = re.findall(r'(?:src|href)="([^"]+)"', response.text)
    assert len(urls) == 3
    assert all(url.startswith("/static/docs/") for url in urls)
    for url in urls:
        asset = client.get(url)
        assert asset.status_code == 200
        assert len(asset.content) > 100
    assert '"validatorUrl": null' in response.text
    schema = client.get("/openapi.json").json()
    assert "/docs" not in schema["paths"]
    assert "/api/v1/forms" in schema["paths"]
