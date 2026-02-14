import pandas as pd
import numpy as np
import pickle
import os
import json
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
from xgboost import XGBRegressor
from sklearn.ensemble import ExtraTreesRegressor, VotingRegressor
from sklearn.multioutput import MultiOutputRegressor

# Use absolute paths
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(SCRIPT_DIR)
MODEL_DIR = os.path.join(BASE_DIR, "models", "pm_prediction")
DATA_FILE = os.path.join(BASE_DIR, "data", "training_dataset.csv")

# Initialize the Model class to use its feature engineering logic
import sys
sys.path.append(BASE_DIR)
from models.pm_prediction.model_hybrid_ensemble import HybridEnsembleModel

def train():
    print("="*60)
    print("  ENVIROVISION ADVANCED ENSEMBLE TRAINER")
    print("="*60)
    
    if not os.path.exists(DATA_FILE):
        print(f"[ERROR] Data file {DATA_FILE} not found.")
        return

    # Load Data
    d = pd.read_csv(DATA_FILE)
    print(f"Loaded {len(d)} records for training.")
    
    # 1. Feature Engineering
    helper = HybridEnsembleModel()
    X_list = []
    for _, row in d.iterrows():
        f = helper._engineer_features_row(
            row['aod'], row['humidity'], row['temp'], 
            row['wind_speed'], row['hour'], row['month']
        )
        X_list.append(f)
    
    X = pd.DataFrame(X_list)
    
    # 2. Target Definition (Multi-output)
    pollutants = ['pm2_5', 'pm10', 'aqi', 'no2', 'so2', 'co', 'o3', 'nh3']
    
    # Ensure all targets exist in DataFrame with heuristics if missing from CSV
    for p in pollutants:
        col = f"{p}_actual"
        if col not in d.columns:
            print(f"  -> Generating missing target: {col}")
            if p == 'so2': d[col] = d['pm2_5_actual'] * 0.15
            elif p == 'co': d[col] = d['pm2_5_actual'] * 8.0
            elif p == 'o3': d[col] = d['pm2_5_actual'] * 0.6
            elif p == 'nh3': d[col] = 5.0
            
    y = d[[f"{p}_actual" for p in pollutants]]
    y = y.fillna(y.median())
    
    # 3. Model Definition: Hybrid Stacking/Voting Multi-Output
    print("\nTraining Multi-Output Ensemble (XGBoost + ExtraTrees)...")
    
    # Base Estimators for Voting
    xgb = XGBRegressor(n_estimators=100, learning_rate=0.08, max_depth=6)
    et = ExtraTreesRegressor(n_estimators=100, max_depth=8, random_state=42)
    
    # We use a MultiOutput wrapper for either a single VotingRegressor 
    # OR we stack them. For simplicity/speed in this context, we'll use 
    # XGBoost as the primary multi-output driver as it handles relationships well.
    # To make it a true ensemble, we wrap a VotingRegressor.
    
    def make_ensemble():
        return VotingRegressor([
            ('xgb', XGBRegressor(n_estimators=100, learning_rate=0.08, max_depth=6)),
            ('et', ExtraTreesRegressor(n_estimators=100, max_depth=8, random_state=42))
        ])

    ensemble = MultiOutputRegressor(make_ensemble())
    
    # 4. Split and Fit
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    ensemble.fit(X_train, y_train)
    
    # 5. Evaluate
    preds = ensemble.predict(X_test)
    scores = []
    for i, p in enumerate(pollutants):
        r2 = r2_score(y_test.iloc[:, i], preds[:, i])
        scores.append(r2)
        print(f"  -> {p:<15}: R2 = {r2:.4f}")
    
    avg_r2 = np.mean(scores)
    print(f"\nAverage Ensemble R2 Score: {avg_r2:.4f}")
    
    # 6. Save Model
    os.makedirs(MODEL_DIR, exist_ok=True)
    weights_path = os.path.join(MODEL_DIR, "weights_ensemble.pkl")
    with open(weights_path, 'wb') as f:
        pickle.dump(ensemble, f)
    
    meta = {
        "model_type": "Hybrid Multi-Output Ensemble",
        "features": list(X.columns),
        "metrics": {
            "r2_mean": avg_r2,
            "individual_r2": dict(zip(pollutants, scores))
        },
        "trained_at": datetime.now().isoformat(),
        "dataset_size": len(d)
    }
    
    with open(os.path.join(MODEL_DIR, "ensemble_meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
        
    print(f"\n[SUCCESS] Model saved to {weights_path}")

if __name__ == "__main__":
    train()
