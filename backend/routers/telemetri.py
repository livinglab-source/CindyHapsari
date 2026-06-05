from fastapi import APIRouter, HTTPException, Depends, Header
from models.schemas import TelemetryRow, SettingsUpdateRequest
from database import SessionLocal, AppSettings
from routers.auth import verify_jwt_token
import requests
import csv
from io import StringIO
import re

router = APIRouter(prefix="/api/telemetri", tags=["telemetri"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized: No token provided")
    token = authorization.split(" ")[1]
    payload = verify_jwt_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Unauthorized: Invalid token")
    return payload["sub"]

@router.get("", response_model=list[TelemetryRow])
async def get_telemetry(db = Depends(get_db)):
    # Retrieve spreadsheet URL from DB
    url_setting = db.query(AppSettings).filter(AppSettings.key == "spreadsheet_url").first()
    if not url_setting or not url_setting.value:
        raise HTTPException(status_code=404, detail="Spreadsheet URL not configured")
    
    pasted_url = url_setting.value.strip()
    
    # Secure spreadsheet ID parsing
    if not pasted_url.startswith('https://docs.google.com/spreadsheets'):
        raise HTTPException(status_code=400, detail="Invalid spreadsheet domain")
        
    sheet_id_match = re.search(r"/d/([a-zA-Z0-9-_]+)", pasted_url)
    if not sheet_id_match:
        raise HTTPException(status_code=400, detail="Spreadsheet ID not found in URL")
        
    sheet_id = sheet_id_match.group(1)
    
    # Extract gid parameter if present in the spreadsheet URL
    gid_match = re.search(r"[?&]gid=([0-9]+)", pasted_url) or re.search(r"[#?&]gid=([0-9]+)", pasted_url)
    if gid_match:
        gid = gid_match.group(1)
        export_url = f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=csv&gid={gid}"
    else:
        export_url = f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=csv"
    
    try:
        res = requests.get(export_url, timeout=10)
        if res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to fetch CSV from Google Sheets")
            
        csv_text = res.text
        f = StringIO(csv_text)
        reader = csv.reader(f)
        lines = list(reader)
        
        if len(lines) < 2:
            raise HTTPException(status_code=400, detail="Spreadsheet contains insufficient rows")
            
        headers = [h.strip().lower() for h in lines[0]]
        
        # Match columns
        time_idx = next((i for i, h in enumerate(headers) if any(x in h for x in ['time', 'tanggal', 'stamp', 'waktu'])), -1)
        suhu_idx = next((i for i, h in enumerate(headers) if any(x in h for x in ['suhu', 'temp', 'celcius', 'temperatur'])), -1)
        ph_idx = next((i for i, h in enumerate(headers) if 'ph' in h or 'keasaman' in h), -1)
        tds_idx = next((i for i, h in enumerate(headers) if any(x in h for x in ['tds', 'ppm', 'salinitas'])), -1)
        
        if suhu_idx == -1 or ph_idx == -1 or tds_idx == -1:
            raise HTTPException(status_code=400, detail="Required columns (suhu, ph, tds) not found in headers")
            
        parsed_rows = []
        for i in range(1, len(lines)):
            row = lines[i]
            if len(row) < len(headers):
                continue
                
            raw_time = row[time_idx] if time_idx != -1 and row[time_idx] else f"Row {i}"
            # Sanitize time string
            time_val = re.sub(r"['\"\\<>]", "", raw_time).strip()[:30]
            
            try:
                suhu_val = float(row[suhu_idx])
                ph_val = float(row[ph_idx])
                tds_val = float(row[tds_idx])
                
                parsed_rows.append({
                    "time": time_val,
                    "suhu": suhu_val,
                    "ph": ph_val,
                    "tds": tds_val
                })
            except ValueError:
                continue
                
        # Clear prediction cache because new telemetry data has been successfully fetched
        try:
            from routers.prediksi import clear_prediction_cache
            clear_prediction_cache()
        except Exception as cache_err:
            print(f"Failed to clear prediction cache on telemetry fetch: {cache_err}")

        # Limit to last 100000 rows to support full 6 months high-frequency datasets
        return parsed_rows[-100000:]
        
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=500, detail=f"Request to Google Sheets failed: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal parser error: {str(e)}")

@router.get("/config")
async def get_config(db = Depends(get_db)):
    url_setting = db.query(AppSettings).filter(AppSettings.key == "spreadsheet_url").first()
    if not url_setting or not url_setting.value:
        return {"spreadsheet_url": ""}
    return {"spreadsheet_url": url_setting.value}

@router.post("/config")
async def update_config(req: SettingsUpdateRequest, db = Depends(get_db), current_user: str = Depends(get_current_user)):
    url = req.spreadsheet_url.strip()
    if not url.startswith('https://docs.google.com/spreadsheets'):
        raise HTTPException(status_code=400, detail="Invalid spreadsheet domain. Must be docs.google.com")
        
    url_setting = db.query(AppSettings).filter(AppSettings.key == "spreadsheet_url").first()
    if not url_setting:
        url_setting = AppSettings(key="spreadsheet_url", value=url)
        db.add(url_setting)
    else:
        url_setting.value = url
        
    db.commit()
    
    # Clear predictions cache immediately on config update
    try:
        from routers.prediksi import clear_prediction_cache
        clear_prediction_cache()
    except Exception as cache_err:
        print(f"Failed to clear prediction cache on config update: {cache_err}")
    
    # Trigger background retraining immediately on config update
    try:
        from routers.scheduler import run_prediction_pipeline_bg, scheduler_status
        import threading
        if not scheduler_status["running"]:
            print("Triggering background LSTM retraining immediately after configuration update...")
            thread = threading.Thread(target=run_prediction_pipeline_bg, daemon=True)
            thread.start()
    except Exception as bg_err:
        print(f"Failed to trigger retraining after config update: {bg_err}")
        
    return {"status": "success", "message": "Spreadsheet URL updated successfully"}
