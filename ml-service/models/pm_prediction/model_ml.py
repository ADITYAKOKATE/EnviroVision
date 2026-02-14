
import xgboost as xgb
import pandas as pd
import numpy as np
import os
import json
from datetime import datetime

class MLModel:
    def __init__(self, model_dir=None):
        if model_dir is None:
            # Derive absolute path relative to this file
            current_dir = os.path.dirname(os.path.abspath(__file__))
            self.model_dir = current_dir
        else:
            self.model_dir = model_dir
            
        self.model_path = os.path.join(self.model_dir, "xgb_pm25.model")
        self.meta_path = os.path.join(self.model_dir, "model_meta.json")
        self.model = None
        self.meta = None
        self.load()

    def load(self):
        if os.path.exists(self.model_path):
            self.model = xgb.XGBRegressor()
            self.model.load_model(self.model_path)
            print(f"[ML Model] Loaded XGBoost model from {self.model_path}")
            
            if os.path.exists(self.meta_path):
                with open(self.meta_path, 'r') as f:
                    self.meta = json.load(f)
        else:
            print(f"[ML Model] Warning: Model file not found at {self.model_path}")

    def predict(self, aod, humidity, temp, wind_speed, hour=None, month=None):
        if not self.model:
            # Fallback if model not trained yet
            return self._fallback_prediction(aod, humidity, temp, wind_speed)

        if hour is None: hour = datetime.now().hour
        if month is None: month = datetime.now().month

        # DataFrame wrapper for correct feature names
        input_data = pd.DataFrame([{
            'aod': aod,
            'temp': temp,
            'humidity': humidity,
            'wind_speed': wind_speed,
            'hour': hour,
            'month': month
        }])
        
        # Predict PM2.5
        pm25_pred = float(self.model.predict(input_data)[0])
        pm25_pred = max(0, pm25_pred) # Ensure non-negative

        # --- SATELLITE NUDGE (Safety Logic) ---
        # If AOD is very low (clear sky), cap PM2.5 to prevent hallucinations
        # due to cold weather or low wind in high-altitude areas like Nainital.
        if aod < 0.15:
            # Clear sky found!
            # If AI predicted high, dampen it towards a realistic clean base (15-30)
            if pm25_pred > 45:
                # Gradual cap: mix AI prediction with a clean baseline
                pm25_pred = 30 + (pm25_pred - 45) * 0.1
                pm25_pred = min(pm25_pred, 60) # Absolute cap for clear sky
                print(f"[ML Model] Satellite Nudge applied (AOD={aod}): Capped PM2.5 to {pm25_pred:.2f}")
        # --------------------------------------
        
        # Heuristically derive other pollutants based on PM2.5 structure until we verify multi-output
        # Indian cities typical ratios:
        pm10_pred = pm25_pred * 2.1
        no2_pred = pm25_pred * 0.45
        co_pred = pm25_pred * 12.0
        so2_pred = pm25_pred * 0.15
        o3_pred = pm25_pred * 0.6
        nh3_pred = pm25_pred * 0.3
        
        # Calculate AQI
        aqi_pred = self._calculate_aqi(pm25_pred)

        # Confidence (based on R2 score or default)
        r2 = self.meta['metrics']['r2'] if self.meta else 0.75
        confidence = max(0.4, min(0.95, r2))

        return {
            "pm2_5": {"value": round(pm25_pred, 2), "confidence_interval": self._get_ci(pm25_pred)},
            "pm10": {"value": round(pm10_pred, 2), "confidence_interval": self._get_ci(pm10_pred)},
            "no2": {"value": round(no2_pred, 2), "confidence_interval": self._get_ci(no2_pred)},
            "aqi": {"value": round(aqi_pred, 0), "confidence_interval": self._get_ci(aqi_pred)},
            "co": {"value": round(co_pred, 2), "confidence_interval": self._get_ci(co_pred)},
            "so2": {"value": round(so2_pred, 2), "confidence_interval": self._get_ci(so2_pred)},
            "o3": {"value": round(o3_pred, 2), "confidence_interval": self._get_ci(o3_pred)},
            "nh3": {"value": round(nh3_pred, 2), "confidence_interval": self._get_ci(nh3_pred)},
            "meta": self.meta
        }

    def _calculate_aqi(self, pm25):
        # Simplified Indian AQI calculation for PM2.5
        if pm25 <= 30: return pm25 * (50/30)
        if pm25 <= 60: return 50 + (pm25-30) * (50/30)
        if pm25 <= 90: return 100 + (pm25-60) * (100/30)
        if pm25 <= 120: return 200 + (pm25-90) * (100/30)
        if pm25 <= 250: return 300 + (pm25-120) * (100/130)
        return 401 + (pm25-250) * (100/100)

    def _get_ci(self, val):
        margin = val * 0.15 # 15% margin
        return {
            "lower": round(max(0, val - margin), 2),
            "upper": round(val + margin, 2),
            "margin": round(margin, 2)
        }

    def _fallback_prediction(self, aod, hum, temp, wind):
        # Simple heuristic if model fails to load
        print("[MLModel] Using fallback heuristic")
        val = (aod * 80) + 10
        return {
            "pm2_5": {"value": round(val, 2), "confidence_interval": {"lower":0, "upper":0, "margin":0}},
            "meta": {"error": "Model not loaded, using heuristic"}
        }
