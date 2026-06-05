import pytest
from unittest.mock import MagicMock
import time
from routers.scheduler import scheduler_status

def test_get_scheduler_status(client):
    response = client.get("/api/scheduler/status")
    assert response.status_code == 200
    data = response.json()
    assert "running" in data
    assert "progress" in data
    assert "logs" in data

def test_get_scheduler_history(client):
    response = client.get("/api/scheduler/history")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)

def test_run_scheduler_success(client, monkeypatch):
    # Reset global scheduler status to prevent contamination from other tests
    scheduler_status["running"] = False
    scheduler_status["progress"] = 0
    scheduler_status["logs"] = []

    monkeypatch.setattr("routers.scheduler.retrain_all", lambda *args, **kwargs: True)
    monkeypatch.setattr("routers.scheduler.predict_all", lambda *args, **kwargs: {
        "suhu": [28.0, 28.0, 28.0],
        "ph": [7.0, 7.0, 7.0],
        "tds": [300, 300, 300]
    })
    
    class MockResponse:
        status_code = 200
        text = "Waktu,Suhu,pH,TDS\n2026-05-29 12:00,28.5,7.5,350\n2026-05-29 13:00,28.7,7.4,360"
    monkeypatch.setattr("requests.get", lambda *args, **kwargs: MockResponse())
    
    response = client.post("/api/scheduler/run")
    assert response.status_code == 200
    assert response.json()["status"] == "running"
    
    # Wait briefly to let the background thread kick off
    time.sleep(0.1)
    status_response = client.get("/api/scheduler/status")
    assert status_response.status_code == 200
