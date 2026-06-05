import pytest
from database import AppSettings
from routers.auth import create_jwt_token

def test_get_config(client):
    response = client.get("/api/telemetri/config")
    assert response.status_code == 200
    data = response.json()
    assert "spreadsheet_url" in data
    assert data["spreadsheet_url"] == "https://docs.google.com/spreadsheets/d/1ymZ3k1i_0T5CZXGXMAeOuUoKriFVW8uKABssIjGsX6A/edit?usp=sharing"

def test_update_config_unauthorized(client):
    response = client.post(
        "/api/telemetri/config",
        json={"spreadsheet_url": "https://docs.google.com/spreadsheets/d/another-id/edit"}
    )
    assert response.status_code == 401

def test_update_config_success(client, db_session):
    token = create_jwt_token({"sub": "admin@livinglab.com"})
    headers = {"Authorization": f"Bearer {token}"}
    
    new_url = "https://docs.google.com/spreadsheets/d/1ymZ3k1i_0T5CZXGXMAeOuUoKriFVW8uKABssIjGsX6A/edit"
    response = client.post(
        "/api/telemetri/config",
        json={"spreadsheet_url": new_url},
        headers=headers
    )
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    
    # Check that database is updated
    setting = db_session.query(AppSettings).filter(AppSettings.key == "spreadsheet_url").first()
    assert setting is not None
    assert setting.value == new_url

def test_get_telemetry_mocked(client, db_session, monkeypatch):
    class MockResponse:
        status_code = 200
        text = "Waktu,Suhu,pH,TDS\n2026-05-29 12:00,28.5,7.5,350\n2026-05-29 13:00,28.7,7.4,360"
        
    def mock_get(*args, **kwargs):
        return MockResponse()
        
    monkeypatch.setattr("requests.get", mock_get)
    
    response = client.get("/api/telemetri")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert data[0]["time"] == "2026-05-29 12:00"
    assert data[0]["suhu"] == 28.5
    assert data[0]["ph"] == 7.5
    assert data[0]["tds"] == 350.0
