from fastapi.testclient import TestClient

from app.nha_thuoc import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200 and res.json() == {"status": "UP"}


def test_khong_co_duong_dan_chan_doan():
    assert client.post("/predict", json={}).status_code == 404  # L3
