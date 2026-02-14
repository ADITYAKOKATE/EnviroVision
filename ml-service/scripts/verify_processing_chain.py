import sys
import os
import time
import json
from datetime import datetime

# Add root to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from models.pm_prediction.model_hybrid_ensemble import HybridEnsembleModel

def print_banner(text):
    print("\n" + "="*70)
    print(f" {text.center(68)}")
    print("="*70)

def print_step(step_num, title, description):
    print(f"\n[STEP {step_num}] {title}")
    print(f"  -> {description}")

def run_detailed_trace():
    print_banner("ENVIROVISION AI - DETAILED PROCESSING TRACE")
    
    # Inputs
    city = "Delhi"
    lat, lon = 28.61, 77.20
    aod = 0.65
    temp = 28.5
    humidity = 40
    wind_speed = 4.2
    
    print_step(1, "INPUT ACQUISITION", f"Request for {city} ({lat}, {lon})")
    print(f"     | Satellite AOD: {aod}")
    print(f"     | Weather: {temp}°C, {humidity}% Hum, {wind_speed} m/s Wind")

    print_step(2, "FEATURE ENGINEERING", "Expanding 4 basic inputs into 13 high-dimensional features...")
    model = HybridEnsembleModel()
    features = model._engineer_features_row(aod, humidity, temp, wind_speed, 10, 2)
    
    for k, v in features.items():
        print(f"     | {k:<15}: {round(v, 4)}")
    
    print_step(3, "ENSEMBLE INFERENCE", "Running Stacking Regressor (XGBoost + ExtraTrees)...")
    # Base prediction (no nudge yet)
    result_base = model.predict(aod, humidity, temp, wind_speed, hour=10, month=2)
    print(f"     | Model Type: {result_base['model_type']}")
    print(f"     | Confidence: {result_base['confidence']*100}%")
    print(f"     | Predicted PM2.5 (Raw): {result_base['values']['pm2_5']}")

    print_step(4, "GROUND-TRUTH SENSOR FUSION (NUDGING)", "Checking for live CPCB station data...")
    # Mocking a live station value that is higher than satellite prediction
    mock_actual = {"pm2_5": 185.0}
    print(f"     | Station Data Found: PM2.5 = 185.0 ug/m3")
    print(f"     | Action: Applying weighted bias correction (Alpha=0.4)")
    
    result_final = model.predict(aod, humidity, temp, wind_speed, actual_data=mock_actual, hour=10, month=2)
    pm25_final = result_final['values']['pm2_5']
    offset = result_final['nudge_offsets'].get('pm2_5', 0)
    
    print(f"     | Adjustment Offset: {round(offset, 2)} ug/m3")
    print(f"     | Final Nudged PM2.5: {pm25_final}")

    print_step(5, "MULTI-POLLUTANT CORRELATION", "Deriving related air quality markers...")
    vals = result_final['values']
    print(f"     | PM10: {vals['pm10']} | NO2: {vals['no2']} | AQI: {vals['aqi']}")
    print(f"     | CO: {vals['co']} | O3: {vals['o3']} | SO2: {vals['so2']}")

    print_banner("TRACE COMPLETE - ACCURACY OPTIMIZED")
    print("\n[SUMMARY] The AI corrected its initial satellite-only estimation by merging it")
    print("with local ground truth, resulting in a prediction that reflects BOTH")
    print("atmospheric column density AND local sensor reality.")

if __name__ == "__main__":
    run_detailed_trace()
