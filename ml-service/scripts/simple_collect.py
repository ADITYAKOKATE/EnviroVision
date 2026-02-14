
import os
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

def generate_data():
    print("Generating training data...")
    
    # Absolute path to data directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    ml_service_dir = os.path.dirname(script_dir)
    data_dir = os.path.join(ml_service_dir, "data")
    os.makedirs(data_dir, exist_ok=True)
    file_path = os.path.join(data_dir, "training_dataset.csv")
    
    print(f"Data will be saved to: {file_path}")
    
    dataset = []
    
    # 1. Generate Synthetic Data (Robust Baseline)
    print("Generating synthetic baseline records...")
    for i in range(500):
        # Seasonality
        month = np.random.randint(1, 13)
        hour = np.random.randint(0, 24)
        
        # Features
        aod = max(0.05, np.random.normal(0.5, 0.3))
        if month in [11, 12, 1]: aod += 0.3 # Winter haze
        
        temp = 25 + np.random.normal(0, 10)
        humidity = 60 + np.random.normal(0, 20)
        wind = max(0, 5 + np.random.normal(0, 5))
        
        # Target Physics
        base_pm25 = (aod * 80) + (100 / (wind + 1)) + (humidity * 0.1)
        
        # Add noise
        pm25 = max(5, base_pm25 + np.random.normal(0, 15))
        
        dataset.append({
            "aod": round(aod, 3),
            "temp": round(temp, 1),
            "humidity": round(humidity, 1),
            "wind_speed": round(wind, 1),
            "hour": hour,
            "month": month,
            "pm2_5_actual": round(pm25, 2)
        })
        
    df = pd.DataFrame(dataset)
    df.to_csv(file_path, index=False)
    print(f"[SUCCESS] Saved {len(df)} records to {file_path}")
    
    # Verification
    if os.path.exists(file_path):
        print("File verified on disk.")
    else:
        print("CRITICAL: File not found after save!")

if __name__ == "__main__":
    generate_data()
