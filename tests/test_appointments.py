from datetime import datetime, timedelta

from fastapi.testclient import TestClient

from backend import appointments
from backend.api import app

client = TestClient(app)


def test_booking_flow(tmp_path, monkeypatch):
    monkeypatch.setattr(appointments, "STORE", tmp_path / "a.json")
    day = datetime.now(appointments.IST).date() + timedelta(days=1)
    while not appointments.free_slots("DOC-001", day):
        day += timedelta(days=1)
    body = {"name": "Test Person", "phone": "9876543210", "doctor_id": "DOC-001",
            "date": str(day), "time": appointments.free_slots("DOC-001", day)[0]}
    post = lambda b: client.post("/api/appointments", json=b)
    assert post({**body, "phone": "123"}).status_code == 422
    assert post({**body, "time": "03:00"}).status_code == 409
    assert post({**body, "date": "2020-01-01"}).status_code == 409
    first = post(body)
    assert first.status_code == 201
    assert post(body).status_code == 409
    assert client.post(f"/api/appointments/{first.json()['reference']}/cancel").status_code == 200
    assert post(body).status_code == 201
