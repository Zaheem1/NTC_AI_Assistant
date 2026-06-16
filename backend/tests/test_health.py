from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_healthz():
    res = client.get("/api/v1/healthz")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_version():
    res = client.get("/api/v1/version")
    assert res.status_code == 200
    assert "version" in res.json()
