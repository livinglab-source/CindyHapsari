from pydantic import BaseModel
from typing import List, Optional

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str

class SettingsUpdateRequest(BaseModel):
    spreadsheet_url: str

class TelemetryRow(BaseModel):
    time: str
    suhu: float
    ph: float
    tds: float

class PredictResponse(BaseModel):
    dates: List[str]
    historySuhu: List[Optional[float]]
    forecastSuhu: List[Optional[float]]
    historyPh: List[Optional[float]]
    forecastPh: List[Optional[float]]
    historyTds: List[Optional[float]]
    forecastTds: List[Optional[float]]
    boundaryIdx: int
