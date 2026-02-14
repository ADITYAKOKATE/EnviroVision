import numpy as np
import pickle
import os
from datetime import datetime
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from scipy import stats

class EnhancedPMPredictionModel:
    def __init__(self):
        self.model_path = os.path.join(os.path.dirname(__file__), "weights_xgb_enhanced.pkl")
        self.model = None
        self.metrics = {}
        self.feature_names = []
        self._load_or_train()

    def _log(self, message):
        print(message)
        with open("model_debug.log", "a", encoding="utf-8") as f:
            f.write(message + "\n")

    def _engineer_features(self, aod, humidity, temp, wind_speed, hour=None, lat=None, lon=None):
        """
        Enhanced feature engineering with temporal and spatial features
        """
        # Use current time if hour not provided
        if hour is None:
            hour = datetime.now().hour
        
        # Default coordinates (Delhi) if not provided
        if lat is None:
            lat = 28.6
        if lon is None:
            lon = 77.2
        
        # Base features
        features = {
            'aod': aod,
            'humidity': humidity,
            'temp': temp,
            'wind_speed': wind_speed,
            
            # Temporal features
            'hour': hour,
            'is_morning': 1 if 6 <= hour < 12 else 0,
            'is_evening': 1 if 18 <= hour < 22 else 0,
            'is_night': 1 if hour < 6 or hour >= 22 else 0,
            
            # Spatial features (normalized)
            'lat_norm': (lat - 20) / 15,  # Normalize India lat range
            'lon_norm': (lon - 70) / 20,  # Normalize India lon range
            
            # Interaction features
            'aod_wind': aod * wind_speed,
            'temp_humidity': temp * humidity / 100,
            'aod_squared': aod ** 2,
            
            # Atmospheric stability indicators
            'stability_index': (temp * aod) / (wind_speed + 0.1),
            'dispersion_factor': wind_speed / (humidity + 1)
        }
        
        return features

    def _generate_enhanced_synthetic_data(self, n=5000):
        """
        Generate enhanced synthetic data with realistic patterns
        """
        self._log(f"    [ML Core] Generating {n} enhanced atmospheric records...")
        np.random.seed(42)
        
        # Generate base features with realistic distributions
        aod = np.random.gamma(2, 0.25, n)  # AOD typically follows gamma distribution
        humidity = np.random.beta(5, 2, n) * 100  # Humidity 0-100
        temp = np.random.normal(28, 8, n)  # Temperature with seasonal variation
        temp = np.clip(temp, 5, 45)
        wind_speed = np.random.gamma(3, 2, n)  # Wind speed
        
        # Temporal features
        hours = np.random.randint(0, 24, n)
        lats = np.random.uniform(20, 35, n)  # India latitude range
        lons = np.random.uniform(70, 90, n)  # India longitude range
        
        # Build feature matrix
        X_list = []
        for i in range(n):
            features = self._engineer_features(
                aod[i], humidity[i], temp[i], wind_speed[i],
                hours[i], lats[i], lons[i]
            )
            X_list.append(list(features.values()))
        
        X = np.array(X_list)
        self.feature_names = list(self._engineer_features(0.5, 50, 25, 10, 12, 28, 77).keys())
        
        # Enhanced PM2.5 formula with more realistic relationships
        pm25 = (
            aod * 80.0 +  # AOD is primary driver
            (100.0 / (wind_speed + 0.5)) +  # Wind dispersion
            (temp * 0.8) +  # Temperature effect
            (humidity * 0.15) +  # Hygroscopic growth
            np.where(hours < 6, 15, 0) +  # Morning inversion layer
            np.where((hours >= 18) & (hours < 22), 20, 0) +  # Evening traffic
            np.random.normal(0, 8, n)  # Natural variance
        )
        pm25 = np.maximum(pm25, 5.0)
        
        # Correlated pollutants with realistic variance
        pm10 = pm25 * np.random.normal(1.9, 0.15, n)
        pm10 = np.maximum(pm10, pm25)
        
        no2 = (
            pm25 * 0.45 +
            (wind_speed * -0.8) +  # Wind disperses NO2
            np.where((hours >= 7) & (hours <= 10), 15, 0) +  # Morning traffic
            np.where((hours >= 17) & (hours <= 20), 12, 0) +  # Evening traffic
            np.random.normal(0, 6, n)
        )
        no2 = np.maximum(no2, 5.0)
        
        so2 = pm25 * 0.18 + np.random.normal(0, 3, n)
        so2 = np.maximum(so2, 2.0)
        
        co = pm25 * 7.0 + np.random.normal(0, 60, n)
        co = np.maximum(co, 100.0)
        
        # Ozone has inverse relationship with PM (photochemical)
        o3 = (
            (temp * 2.5) +
            (aod * 15) +
            np.where((hours >= 12) & (hours <= 16), 25, 0) +  # Peak sunlight
            np.random.normal(0, 12, n)
        )
        o3 = np.maximum(o3, 10.0)
        
        nh3 = pm25 * 0.25 + np.random.normal(0, 4, n)
        nh3 = np.maximum(nh3, 3.0)
        
        # Calculate AQI (Indian standard)
        aqi = self._calculate_aqi_vectorized(pm25, pm10, no2, so2, co, o3)
        
        # Stack targets
        y = np.column_stack((pm25, pm10, aqi, no2, so2, co, o3, nh3))
        
        return X, y

    def _calculate_aqi_vectorized(self, pm25, pm10, no2, so2, co, o3):
        """Calculate Indian AQI from pollutant concentrations"""
        # Simplified AQI calculation (max of sub-indices)
        aqi_pm25 = pm25 * 2.5
        aqi_pm10 = pm10 * 0.9
        aqi_no2 = no2 * 1.3
        
        aqi = np.maximum.reduce([aqi_pm25, aqi_pm10, aqi_no2])
        return np.clip(aqi, 0, 500)

    def _load_or_train(self):
        """
        Load pretrained model or train new XGBoost model
        """
        if os.path.exists(self.model_path):
            self._log("    [ML Core] Loading saved XGBoost Enhanced Model...")
            with open(self.model_path, "rb") as f:
                data = pickle.load(f)
                self.model = data["model"]
                self.metrics = data["metrics"]
                self.feature_names = data["feature_names"]
        else:
            self._log("    [ML Core] No saved model found. Training XGBoost Ensemble...")
            X, y = self._generate_enhanced_synthetic_data()
            
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=0.2, random_state=42
            )
            
            self._log("    [ML Core] Training XGBoost Multi-Output Regressor...")
            
            # Train separate XGBoost model for each pollutant
            pollutants = ["PM2.5", "PM10", "AQI", "NO2", "SO2", "CO", "O3", "NH3"]
            models = []
            metrics = {}
            
            for i, pollutant in enumerate(pollutants):
                self._log(f"        Training {pollutant} model...")
                
                # XGBoost parameters optimized for air quality prediction
                params = {
                    'objective': 'reg:squarederror',
                    'max_depth': 6,
                    'learning_rate': 0.1,
                    'n_estimators': 200,
                    'subsample': 0.8,
                    'colsample_bytree': 0.8,
                    'min_child_weight': 3,
                    'gamma': 0.1,
                    'random_state': 42,
                    'tree_method': 'hist'
                }
                
                model = xgb.XGBRegressor(**params)
                model.fit(X_train, y_train[:, i], verbose=False)
                models.append(model)
                
                # Evaluate
                y_pred = model.predict(X_test)
                r2 = r2_score(y_test[:, i], y_pred)
                mae = mean_absolute_error(y_test[:, i], y_pred)
                rmse = np.sqrt(mean_squared_error(y_test[:, i], y_pred))
                
                metrics[pollutant] = {
                    'r2': round(r2, 4),
                    'mae': round(mae, 2),
                    'rmse': round(rmse, 2)
                }
                
                self._log(f"        > {pollutant}: R²={metrics[pollutant]['r2']}, "
                         f"MAE={metrics[pollutant]['mae']}, RMSE={metrics[pollutant]['rmse']}")
            
            self.model = models
            self.metrics = metrics
            
            # Save model
            with open(self.model_path, "wb") as f:
                pickle.dump({
                    "model": models,
                    "metrics": metrics,
                    "feature_names": self.feature_names
                }, f)
            self._log("    [ML Core] Model saved to weights_xgb_enhanced.pkl")

    def predict(self, aod, humidity, temp, wind_speed, hour=None, lat=None, lon=None, 
                return_confidence=True):
        """
        Predict all pollutants with confidence intervals
        """
        print("\n" + "="*70)
        print(f"   [ML] XGBOOST ENHANCED PREDICTION ENGINE")
        print("="*70)
        
        self._log(f" [INPUT] FEATURE VECTORS")
        self._log(f"     |-- Aerosol Optical Depth (AOD) : {aod}")
        self._log(f"     |-- Relative Humidity           : {humidity}%")
        self._log(f"     |-- Temperature                 : {temp}°C")
        self._log(f"     |-- Wind Speed                  : {wind_speed} m/s")
        if hour is not None:
            self._log(f"     |-- Hour of Day                 : {hour}")
        if lat is not None and lon is not None:
            self._log(f"     |-- Location (Lat, Lon)         : ({lat}, {lon})")
        
        if not self.model:
            self._log(" [ERROR] Model not loaded! Aborting.")
            print("="*70 + "\n")
            return {}
        
        # Engineer features
        features_dict = self._engineer_features(aod, humidity, temp, wind_speed, hour, lat, lon)
        features = np.array([list(features_dict.values())])
        
        # Predict with each model
        pollutants = ["pm2_5", "pm10", "aqi", "no2", "so2", "co", "o3", "nh3"]
        predictions = {}
        confidence_intervals = {}
        
        for i, pollutant in enumerate(pollutants):
            pred = self.model[i].predict(features)[0]
            predictions[pollutant] = round(pred, 2)
            
            # Calculate confidence interval (±1.96 * RMSE for 95% CI)
            if return_confidence:
                pollutant_name = pollutant.upper().replace("_", ".")
                rmse = self.metrics.get(pollutant_name, {}).get('rmse', 10)
                ci_lower = max(0, pred - 1.96 * rmse)
                ci_upper = pred + 1.96 * rmse
                confidence_intervals[pollutant] = {
                    'lower': round(ci_lower, 2),
                    'upper': round(ci_upper, 2),
                    'margin': round(1.96 * rmse, 2)
                }
        
        self._log(f"\n [OUTPUT] PREDICTIONS WITH CONFIDENCE INTERVALS")
        self._log(f"     +-------------+----------+------------------+")
        self._log(f"     | Pollutant   | Value    | 95% CI           |")
        self._log(f"     +-------------+----------+------------------+")
        for p, v in predictions.items():
            name = p.upper().replace("_", ".")
            ci = confidence_intervals.get(p, {})
            ci_str = f"±{ci.get('margin', 0)}" if ci else "N/A"
            self._log(f"     | {name:<11} | {v:>8} | {ci_str:>16} |")
        self._log(f"     +-------------+----------+------------------+")
        
        # Add model performance metrics
        self._log(f"\n [PERFORMANCE] MODEL ACCURACY METRICS")
        for pollutant_name, metric in self.metrics.items():
            self._log(f"     {pollutant_name}: R²={metric['r2']}, "
                     f"MAE={metric['mae']}, RMSE={metric['rmse']}")
        
        result = {
            'predictions': predictions,
            'confidence_intervals': confidence_intervals,
            'metrics': self.metrics,
            'model_type': 'XGBoost Enhanced Ensemble'
        }
        
        print("="*70 + "\n")
        return result
