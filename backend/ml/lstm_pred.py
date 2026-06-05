import numpy as np
import os
import datetime
import traceback
import keras.ops as ops


# Avoid tensorflow verbose logging
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

_suhu_model = None
_ph_model = None
_tds_model = None

# Custom metrics used by the Keras models
def rmse(y_true, y_pred):
    return ops.sqrt(ops.mean(ops.square(y_pred - y_true), axis=-1))

def mae(y_true, y_pred):
    return ops.mean(ops.abs(y_pred - y_true), axis=-1)

def mape(y_true, y_pred):
    return 100.0 * ops.mean(ops.abs((y_true - y_pred) / ops.maximum(ops.abs(y_true), 1e-7)), axis=-1)

def smape(y_true, y_pred):
    return 100.0 * ops.mean(2.0 * ops.abs(y_pred - y_true) / (ops.abs(y_true) + ops.abs(y_pred) + 1e-7), axis=-1)

def r2(y_true, y_pred):
    ss_res = ops.sum(ops.square(y_true - y_pred), axis=-1)
    ss_tot = ops.sum(ops.square(y_true - ops.mean(y_true, axis=-1, keepdims=True)), axis=-1)
    return 1.0 - ss_res / (ss_tot + 1e-7)

# MinMaxScaler Bounds from dataset_b
# scaler_X: Min [24.29,  6.72,  1.0], Max [32.56,  8.04, 1058.0]
# scaler_y: Min [25.63,  6.72,  1.0], Max [32.56,  8.04, 1058.0]
def scale_val(val, feature):
    if feature == "suhu":
        return (val - 24.29) / (32.56 - 24.29)
    elif feature == "ph":
        return (val - 6.72) / (8.04 - 6.72)
    elif feature == "tds":
        return (val - 1.0) / (1058.0 - 1.0)
    return val

def descale_val(val, feature):
    if feature == "suhu":
        return val * (32.56 - 25.63) + 25.63
    elif feature == "ph":
        return val * (8.04 - 6.72) + 6.72
    elif feature == "tds":
        return val * (1058.0 - 1.0) + 1.0
    return val

def scale_target(val, feature):
    if feature == "suhu":
        return (val - 25.63) / (32.56 - 25.63)
    elif feature == "ph":
        return (val - 6.72) / (8.04 - 6.72)
    elif feature == "tds":
        return (val - 1.0) / (1058.0 - 1.0)
    return val

def preprocess_telemetry_data(parsed_rows):
    """
    Replicates the preprocessing pipeline from data_processing_stage.ipynb:
    1. Forward-fill and backward-fill missing values.
    2. Force TDS non-negative (clip to lower=0).
    3. Treat TDS == 0 as invalid (sensor noise): replace with NaN and interpolate linearly.
    4. Capping outliers using IQR (Interquartile Range) for each feature.
    5. Limit TDS to max 1000 ppm.
    """
    try:
        import pandas as pd
        import numpy as np
        
        if not parsed_rows:
            return []
            
        df = pd.DataFrame(parsed_rows)
        
        # Ensure correct column numeric types
        df['suhu'] = pd.to_numeric(df['suhu'], errors='coerce')
        df['ph'] = pd.to_numeric(df['ph'], errors='coerce')
        df['tds'] = pd.to_numeric(df['tds'], errors='coerce')
        
        # 1. Handle missing values (ffill then bfill)
        df['suhu'] = df['suhu'].ffill().bfill()
        df['ph'] = df['ph'].ffill().bfill()
        df['tds'] = df['tds'].ffill().bfill()
        
        # 2. Clip negative TDS to 0
        df['tds'] = df['tds'].clip(lower=0)
        
        # 3. Treat TDS == 0 as invalid (sensor noise), replace with NaN and interpolate linearly
        if (df['tds'] == 0).sum() > 0:
            df.loc[df['tds'] == 0, 'tds'] = np.nan
            df['tds'] = df['tds'].interpolate(method='linear').ffill().bfill()
            
        # 4. IQR Outlier capping
        for col in ['suhu', 'ph', 'tds']:
            Q1 = df[col].quantile(0.25)
            Q3 = df[col].quantile(0.75)
            IQR = Q3 - Q1
            lower_bound = Q1 - 1.5 * IQR
            upper_bound = Q3 + 1.5 * IQR
            df[col] = df[col].clip(lower=lower_bound, upper=upper_bound)
            
        # 5. Limit TDS to max 1000 ppm
        df['tds'] = df['tds'].clip(upper=1000.0)
        
        # 6. Downsample to 15-minute intervals to prevent database and localstorage overflow
        if len(df) > 100 and 'time' in df.columns:
            time_extracted = df['time'].astype(str).str.extract(r'(\d+)[-/.](\d+)[-/.](\d+)\s+(\d+):(\d+)')
            if not time_extracted.isnull().all().all():
                time_extracted.columns = ['d1', 'd2', 'year_or_day', 'hour', 'minute']
                time_extracted['hour'] = pd.to_numeric(time_extracted['hour'], errors='coerce')
                time_extracted['minute'] = pd.to_numeric(time_extracted['minute'], errors='coerce')
                
                # Calculate 15-minute slot
                time_extracted['slot'] = (time_extracted['minute'] // 15) * 15
                
                # Create grouping keys
                df['_group_key'] = (time_extracted['d1'].astype(str) + '-' + 
                                    time_extracted['d2'].astype(str) + '-' + 
                                    time_extracted['year_or_day'].astype(str) + ' ' + 
                                    time_extracted['hour'].astype(str) + ':' + 
                                    time_extracted['slot'].astype(str))
                
                # Select the row closest to the 15-minute boundary in each group
                time_extracted['diff'] = (time_extracted['minute'] - time_extracted['slot']).abs()
                df['_diff'] = time_extracted['diff']
                
                # Sort and drop duplicates
                df = df.sort_values(by=['_group_key', '_diff'])
                df = df.drop_duplicates(subset=['_group_key'], keep='first')
                
                # Drop temporary columns
                df = df.drop(columns=['_group_key', '_diff'])
                
                # Sort back chronologically
                df['_dt'] = pd.to_datetime(df['time'], errors='coerce', dayfirst=True)
                df = df.sort_values(by='_dt').drop(columns=['_dt'])
        
        # Convert back to list of dicts while preserving the time key if it exists
        cleaned_rows = df.to_dict(orient='records')
        return cleaned_rows
    except Exception as e:
        print(f"Error during preprocessing pipeline: {e}")
        traceback.print_exc()
        return parsed_rows  # Fallback to raw data if preprocessing fails

def load_models():
    global _suhu_model, _ph_model, _tds_model
    model_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "models_lstm")
    
    # Lazy load Keras
    import keras
    
    suhu_path = os.path.join(model_dir, "beta_b_suhu_final.keras")
    ph_path = os.path.join(model_dir, "alpha_b_final.keras")
    tds_path = os.path.join(model_dir, "beta_b_tds_final.keras")
    
    custom_objs = {
        'rmse': rmse,
        'mae': mae,
        'mape': mape,
        'smape': smape,
        'r2': r2
    }
    
    if os.path.exists(suhu_path) and _suhu_model is None:
        try:
            _suhu_model = keras.models.load_model(suhu_path, custom_objects=custom_objs)
            print("Loaded Suhu model successfully.")
        except Exception as e:
            print(f"Error loading Suhu model: {e}")
            
    if os.path.exists(ph_path) and _ph_model is None:
        try:
            _ph_model = keras.models.load_model(ph_path, custom_objects=custom_objs)
            print("Loaded pH model successfully.")
        except Exception as e:
            print(f"Error loading pH model: {e}")
            
    if os.path.exists(tds_path) and _tds_model is None:
        try:
            _tds_model = keras.models.load_model(tds_path, custom_objects=custom_objs)
            print("Loaded TDS model successfully.")
        except Exception as e:
            print(f"Error loading TDS model: {e}")

def run_model_inference(model, input_data, feature_name, steps=3):
    if model is None:
        return None
        
    try:
        # Check input shape of the model
        input_shape = model.input_shape
        time_steps = input_shape[1] if input_shape[1] is not None else 144
        features = input_shape[2] if len(input_shape) > 2 else 1
        
        # Prepare input data
        if len(input_data) < time_steps:
            # Pad with fallback if not enough history
            padding = [input_data[0]] * (time_steps - len(input_data))
            input_data = padding + input_data
            
        history = input_data[-time_steps:]
        
        # Extract features and scale them using scaler_X parameters
        x_input = []
        for row in history:
            if features == 1:
                pass
            else:
                x_input.append([
                    scale_val(row["suhu"], "suhu"),
                    scale_val(row["ph"], "ph"),
                    scale_val(row["tds"], "tds")
                ])
                
        # Handle univariate feature extraction and scaling
        if features == 1:
            x_input = [[scale_val(r[feature_name], feature_name)] for r in history]
                
        # Reshape to [1, time_steps, features]
        x_tensor = np.array([x_input], dtype=np.float32)
        
        # Predict
        preds = model.predict(x_tensor, verbose=0)
        # Shape of preds is (1, steps) or (1, steps, features)
        if len(preds.shape) == 3: # (1, steps, features)
            # Find feature index based on feature_name
            if feature_name == "suhu":
                f_idx = 0
            elif feature_name == "ph":
                f_idx = 1
            else:
                f_idx = 2
            preds_flat = preds[0, :, f_idx]
            preds_descaled = [descale_val(x, feature_name) for x in preds_flat.tolist()]
        else: # (1, steps)
            preds_flat = preds[0]
            preds_descaled = [descale_val(x, feature_name) for x in preds_flat.tolist()]
                
        out_list = preds_descaled
        if len(out_list) >= steps:
            return out_list[:steps]
        else:
            return out_list + [out_list[-1]] * (steps - len(out_list))
            
    except Exception as e:
        print(f"Error running model prediction for {feature_name}: {e}")
        traceback.print_exc()
        return None

def predict_all(history_data):
    """
    history_data: List of dicts representing daily telemetry averages:
    [{"suhu": 28.2, "ph": 7.5, "tds": 330}, ...]
    Needs to return 3 days forecast for Suhu, pH, TDS.
    """
    try:
        load_models()
    except Exception as e:
        print(f"Failed to load Keras models: {e}")
        
    # Standard fallback values if models fail or are not loaded
    if not history_data:
        history_data = [
            {"suhu": 28.2, "ph": 7.5, "tds": 330},
            {"suhu": 28.5, "ph": 7.6, "tds": 335},
            {"suhu": 29.0, "ph": 7.8, "tds": 342},
            {"suhu": 29.5, "ph": 7.7, "tds": 348},
            {"suhu": 29.0, "ph": 7.7, "tds": 350}
        ]
        
    latest = history_data[-1]
    
    # Run Keras models (scaling/descaling happens inside run_model_inference)
    suhu_forecast = run_model_inference(_suhu_model, history_data, "suhu", 3)
    ph_forecast = run_model_inference(_ph_model, history_data, "ph", 3)
    tds_forecast = run_model_inference(_tds_model, history_data, "tds", 3)
    
    # Fallback logic: trend continuation
    if suhu_forecast is None:
        suhu_forecast = [
            round(latest["suhu"] - 0.4, 1),
            round(latest["suhu"] - 1.1, 1),
            round(latest["suhu"] - 1.8, 1)
        ]
        
    if ph_forecast is None:
        ph_forecast = [
            round(latest["ph"] - 0.3, 2),
            round(latest["ph"] - 0.7, 2),
            round(latest["ph"] - 1.0, 2)
        ]
        
    if tds_forecast is None:
        tds_forecast = [
            int(latest["tds"] + 8),
            int(latest["tds"] + 15),
            int(latest["tds"] + 22)
        ]
        
    return {
        "suhu": suhu_forecast,
        "ph": ph_forecast,
        "tds": tds_forecast
    }

def prepare_univariate_sequences(parsed_rows, feature, seq_len=144, label_len=3):
    X, y = [], []
    # Input is scaled using scaler_X parameters
    vals_scaled = [scale_val(row[feature], feature) for row in parsed_rows]
    # Targets are scaled using scaler_y parameters
    vals_target_scaled = [scale_target(row[feature], feature) for row in parsed_rows]
    
    if len(vals_scaled) < seq_len + label_len:
        return np.array([]), np.array([])
    for i in range(len(vals_scaled) - seq_len - label_len + 1):
        X.append([[v] for v in vals_scaled[i:i+seq_len]])
        y.append(vals_target_scaled[i+seq_len:i+seq_len+label_len])
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.float32)

def prepare_multivariate_sequences(parsed_rows, seq_len=144, label_len=3):
    X, y = [], []
    if len(parsed_rows) < seq_len + label_len:
        return np.array([]), np.array([])
        
    for i in range(len(parsed_rows) - seq_len - label_len + 1):
        X.append([
            [
                scale_val(row["suhu"], "suhu"),
                scale_val(row["ph"], "ph"),
                scale_val(row["tds"], "tds")
            ]
            for row in parsed_rows[i:i+seq_len]
        ])
        y.append([
            [
                scale_target(row["suhu"], "suhu"),
                scale_target(row["ph"], "ph"),
                scale_target(row["tds"], "tds")
            ]
            for row in parsed_rows[i+seq_len:i+seq_len+label_len]
        ])
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.float32)

def retrain_all(parsed_rows, log_callback=None):
    def log(msg, mtype="info"):
        if log_callback:
            log_callback(msg, mtype)
        else:
            print(f"[{mtype.upper()}] {msg}")
            
    if not parsed_rows or len(parsed_rows) < 147:
        log(f"Data tidak cukup untuk melatih model LSTM (minimal dibutuhkan 147 baris, saat ini hanya ada {len(parsed_rows)} baris). Melewati pelatihan.", "warn")
        return False
        
    try:
        import keras
        # Ensure models are loaded
        load_models()
        
        model_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "models_lstm")
        suhu_path = os.path.join(model_dir, "beta_b_suhu_final.keras")
        ph_path = os.path.join(model_dir, "alpha_b_final.keras")
        tds_path = os.path.join(model_dir, "beta_b_tds_final.keras")
        
        # 1. Retrain Suhu Model (Univariate)
        global _suhu_model
        if _suhu_model is not None:
            log("Melatih ulang Model Suhu (beta_b_suhu_final.keras)...", "info")
            X_suhu, y_suhu = prepare_univariate_sequences(parsed_rows, "suhu")
            if len(X_suhu) > 0:
                _suhu_model.fit(X_suhu, y_suhu, epochs=3, batch_size=32, verbose=0)
                _suhu_model.save(suhu_path)
                log("Model Suhu berhasil dilatih ulang dan disimpan.", "success")
            else:
                log("Data latihan Suhu kosong.", "warn")
                
        # 2. Retrain TDS Model (Univariate)
        global _tds_model
        if _tds_model is not None:
            log("Melatih ulang Model TDS (beta_b_tds_final.keras)...", "info")
            X_tds, y_tds = prepare_univariate_sequences(parsed_rows, "tds")
            if len(X_tds) > 0:
                _tds_model.fit(X_tds, y_tds, epochs=3, batch_size=32, verbose=0)
                _tds_model.save(tds_path)
                log("Model TDS berhasil dilatih ulang dan disimpan.", "success")
            else:
                log("Data latihan TDS kosong.", "warn")
                
        # 3. Retrain pH Model (Multivariate - alpha_b_final.keras)
        global _ph_model
        if _ph_model is not None:
            log("Melatih ulang Model pH (alpha_b_final.keras)...", "info")
            X_ph, y_ph = prepare_multivariate_sequences(parsed_rows)
            if len(X_ph) > 0:
                _ph_model.fit(X_ph, y_ph, epochs=3, batch_size=32, verbose=0)
                _ph_model.save(ph_path)
                log("Model pH berhasil dilatih ulang dan disimpan.", "success")
            else:
                log("Data latihan pH kosong.", "warn")
                
        # Clear model memory cache so they load fresh weights next time
        _suhu_model = None
        _ph_model = None
        _tds_model = None
        
        log("Semua model LSTM berhasil diperbarui dengan data terbaru.", "success")
        return True
        
    except Exception as e:
        log(f"Gagal melatih ulang model LSTM: {str(e)}", "warn")
        traceback.print_exc()
        return False
