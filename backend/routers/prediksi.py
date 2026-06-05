from fastapi import APIRouter, HTTPException, Depends
from models.schemas import PredictResponse
from ml.lstm_pred import predict_all
from routers.telemetri import get_telemetry
from database import SessionLocal, ModelLog
from sqlalchemy.orm import Session
import datetime

router = APIRouter(prefix="/api/prediksi", tags=["prediksi"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/status")
def get_model_status(db: Session = Depends(get_db)):
    log = db.query(ModelLog).order_by(ModelLog.id.desc()).first()
    if not log:
        return { "last_run": None, "rmse": None, "mae": None }
    
    # Format to YYYY-MM-DD HH:MM
    last_run_str = log.timestamp.strftime("%Y-%m-%d %H:%M") if log.timestamp else None
    return { "last_run": last_run_str, "rmse": log.rmse, "mae": log.mae }

import time

# Prediction response caching to reduce loading time
_prediction_cache = None
_cache_timestamp = 0
CACHE_TTL = 30 # seconds

def clear_prediction_cache():
    global _prediction_cache, _cache_timestamp
    print("Clearing prediction cache...")
    _prediction_cache = None
    _cache_timestamp = 0

# Helper to format month names in English and Indonesian
MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

@router.get("", response_model=PredictResponse)
async def get_prediction(db = Depends(get_db)):
    global _prediction_cache, _cache_timestamp
    try:
        now = time.time()
        if _prediction_cache is not None and (now - _cache_timestamp < CACHE_TTL):
            print("Returning cached predictions immediately (TTL active).")
            return _prediction_cache["response"]
            
        # 1. Fetch telemetry logs (we reuse get_telemetry endpoint logic)
        telemetry_rows = await get_telemetry(db)
        
        # Compute sheet data hash
        import hashlib
        import json
        try:
            telemetry_json = json.dumps(telemetry_rows, sort_keys=True)
            sheet_hash = hashlib.md5(telemetry_json.encode('utf-8')).hexdigest()
        except Exception:
            sheet_hash = str(len(telemetry_rows))
            
        # Check if the cache matches the current spreadsheet hash
        if _prediction_cache is not None and _prediction_cache.get("hash") == sheet_hash:
            print("Spreadsheet hash matches cached hash. Updating cache timestamp and returning cache.")
            _cache_timestamp = now
            return _prediction_cache["response"]
        
        # Preprocess telemetry rows using the proper preprocessing stage pipeline
        from ml.lstm_pred import preprocess_telemetry_data
        telemetry_rows = preprocess_telemetry_data(telemetry_rows)

        # Let's first detect the date format from the entire dataset
        detected_format = "DD-MM-YYYY"
        for row in telemetry_rows:
            time_str = row.get("time") or ""
            date_part = time_str.split(" ")[0]
            parts = date_part.replace('/', '-').replace('.', '-').split('-')
            if len(parts) == 3 and len(parts[0]) != 4:
                try:
                    p0 = int(parts[0])
                    p1 = int(parts[1])
                    if p0 > 12:
                        detected_format = "DD-MM-YYYY"
                        break
                    elif p1 > 12:
                        detected_format = "MM-DD-YYYY"
                        break
                except ValueError:
                    continue

        # 2. Aggregate telemetry data into daily averages
        daily_data = {}
        for row in telemetry_rows:
            # Row time format typically 'YYYY-MM-DD HH:MM' or 'DD/MM/YYYY HH:MM'
            # Let's extract date part
            time_str = row["time"]
            date_part = time_str.split(" ")[0]
            
            # Standardize date format to YYYY-MM-DD
            parts = date_part.replace('/', '-').replace('.', '-').split('-')
            if len(parts) == 3:
                if len(parts[0]) == 4:
                    # YYYY-MM-DD
                    date_key = f"{parts[0]}-{parts[1].zfill(2)}-{parts[2].zfill(2)}"
                else:
                    p0, p1, p2 = parts[0], parts[1], parts[2]
                    try:
                        ip0 = int(p0)
                        ip1 = int(p1)
                        if ip0 > 12:
                            day, month, year = p0, p1, p2
                        elif ip1 > 12:
                            day, month, year = p1, p0, p2
                        elif detected_format == "MM-DD-YYYY":
                            day, month, year = p1, p0, p2
                        else:
                            day, month, year = p0, p1, p2
                        date_key = f"{year}-{month.zfill(2)}-{day.zfill(2)}"
                    except ValueError:
                        date_key = date_part
            else:
                date_key = date_part
                
            if date_key not in daily_data:
                daily_data[date_key] = {"suhu_sum": 0, "ph_sum": 0, "tds_sum": 0, "count": 0}
                
            daily_data[date_key]["suhu_sum"] += row["suhu"]
            daily_data[date_key]["ph_sum"] += row["ph"]
            daily_data[date_key]["tds_sum"] += row["tds"]
            daily_data[date_key]["count"] += 1

        # Calculate averages and sort by date
        sorted_dates = sorted(daily_data.keys())
        latest_date_str = sorted_dates[-1] if sorted_dates else datetime.datetime.now().strftime("%Y-%m-%d")
        
        try:
            base_date = datetime.datetime.strptime(latest_date_str, "%Y-%m-%d")
        except ValueError:
            base_date = datetime.datetime.now()
            
        # Construct exact 5 consecutive calendar days ending at base_date
        target_dates = [(base_date - datetime.timedelta(days=i)).strftime("%Y-%m-%d") for i in range(4, -1, -1)]
        
        # Fallback default values
        default_vals = [
            {"suhu": 28.2, "ph": 7.5, "tds": 330},
            {"suhu": 28.5, "ph": 7.6, "tds": 335},
            {"suhu": 29.0, "ph": 7.8, "tds": 342},
            {"suhu": 29.5, "ph": 7.7, "tds": 348},
            {"suhu": 29.0, "ph": 7.7, "tds": 350}
        ]
        
        history_averages = []
        for idx, d_str in enumerate(target_dates):
            if d_str in daily_data:
                item = daily_data[d_str]
                history_averages.append({
                    "date": d_str,
                    "suhu": round(item["suhu_sum"] / item["count"], 1),
                    "ph": round(item["ph_sum"] / item["count"], 2),
                    "tds": int(item["tds_sum"] / item["count"])
                })
            else:
                # Forward-fill: find the closest previous date in sorted_dates that is before d_str
                prev_dates = [pwd for pwd in sorted_dates if pwd < d_str]
                if prev_dates:
                    closest_prev = prev_dates[-1]
                    item = daily_data[closest_prev]
                    history_averages.append({
                        "date": d_str,
                        "suhu": round(item["suhu_sum"] / item["count"], 1),
                        "ph": round(item["ph_sum"] / item["count"], 2),
                        "tds": int(item["tds_sum"] / item["count"])
                    })
                else:
                    # Fallback to default values if no historical data is available before this date
                    val_idx = min(idx, len(default_vals) - 1)
                    history_averages.append({
                        "date": d_str,
                        "suhu": default_vals[val_idx]["suhu"],
                        "ph": default_vals[val_idx]["ph"],
                        "tds": default_vals[val_idx]["tds"]
                    })
        
        # 3. Call ML prediction pipeline
        predictions = predict_all(telemetry_rows)
        
        # Trigger background retraining if the last training (ModelLog) is older than 1 hour (3600 seconds)
        try:
            from routers.scheduler import run_prediction_pipeline_bg, scheduler_status
            import threading
            
            last_log = db.query(ModelLog).order_by(ModelLog.timestamp.desc()).first()
            now = datetime.datetime.utcnow()
            
            if (not last_log or (now - last_log.timestamp).total_seconds() > 3600) and not scheduler_status["running"]:
                print("Triggering background LSTM retraining (last run is old or missing)...")
                thread = threading.Thread(target=run_prediction_pipeline_bg, daemon=True)
                thread.start()
        except Exception as bg_err:
            print(f"Failed to trigger background retraining: {bg_err}")
        
        # 4. Construct dates list for response
        # Parse last date in history
        last_date_str = history_averages[-1]["date"]
        try:
            base_date = datetime.datetime.strptime(last_date_str, "%Y-%m-%d")
        except ValueError:
            base_date = datetime.datetime.now()
            
        dates_list = []
        for i in range(-4, 4):
            d = base_date + datetime.timedelta(days=i)
            day_num = d.day
            month_str = MONTHS_ID[d.month - 1]
            
            suffix = ""
            if i == 0:
                suffix = " (Hari Ini)"
            elif i == 1:
                suffix = " (H+1)"
            elif i == 2:
                suffix = " (H+2)"
            elif i == 3:
                suffix = " (H+3)"
                
            dates_list.append(f"{day_num} {month_str}{suffix}")

        # Assemble full history & forecast datasets
        # History: indices 0 to 4 have values, indices 5 to 7 are None
        # Forecast: indices 0 to 3 are None, index 4 matches history latest, indices 5 to 7 have forecast values
        hist_suhu = [r["suhu"] for r in history_averages] + [None, None, None]
        fc_suhu = [None, None, None, None] + [history_averages[-1]["suhu"]] + predictions["suhu"]
        
        hist_ph = [r["ph"] for r in history_averages] + [None, None, None]
        fc_ph = [None, None, None, None] + [history_averages[-1]["ph"]] + predictions["ph"]
        
        hist_tds = [r["tds"] for r in history_averages] + [None, None, None]
        fc_tds = [None, None, None, None] + [history_averages[-1]["tds"]] + predictions["tds"]

        response_data = {
            "dates": dates_list,
            "historySuhu": hist_suhu,
            "forecastSuhu": fc_suhu,
            "historyPh": hist_ph,
            "forecastPh": fc_ph,
            "historyTds": hist_tds,
            "forecastTds": fc_tds,
            "boundaryIdx": 4
        }
        
        # Save to cache
        _prediction_cache = {
            "hash": sheet_hash,
            "response": response_data
        }
        _cache_timestamp = now
        
        return response_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction generation failed: {str(e)}")
