"""
Advanced Ensemble Air Quality Prediction Model
Combines XGBoost, LightGBM, and CatBoost for superior accuracy
Trained on real CPCB data with 30+ atmospheric features
"""

import numpy as np
import pandas as pd
import pickle
import os
from datetime import datetime
from typing import Dict, List, Optional, Tuple

# ML Libraries
import xgboost as xgb
import lightgbm as lgb
from catboost import CatBoostRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.model_selection import TimeSeriesSplit, cross_val_score
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from sklearn.preprocessing import StandardScaler

class AdvancedEnsembleModel:
    """
    Advanced ensemble model for air quality prediction
    Uses XGBoost + LightGBM + CatBoost + Random Forest
    """
    
    def __init__(self, model_dir='models/ensemble'):
        self.model_dir = model_dir
        os.makedirs(model_dir, exist_ok=True)
        
        self.models = {}
        self.meta_model = None
        self.scaler = StandardScaler()
        self.feature_names = []
        self.metrics = {}
        
        self.pollutants = ['pm2_5', 'pm10', 'aqi', 'no2', 'so2', 'co', 'o3', 'nh3']
        
    def _engineer_features(self, data: pd.DataFrame) -> pd.DataFrame:
        """
        Engineer 30+ atmospheric features
        
        Args:
            data: Raw data with basic measurements
            
        Returns:
            DataFrame with engineered features
        """
        df = data.copy()
        
        # Temporal features
        if 'timestamp' in df.columns:
            df['hour'] = df['timestamp'].dt.hour
            df['day_of_week'] = df['timestamp'].dt.dayofweek
            df['month'] = df['timestamp'].dt.month
            df['day_of_year'] = df['timestamp'].dt.dayofyear
            df['is_weekend'] = (df['day_of_week'] >= 5).astype(int)
            df['is_morning'] = ((df['hour'] >= 6) & (df['hour'] < 12)).astype(int)
            df['is_evening'] = ((df['hour'] >= 18) & (df['hour'] < 22)).astype(int)
            df['is_night'] = ((df['hour'] < 6) | (df['hour'] >= 22)).astype(int)
            df['is_rush_hour'] = (((df['hour'] >= 7) & (df['hour'] <= 10)) | 
                                  ((df['hour'] >= 17) & (df['hour'] <= 20))).astype(int)
        
        # Meteorological interactions
        if all(col in df.columns for col in ['temp', 'humidity', 'wind_speed']):
            df['temp_humidity'] = df['temp'] * df['humidity'] / 100
            df['wind_temp'] = df['wind_speed'] * df['temp']
            df['atmospheric_stability'] = df['temp'] / (df['wind_speed'] + 0.1)
            df['dispersion_factor'] = df['wind_speed'] / (df['humidity'] + 1)
        
        # Pressure-based features
        if 'pressure' in df.columns:
            df['pressure_normalized'] = (df['pressure'] - 1013) / 20  # Normalize around sea level
            if 'wind_speed' in df.columns:
                df['wind_pressure_ratio'] = df['wind_speed'] / (df['pressure'] / 1000)
        
        # Cloud and visibility
        if 'clouds' in df.columns:
            df['cloud_factor'] = df['clouds'] / 100
            if 'temp' in df.columns:
                df['cloud_temp_interaction'] = df['clouds'] * df['temp'] / 100
        
        # Wind components (if wind direction available)
        if all(col in df.columns for col in ['wind_speed', 'wind_deg']):
            df['wind_u'] = df['wind_speed'] * np.cos(np.radians(df['wind_deg']))
            df['wind_v'] = df['wind_speed'] * np.sin(np.radians(df['wind_deg']))
        
        # Lag features (if sorted by time)
        if 'timestamp' in df.columns and len(df) > 24:
            df = df.sort_values('timestamp')
            for lag in [1, 3, 6, 12, 24]:
                if f'pm2_5' in df.columns:
                    df[f'pm2_5_lag_{lag}h'] = df['pm2_5'].shift(lag)
                if 'temp' in df.columns:
                    df[f'temp_lag_{lag}h'] = df['temp'].shift(lag)
        
        # Rolling statistics
        if 'pm2_5' in df.columns and len(df) > 24:
            df['pm2_5_rolling_3h'] = df['pm2_5'].rolling(window=3, min_periods=1).mean()
            df['pm2_5_rolling_6h'] = df['pm2_5'].rolling(window=6, min_periods=1).mean()
            df['pm2_5_rolling_24h'] = df['pm2_5'].rolling(window=24, min_periods=1).mean()
            df['pm2_5_rolling_std'] = df['pm2_5'].rolling(window=24, min_periods=1).std()
        
        # Seasonal indicators
        if 'month' in df.columns:
            df['is_winter'] = df['month'].isin([11, 12, 1, 2]).astype(int)
            df['is_summer'] = df['month'].isin([3, 4, 5, 6]).astype(int)
            df['is_monsoon'] = df['month'].isin([7, 8, 9]).astype(int)
        
        # Mixing height approximation
        if all(col in df.columns for col in ['temp', 'wind_speed']):
            df['mixing_height'] = 1000 * (1 + df['temp'] / 30) * (1 + df['wind_speed'] / 10)
        
        return df
    
    def _build_base_models(self) -> Dict:
        """
        Build base models for ensemble
        
        Returns:
            Dictionary of base models
        """
        models = {
            'xgboost': xgb.XGBRegressor(
                n_estimators=500,
                max_depth=8,
                learning_rate=0.05,
                subsample=0.8,
                colsample_bytree=0.8,
                min_child_weight=3,
                gamma=0.1,
                random_state=42,
                tree_method='hist',
                early_stopping_rounds=50
            ),
            'lightgbm': lgb.LGBMRegressor(
                n_estimators=500,
                max_depth=8,
                learning_rate=0.05,
                num_leaves=64,
                subsample=0.8,
                colsample_bytree=0.8,
                min_child_samples=20,
                random_state=42,
                verbose=-1
            ),
            'catboost': CatBoostRegressor(
                iterations=500,
                depth=8,
                learning_rate=0.05,
                l2_leaf_reg=3,
                random_seed=42,
                verbose=False
            ),
            'random_forest': RandomForestRegressor(
                n_estimators=300,
                max_depth=15,
                min_samples_split=10,
                min_samples_leaf=4,
                random_state=42,
                n_jobs=-1
            )
        }
        
        return models
    
    def train(self, data_path: str, target_pollutant: str = 'pm2_5'):
        """
        Train ensemble model on real data
        
        Args:
            data_path: Path to training data CSV
            target_pollutant: Pollutant to predict
        """
        print(f"\n{'='*70}")
        print(f"TRAINING ADVANCED ENSEMBLE MODEL")
        print(f"{'='*70}")
        print(f"Target: {target_pollutant.upper()}")
        print(f"Data: {data_path}")
        
        # Load data
        df = pd.DataFrame(pd.read_csv(data_path))
        print(f"Loaded {len(df)} samples")
        
        # Engineer features
        df = self._engineer_features(df)
        
        # Select features (exclude target and metadata)
        exclude_cols = ['timestamp', 'city', 'station'] + self.pollutants
        feature_cols = [col for col in df.columns if col not in exclude_cols]
        
        X = df[feature_cols].fillna(0)
        y = df[target_pollutant].fillna(df[target_pollutant].median())
        
        self.feature_names = feature_cols
        print(f"Features: {len(self.feature_names)}")
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Time-series split
        tscv = TimeSeriesSplit(n_splits=5)
        
        # Train base models
        base_models = self._build_base_models()
        trained_models = {}
        
        for name, model in base_models.items():
            print(f"\nTraining {name}...")
            
            # Cross-validation
            cv_scores = cross_val_score(model, X_scaled, y, cv=tscv, 
                                       scoring='r2', n_jobs=-1)
            print(f"  CV R² scores: {cv_scores}")
            print(f"  Mean CV R²: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})")
            
            # Train on full data
            model.fit(X_scaled, y)
            trained_models[name] = model
            
            # Evaluate
            y_pred = model.predict(X_scaled)
            r2 = r2_score(y, y_pred)
            mae = mean_absolute_error(y, y_pred)
            rmse = np.sqrt(mean_squared_error(y, y_pred))
            
            print(f"  Train R²: {r2:.4f}, MAE: {mae:.2f}, RMSE: {rmse:.2f}")
        
        self.models[target_pollutant] = trained_models
        
        # Train meta-model (stacking)
        print(f"\nTraining meta-model...")
        meta_features = np.column_stack([
            model.predict(X_scaled) for model in trained_models.values()
        ])
        
        self.meta_model = Ridge(alpha=1.0)
        self.meta_model.fit(meta_features, y)
        
        # Final evaluation
        final_pred = self.meta_model.predict(meta_features)
        final_r2 = r2_score(y, final_pred)
        final_mae = mean_absolute_error(y, final_pred)
        final_rmse = np.sqrt(mean_squared_error(y, final_pred))
        
        self.metrics[target_pollutant] = {
            'r2': round(final_r2, 4),
            'mae': round(final_mae, 2),
            'rmse': round(final_rmse, 2)
        }
        
        print(f"\n{'='*70}")
        print(f"ENSEMBLE MODEL TRAINED")
        print(f"{'='*70}")
        print(f"Final R²: {final_r2:.4f}")
        print(f"Final MAE: {final_mae:.2f}")
        print(f"Final RMSE: {final_rmse:.2f}")
        print(f"{'='*70}\n")
        
        # Save model
        self.save_model(target_pollutant)
    
    def predict(self, features: Dict) -> Dict:
        """
        Make prediction using ensemble
        
        Args:
            features: Dictionary of input features
            
        Returns:
            Prediction with confidence interval
        """
        # Convert to DataFrame
        df = pd.DataFrame([features])
        df = self._engineer_features(df)
        
        # Select and scale features
        X = df[self.feature_names].fillna(0)
        X_scaled = self.scaler.transform(X)
        
        # Get predictions from base models
        predictions = {}
        for pollutant, models in self.models.items():
            base_preds = np.array([
                model.predict(X_scaled)[0] for model in models.values()
            ])
            
            # Meta-model prediction
            final_pred = self.meta_model.predict(base_preds.reshape(1, -1))[0]
            
            # Confidence interval (based on base model variance)
            std = np.std(base_preds)
            ci_lower = max(0, final_pred - 1.96 * std)
            ci_upper = final_pred + 1.96 * std
            
            predictions[pollutant] = {
                'value': round(final_pred, 2),
                'confidence_interval': {
                    'lower': round(ci_lower, 2),
                    'upper': round(ci_upper, 2),
                    'margin': round(1.96 * std, 2)
                },
                'base_predictions': {
                    name: round(pred, 2) 
                    for name, pred in zip(models.keys(), base_preds)
                }
            }
        
        return predictions
    
    def save_model(self, pollutant: str):
        """Save trained model"""
        model_file = os.path.join(self.model_dir, f'{pollutant}_ensemble.pkl')
        
        with open(model_file, 'wb') as f:
            pickle.dump({
                'models': self.models[pollutant],
                'meta_model': self.meta_model,
                'scaler': self.scaler,
                'feature_names': self.feature_names,
                'metrics': self.metrics.get(pollutant, {})
            }, f)
        
        print(f"Model saved to: {model_file}")
    
    def load_model(self, pollutant: str):
        """Load trained model"""
        model_file = os.path.join(self.model_dir, f'{pollutant}_ensemble.pkl')
        
        if os.path.exists(model_file):
            with open(model_file, 'rb') as f:
                data = pickle.load(f)
                self.models[pollutant] = data['models']
                self.meta_model = data['meta_model']
                self.scaler = data['scaler']
                self.feature_names = data['feature_names']
                self.metrics[pollutant] = data['metrics']
            
            print(f"Model loaded from: {model_file}")
            return True
        else:
            print(f"Model file not found: {model_file}")
            return False


if __name__ == "__main__":
    # Test with synthetic data (replace with real data path)
    print("Advanced Ensemble Model - Test Mode")
    print("Replace with real CPCB data for production training")
