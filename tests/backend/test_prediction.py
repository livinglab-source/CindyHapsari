import pytest
from unittest.mock import MagicMock

def test_get_prediction(client, monkeypatch):
    mock_predict = MagicMock(return_value={
        "suhu": [28.5, 28.0, 27.5],
        "ph": [7.5, 7.3, 7.1],
        "tds": [355, 360, 365]
    })
    monkeypatch.setattr("routers.prediksi.predict_all", mock_predict)
    
    class MockResponse:
        status_code = 200
        text = "Waktu,Suhu,pH,TDS\n2026-05-29 12:00,28.5,7.5,350\n2026-05-29 13:00,28.7,7.4,360"
    monkeypatch.setattr("requests.get", lambda *args, **kwargs: MockResponse())

    response = client.get("/api/prediksi")
    assert response.status_code == 200
    data = response.json()
    assert "dates" in data
    assert len(data["dates"]) == 8
    assert data["forecastSuhu"][5:] == [28.5, 28.0, 27.5]

def test_get_prediction_status(client):
    response = client.get("/api/prediksi/status")
    assert response.status_code == 200
    data = response.json()
    assert "rmse" in data
    assert "mae" in data
    assert "last_run" in data
