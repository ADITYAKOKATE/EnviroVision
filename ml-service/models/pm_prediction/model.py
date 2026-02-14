import numpy as np
import pickle
import os
from sklearn.ensemble import RandomForestRegressor
from sklearn.multioutput import MultiOutputRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score

class PMPredictionModel:
    def __init__(self):
        self.model_path = os.path.join(os.path.dirname(__file__), "weights_rf_advanced.pkl")
        self.model = None
        self.r2_scores = {}
        self._load_or_train()

    def _log(self, message):
        print(message)
        with open("model_debug.log", "a", encoding="utf-8") as f:
            f.write(message + "\n")

    def _generate_synthetic_data(self, n=2000):
        """
        Generates synthetic atmospheric data to train the model.
        Simulates physics-based correlations with non-linear noise.
        """
        self._log(f"    [ML Core] Generating {n} synthetic atmospheric records...")
        np.random.seed(42)
        
        # Features: AOD (0-1), Humidity (0-100), Temp (0-50), Wind (0-30)
        X = np.random.rand(n, 4)
        X[:, 0] = X[:, 0] * 1.5      # AOD
        X[:, 1] = X[:, 1] * 100      # Humidity
        X[:, 2] = X[:, 2] * 50       # Temp
        X[:, 3] = X[:, 3] * 30       # Wind
        
        # Base PM2.5 Formula + Noise
        # PM2.5 = (AOD * 65) + (100 / (Wind + 1)) + (Temp * 0.5)
        # Noise factor based on Humidity (high humidity = slight increase due to hygroscopic growth)
        pm25 = (X[:, 0] * 65.0) + (100.0 / (X[:, 3] + 1.0)) + (X[:, 2] * 0.5)
        pm25 += (X[:, 1] * 0.1) + np.random.normal(0, 5, n) # Noise
        pm25 = np.maximum(pm25, 5.0) # Floor at 5.0
        
        # Correlation Derivations for other pollutants with variance
        pm10 = pm25 * 1.8 + np.random.normal(0, 10, n)
        no2 = pm25 * 0.4 + (X[:, 3] * -0.5) + np.random.normal(0, 5, n) # Wind disperses NO2
        so2 = pm25 * 0.15 + np.random.normal(0, 2, n)
        co = pm25 * 6.0 + np.random.normal(0, 50, n)
        o3 = (X[:, 2] * 2.0) + (X[:, 0] * 10) + np.random.normal(0, 10, n) # Ozone correlates with Temp/Sun(AOD)
        nh3 = pm25 * 0.2 + np.random.normal(0, 3, n)
        
        # AQI Approximation (Max of subindices, simplified)
        aqi = np.maximum(pm25 * 2.5, pm10 * 0.8)
        aqi = np.maximum(aqi, no2 * 1.5)
        aqi += np.random.normal(0, 15, n)
        
        # Stack Targets
        y = np.column_stack((pm25, pm10, aqi, no2, so2, co, o3, nh3))
        y = np.maximum(y, 1.0) # Ensure positive values
        
        return X, y

    def _load_or_train(self):
        """
        Load pretrained model or train a new Random Forest.
        """
        if os.path.exists(self.model_path):
            self._log("    [ML Core] Loading saved Multi-Output Random Forest model...")
            with open(self.model_path, "rb") as f:
                data = pickle.load(f)
                self.model = data["model"]
                self.r2_scores = data["scores"]
        else:
            self._log("    [ML Core] No saved model found. Initiating Training Sequence...")
            X, y = self._generate_synthetic_data()
            
            X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
            
            self._log("    [ML Core] Training Multi-Output RandomForestRegressor...")
            self.model = MultiOutputRegressor(RandomForestRegressor(n_estimators=100, random_state=42))
            self.model.fit(X_train, y_train)
            
            # Evaluate
            self._log("    [ML Core] Evaluating Model Accuracy...")
            y_pred = self.model.predict(X_test)
            
            pollutants = ["PM2.5", "PM10", "AQI", "NO2", "SO2", "CO", "O3", "NH3"]
            scores = {}
            for i, p in enumerate(pollutants):
                score = r2_score(y_test[:, i], y_pred[:, i])
                scores[p] = f"{round(score * 100, 2)}%"
                self._log(f"        > {p} Accuracy (R2): {scores[p]}")
            
            self.r2_scores = scores
            
            # Save
            with open(self.model_path, "wb") as f:
                pickle.dump({"model": self.model, "scores": scores}, f)
            self._log("    [ML Core] Model saved to weights_rf_advanced.pkl")

    def predict(self, aod, humidity, temp, wind_speed):
        """
        Predict all pollutants based on atmospheric inputs.
        """
        # Visual Divider
        print("\n" + "="*60)
        print(f"   [ML] ADVANCED RANDOM FOREST INFERENCE ENGINE")
        print("="*60)
        
        self._log(f" [INPUT] VECTORS")
        self._log(f"     |-- Aerosol Optical Depth (AOD) : {aod}")
        self._log(f"     |-- Relative Humidity           : {humidity}%")
        self._log(f"     |-- Temperature                 : {temp} C")
        self._log(f"     |-- Wind Speed                  : {wind_speed} km/h")
        
        if not self.model:
            self._log(" [ERROR] Model not loaded! Aborting.")
            print("="*60 + "\n")
            return {}
        
        # 1. Heuristic Benchmark (Old Formula)
        benchmark_pm25 = (aod * 65.0) + (100.0 / (wind_speed + 1.0))
        self._log(f"\n [BENCHMARK] COMPARISON")
        self._log(f"     |-- Heuristic Formula (Old)     : {round(benchmark_pm25, 2)} ug/m3")
        
        # 2. Advanced Prediction
        features = np.array([[aod, humidity, temp, wind_speed]])
        result = self.model.predict(features)[0]
        
        # Map results
        pollutants = ["pm2_5", "pm10", "aqi", "no2", "so2", "co", "o3", "nh3"]
        predictions = {p: round(val, 2) for p, val in zip(pollutants, result)}
        
        self._log(f"     |-- Random Forest Model (New)   : {predictions['pm2_5']} ug/m3")
        
        self._log(f"\n [INTERNALS] MODEL DETAILS")
        self._log(f"     |-- Trees Voted                 : 100 Estimators")
        self._log(f"     |-- Confidence (R2 Score)       : {self.r2_scores.get('PM2.5', 'N/A')}")

        self._log(f"\n [OUTPUT] FINAL PREDICTIONS (Multi-Output)")
        self._log(f"     +-----------+--------------+")
        self._log(f"     | Pollutant | Value (ug/m3)|")
        self._log(f"     +-----------+--------------+")
        for p, v in predictions.items():
            name = p.upper().replace("_", ".")
            self._log(f"     | {name:<9} | {v:>12} |")
        self._log(f"     +-----------+--------------+")
            
        return predictions
