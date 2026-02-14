
import pandas as pd
import numpy as np
import xgboost as xgb
import pickle
import os
import json
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
from datetime import datetime


# Use absolute paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(SCRIPT_DIR)
MODEL_DIR = os.path.join(BASE_DIR, "models", "pm_prediction")
DATA_FILE = os.path.join(BASE_DIR, "data", "training_dataset.csv")

def train():
    print("="*60)
    print("  ENVIROVISION AI MODEL TRAINER (XGBoost)")
    print("="*60)
    
    if not os.path.exists(DATA_FILE):
        print(f"[ERROR] Data file {DATA_FILE} not found. Run collect_training_data.py first.")
        return

    # Load Data
    d = pd.read_csv(DATA_FILE)
    print(f"Loaded {len(d)} records for training.")
    
    # Feature Engineering
    # Input: AOD, Weather (Temp, Humidity, Wind), Time (Hour, Month)
    X = d[['aod', 'temp', 'humidity', 'wind_speed', 'hour', 'month']]
    
    # Targets: We train separate models for PM2.5 and PM10, or a multi-output model
    # For simplicity and robustness, we'll train one regressor for PM2.5 (primary) and one for PM10
    y_pm25 = d['pm2_5_actual']
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y_pm25, test_size=0.2, random_state=42)
    
    # Train XGBoost Regressor
    print("\nTraining PM2.5 Model...")
    model = xgb.XGBRegressor(
        n_estimators=100,
        learning_rate=0.1,
        max_depth=5,
        objective='reg:squarederror'
    )
    model.fit(X_train, y_train)
    
    # Evaluate
    preds = model.predict(X_test)
    rmse = np.sqrt(mean_squared_error(y_test, preds))
    r2 = r2_score(y_test, preds)
    
    print(f"  -> Model Performance: RMSE={rmse:.2f}, R2={r2:.2f}")
    
    # Save Model
    os.makedirs(MODEL_DIR, exist_ok=True)
    model_path = os.path.join(MODEL_DIR, "xgb_pm25.model")
    model.save_model(model_path)
    print(f"  -> Model saved to {model_path}")
    
    # Save Metadata/Metrics
    metadata = {
        "features": list(X.columns),
        "metrics": {"rmse": rmse, "r2": r2},
        "trained_at": datetime.now().isoformat(),
        "dataset_size": len(d)
    }
    with open(os.path.join(MODEL_DIR, "model_meta.json"), "w") as f:
        json.dump(metadata, f, indent=2)
        
    # Feature Importance
    importance = dict(zip(X.columns, model.feature_importances_))
    print("\nFeature Importance:")
    for k, v in sorted(importance.items(), key=lambda item: item[1], reverse=True):
        print(f"  - {k}: {v:.4f}")

if __name__ == "__main__":
    train()
