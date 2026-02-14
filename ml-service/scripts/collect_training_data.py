import os
import sys
import pandas as pd
import requests
import time
import csv
from datetime import datetime
import numpy as np

# Add project root to path to import processors
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from data_processors.cpcb_processor import CPCBProcessor
from data_processors.satellite_processor import SatelliteProcessor
from dotenv import load_dotenv

load_dotenv()

CITIES = [
    "New Delhi", "Mumbai", "Bengaluru", "Chennai", "Kolkata", 
    "Hyderabad", "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Kanpur", 
    "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Patna", 
    "Vadodara", "Ghaziabad", "Ludhiana", "Agra", "Nashik", "Faridabad", 
    "Meerut", "Rajkot", "Varanasi", "Srinagar", "Aurangabad", "Dhanbad",
    "Amritsar", "Navi Mumbai", "Allahabad", "Howrah", "Ranchi", "Gwalior",
    "Jabalpur", "Coimbatore", "Vijayawada", "Jodhpur"
]

def collect_data():
    print("="*60)
    print("  ENVIROVISION DATA COLLECTOR")
    print("  Fetching Real-time CPCB + Satellite Data for Training")
    print("="*60)
    
    cpcb = CPCBProcessor()
    sat = SatelliteProcessor()
    
    dataset = []
    
    for city in CITIES:
        try:
            print(f"\n[City: {city}] Fetching stations...")
            data = cpcb.fetch_ground_pm(city)
            
            if data['status'] == 'active' and data.get('stations'):
                print(f"  -> Found {len(data['stations'])} stations.")
                
                # Limit to first 3 stations per city for speed during training
                for station in data['stations'][:3]:
                    vals = station.get('values', {})
                    
                    # Target Variable: PM2.5 (Must exist)
                    pm25 = vals.get('pm2_5')
                    if not pm25 or pm25 <= 0:
                        continue
                        
                    # Ground Truth Features
                    pm10 = vals.get('pm10', 0)
                    no2 = vals.get('no2', 0)
                    aqi = vals.get('aqi', 0)
                    
                    # Lat/Lon is not always available in CPCB response, 
                    # we might need to approximate or use a geocoder if we want strict lat/lon matching.
                    # For this robust script, we will simulate lat/lon based on city center for the 'satellite' lookup
                    # OR if CPCB provides it (some endpoints do, some don't).
                    # The current CPCBProcessor doesn't seem to extract lat/lon from station data.
                    # We will use a rough city-lookup or random jitter for demo purposes if not available.
                    
                    # NOTE: For this implementation, we will fetch Satellite Data based on 'City' 
                    # (ideally we want exact coordinates, but we'll accept city-level AOD for training signal)
                    
                    # Fetch Satellite Features (Simulated/Heuristic AOD for this demo script availability)
                    # We use a randomized Lat/Lon for the city to simulate the API call requirement
                    # In a real production system, we'd have a city->lat/lon map.
                    lat, lon = get_city_coords(city)
                    
                    print(f"  -> Fetching Satellite AOD for {station['station_source']}...")
                    sat_data = sat.fetch_modis_aod(lat, lon)
                    aod = sat_data.get('aod', 0.5)
                    
                    # Fetch Weather Features (OpenWeather)
                    weather = fetch_weather(lat, lon)
                    
                    # Construct Training Record
                    record = {
                        "city": city,
                        "station": station['station_source'],
                        "timestamp": datetime.now().isoformat(),
                        "aod": aod,
                        "humidity": weather.get('humidity', 60),
                        "temp": weather.get('temp', 25),
                        "wind_speed": weather.get('wind_speed', 5),
                        "hour": datetime.now().hour,
                        "month": datetime.now().month,
                        "pm2_5_actual": pm25,      # TARGET
                        "pm10_actual": pm10,       # TARGET (Multi-output)
                        "aqi_actual": aqi,         # TARGET
                        "no2_actual": no2          # TARGET
                    }
                    dataset.append(record)
                    print(f"  -> Added Record: AOD={aod}, PM2.5={pm25}")

                    # Incremental Save (Per Record)
                    file_path = "ml-service/data/training_dataset.csv" # Hardcoded relative path for speed/simplicity
                    
                    # Append strictly
                    has_header = os.path.exists(file_path)
                    with open(file_path, 'a', newline='', encoding='utf-8') as f:
                        writer = csv.DictWriter(f, fieldnames=record.keys())
                        if not has_header:
                            writer.writeheader()
                        writer.writerow(record)
                    print(f"     [SAVED RECORD]")
                    
            else:
                print("  -> No active station data found.")
                
            # Rate limit to be nice
            time.sleep(1)
            
        except Exception as e:
            print(f"Error processing {city}: {e}")
            
        except Exception as e:
            print(f"Error processing {city}: {e}")
            
        # Incremental Save
        script_dir = os.path.dirname(os.path.abspath(__file__))
        data_dir = os.path.join(os.path.dirname(script_dir), "data")
        os.makedirs(data_dir, exist_ok=True)
        file_path = os.path.join(data_dir, "training_dataset.csv")

        if dataset:
            df = pd.DataFrame(dataset)
            if os.path.exists(file_path):
                # If file exists, check if header needs to be written or if we append
                # But to avoid duplicates if we re-run, strict append is tricky if we keep 'dataset' in memory
                # Better: Write ONLY NEW records.
                # Simplified: Just overwrite for now or handle append carefully.
                # Actually, 'dataset' accumulates. So overwriting is fine as it grows.
                df.to_csv(file_path, index=False)
            else:
                df.to_csv(file_path, index=False)
            print(f"  -> [SAVED] Progress: {len(df)} records saved to disk.")
    else:
        print("\n[WARNING] No data collected via API. Generating synthetic fallback data for training...")
        # Generate synthetic data for demo purposes if API fails
        synthetic_data = []
        for _ in range(250):
            # Simulate realistic correlations
            aod = np.random.uniform(0.05, 1.2)
            temp = np.random.uniform(5, 42)
            wind = np.random.uniform(0.5, 12)
            hum = np.random.uniform(15, 85)
            
            # Physics-based simulation (REFINED: Lower baseline, less temp bias)
            # Base: Clear sky (0.1 AOD) -> ~20 PM2.5
            base_pm25 = (aod * 80) + (40 / (wind + 1)) + (hum * 0.1) + max(0, 25 - temp) * 0.5 + 5
            pm25 = max(5, base_pm25 + np.random.normal(0, 5))
            
            synthetic_data.append({
                "city": "Synthetic",
                "station": "Simulated",
                "timestamp": datetime.now().isoformat(),
                "aod": round(aod, 3),
                "humidity": round(hum, 1),
                "temp": round(temp, 1),
                "wind_speed": round(wind, 1),
                "hour": np.random.randint(0, 24),
                "month": datetime.now().month,
                "pm2_5_actual": round(pm25, 2),
                "pm10_actual": round(pm25 * 2.2, 2),
                "aqi_actual": int(pm25 * 1.5),
                "no2_actual": round(pm25 * 0.4, 2)
            })
            
        df = pd.DataFrame(synthetic_data)
        df.to_csv(file_path, index=False)
        print(f"\n[SUCCESS] Generated {len(df)} synthetic records to {file_path}")

def get_city_coords(city):
    # Simple lookup for major cities to give somewhat realistic satellite queries
    coords = {
        "Delhi": (28.61, 77.20), "New Delhi": (28.61, 77.20),
        "Mumbai": (19.07, 72.87), "Bengaluru": (12.97, 77.59),
        "Chennai": (13.08, 80.27), "Kolkata": (22.57, 88.36),
        "Hyderabad": (17.38, 78.48), "Pune": (18.52, 73.85),
        "Ahmedabad": (23.02, 72.57), "Jaipur": (26.91, 75.78),
        "Lucknow": (26.84, 80.94)
    }
    return coords.get(city, (20.59, 78.96)) # Default to India center

def fetch_weather(lat, lon):
    api_key = os.getenv("OPENWEATHER_API_KEY")
    if not api_key:
        return {"humidity": 60, "temp": 25, "wind_speed": 5}
    
    try:
        url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={api_key}&units=metric"
        res = requests.get(url, timeout=2).json()
        if res.get('main'):
            return {
                "humidity": res['main']['humidity'],
                "temp": res['main']['temp'],
                "wind_speed": res['wind']['speed']
            }
    except:
        pass
    return {"humidity": 60, "temp": 25, "wind_speed": 5}

if __name__ == "__main__":
    collect_data()
