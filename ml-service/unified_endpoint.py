

# ============================================================================
# UNIFIED PREDICTION ENDPOINT
# Single source of truth - uses Hybrid Persistence Model only
# CPCB as actual when available, NASA satellite as reference fallback
# ============================================================================

@app.post("/predict/pollution/unified")
def predict_pollution_unified(req: UnifiedPredictionRequest):
    """
    Unified prediction endpoint - single model, clear data sources
    
    Returns:
        - prediction: Hybrid Persistence Model prediction
        - actual: CPCB station data (when available)
        - reference: NASA satellite estimation (when CPCB not available)
        - data_source: "CPCB Station" or "NASA Satellite"
    """
    try:
        from data_processors.satellite_processor import SatelliteProcessor
        from data_processors.cpcb_processor import CPCBProcessor
        from models.pm_prediction.model_persistence import HybridModel
        from models.pm_prediction.model import PMPredictionModel
        from datetime import datetime
        
        # ===== STEP 1: Fetch Satellite Data (ONCE) =====
        sat = SatelliteProcessor()
        sat_data = sat.fetch_modis_aod(req.lat, req.lon)
        aod = sat_data.get("aod", 0.5)
        
        # ===== STEP 2: Get Weather Features =====
        features = req.features or {}
        humidity = features.get("humidity", 60.0)
        temp = features.get("temp", 25.0)
        wind_speed = features.get("wind_speed", 8.0)
        hour = datetime.now().hour
        
        # ===== STEP 3: Make Prediction (Hybrid Persistence Model) =====
        model = HybridModel()
        predictions = model.predict(
            aod=aod,
            humidity=humidity,
            temp=temp,
            wind_speed=wind_speed,
            hour=hour,
            lat=req.lat,
            lon=req.lon
        )
        
        # Extract prediction values
        prediction_values = {k: float(v['value']) for k, v in predictions.items()}
        confidence_intervals = {k: v['confidence_interval'] for k, v in predictions.items()}
        
        # ===== STEP 4: Try to Get CPCB Actual Data =====
        actual_data = None
        data_source = None
        
        if req.city:
            try:
                cpcb = CPCBProcessor()
                cpcb_result = cpcb.fetch_ground_pm(req.city, req.lat, req.lon)
                
                if cpcb_result and cpcb_result.get('stations'):
                    station = cpcb_result['stations'][0]
                    if station.get('pollutant_avg'):
                        actual_data = {
                            'pm2_5': float(station['pollutant_avg'].get('PM2.5')) if station['pollutant_avg'].get('PM2.5') else None,
                            'pm10': float(station['pollutant_avg'].get('PM10')) if station['pollutant_avg'].get('PM10') else None,
                            'aqi': float(station.get('aqi')) if station.get('aqi') else None,
                            'no2': float(station['pollutant_avg'].get('NO2')) if station['pollutant_avg'].get('NO2') else None,
                            'so2': float(station['pollutant_avg'].get('SO2')) if station['pollutant_avg'].get('SO2') else None,
                            'co': float(station['pollutant_avg'].get('CO')) if station['pollutant_avg'].get('CO') else None,
                            'o3': float(station['pollutant_avg'].get('O3')) if station['pollutant_avg'].get('O3') else None
                        }
                        data_source = "CPCB Station"
                        print(f"[Unified] Using CPCB station data for {req.city}")
            except Exception as e:
                print(f"[Unified] CPCB fetch failed: {e}")
        
        # ===== STEP 5: Fallback to NASA Satellite Reference =====
        if not actual_data:
            print(f"[Unified] No CPCB data, using NASA satellite as reference")
            try:
                # Use Random Forest model with NASA satellite data as reference
                nasa_model = PMPredictionModel()
                nasa_predictions = nasa_model.predict(aod, humidity, temp, wind_speed)
                
                actual_data = {
                    'pm2_5': float(nasa_predictions.get('pm2_5')) if nasa_predictions.get('pm2_5') else None,
                    'pm10': float(nasa_predictions.get('pm10')) if nasa_predictions.get('pm10') else None,
                    'aqi': float(nasa_predictions.get('aqi')) if nasa_predictions.get('aqi') else None,
                    'no2': float(nasa_predictions.get('no2')) if nasa_predictions.get('no2') else None,
                    'so2': float(nasa_predictions.get('so2')) if nasa_predictions.get('so2') else None,
                    'co': float(nasa_predictions.get('co')) if nasa_predictions.get('co') else None,
                    'o3': float(nasa_predictions.get('o3')) if nasa_predictions.get('o3') else None
                }
                data_source = "NASA Satellite"
            except Exception as e:
                print(f"[Unified] NASA fallback failed: {e}")
                data_source = "Not Available"
        
        # ===== STEP 6: Calculate Comparison Metrics =====
        comparison = None
        if actual_data and data_source:
            comparison = {}
            for pollutant in ['pm2_5', 'pm10', 'aqi', 'no2']:
                actual_val = actual_data.get(pollutant)
                pred_val = prediction_values.get(pollutant)
                
                if actual_val and pred_val and actual_val > 0:
                    error = abs(pred_val - actual_val)
                    accuracy = max(0, 100 - (error / actual_val * 100))
                    
                    comparison[pollutant] = {
                        'actual': float(actual_val),
                        'predicted': float(pred_val),
                        'error': float(error),
                        'accuracy': round(accuracy, 2)
                    }
        
        # ===== STEP 7: Return Unified Response =====
        return {
            "prediction": prediction_values,
            "confidence_intervals": {
                k: {
                    'lower': float(v['lower']),
                    'upper': float(v['upper']),
                    'margin': float(v['margin'])
                } for k, v in confidence_intervals.items()
            },
            "actual": actual_data,
            "data_source": data_source,
            "comparison": comparison,
            "satellite_aod": float(aod),
            "model_type": "Hybrid Persistence",
            "input_features": {
                "aod": float(aod),
                "humidity": float(humidity),
                "temp": float(temp),
                "wind_speed": float(wind_speed),
                "hour": int(hour),
                "lat": float(req.lat),
                "lon": float(req.lon)
            }
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Unified prediction failed: {str(e)}")


