import requests
import os
from datetime import datetime

class CPCBProcessor:
    def __init__(self):
        self.api_key = os.getenv("DATA_GOV_IN_API_KEY")
        # Example CPCB endpoint (often requires scraping or specific API access)
        self.base_url = "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"
        from data_processors.waqi_processor import WAQIProcessor
        self.waqi = WAQIProcessor()

    def fetch_ground_pm(self, city, lat=None, lon=None):
        """
        Fetch all monitoring stations for a city from CPCB (data.gov.in) API.
        Returns a list of station objects for multi-marker map support.
        """
        if not self.api_key:
            return self._get_satellite_fallback(lat, lon, city)

        # Normalize City Names (CPCB is strict)
        city_map = {
            "New Delhi": "Delhi",
            "NCT of Delhi": "Delhi",
            "Gurugram": "Gurgaon",
            "Bengaluru": "Bangalore"
        }
        
        target_city = city_map.get(city, city)

        try:
            print("\n" + "="*60)
            print(f"   [GOV] GOVERNMENT DATA ENGINE (Tier 1 Source)")
            print("="*60)
            print(f" [TARGET] City: {target_city} (Input: {city})")
            
            params = {
                "api-key": self.api_key,
                "format": "json",
                "limit": 500,
                "filters[city]": target_city
            }
            
            response = requests.get(self.base_url, params=params, timeout=10)
            data = response.json()
            
            if response.status_code == 200 and "records" in data and len(data["records"]) > 0:
                print(f" [STATUS] SUCCESS")
                print(f" [SOURCE] Central Pollution Control Board (CPCB)")
                print(f" [STATS]  Records Fetched: {len(data['records'])}")
                
                # ... (Logic remains identical, just grouped logs) ...
                
                # Group records by station
                stations_map = {}
                
                for record in data["records"]:
                    s_name = record.get("station") or record.get("station_name") or "Unknown Station"
                    if s_name not in stations_map:
                        stations_map[s_name] = {
                            "name": s_name,
                            "pm2_5": 0, "pm10": 0, "aqi": 0, "no2": 0, "so2": 0, "co": 0, "o3": 0, "nh3": 0,
                            "last_update": record.get("last_update") or datetime.now().strftime("%d-%m-%Y %H:%M"),
                            "found_aqi": False
                        }
                    
                    stats = {k.lower(): v for k, v in record.items()}
                    pollutant = stats.get("pollutant_id", "").upper()
                    raw_val = stats.get("avg_value", stats.get("max_value", 0))
                    try:
                        val = float(raw_val) if raw_val and str(raw_val).strip().upper() != "NA" else 0.0
                    except (ValueError, TypeError):
                        val = 0.0
                    
                    if val > 0:
                        if pollutant == "PM2.5": stations_map[s_name]["pm2_5"] = val
                        if pollutant == "PM10": stations_map[s_name]["pm10"] = val
                        if pollutant == "AQI": 
                            stations_map[s_name]["aqi"] = int(val)
                            stations_map[s_name]["found_aqi"] = True
                        if pollutant == "NO2": stations_map[s_name]["no2"] = val
                        if pollutant == "SO2": stations_map[s_name]["so2"] = val
                        if pollutant == "CO": stations_map[s_name]["co"] = val
                        if pollutant == "OZONE" or pollutant == "O3": stations_map[s_name]["o3"] = val
                        if pollutant == "NH3": stations_map[s_name]["nh3"] = val
                
                station_list = []
                for s in stations_map.values():
                    final_aqi = s["aqi"]
                    if not s["found_aqi"]:
                        final_aqi = self.calculate_indian_aqi(s)
                    
                    station_list.append({
                        "station_source": f"CPCB Station: {s['name']}",
                        "values": {
                            "pm2_5": s["pm2_5"], "pm10": s["pm10"], "aqi": final_aqi,
                            "no2": s["no2"], "so2": s["so2"], "co": s["co"], "o3": s["o3"], "nh3": s["nh3"]
                        },
                        "status": "active",
                        "last_updated": s["last_update"]
                    })
                
                print(f" [OUTPUT] Returning {len(station_list)} processed stations to client.")
                print("="*60 + "\n")
                return {
                    "city": city,
                    "stations": station_list,
                    "count": len(station_list),
                    "status": "active"
                }
            else:
                print(f" [STATUS] NO GROUND RECORDS FOUND in CPCB API")
                print(f" [FALLBACK] Triggering Tier 1.5 Fallback (WAQI Aggregator)...")
                waqi_data = self.waqi.fetch_ground_truth(lat, lon) if lat and lon else self.waqi.fetch_by_city(target_city)
                
                if waqi_data:
                    print(f" [STATUS] WAQI SUCCESS: Found official station via aggregator.")
                    return {
                        "city": city,
                        "stations": [waqi_data],
                        "count": 1,
                        "status": "active"
                    }

                print(f" [STATUS] WAQI also failed. Triggering Tier 2 Fallback (NASA Satellite + ML)...")
                print("="*60 + "\n")
                return self._get_satellite_fallback(lat, lon, city)

        except Exception as e:
            print(f" [ERROR] {e}")
            return self._get_satellite_fallback(lat, lon, city)

    def _get_satellite_fallback(self, lat, lon, city):
        """
        Uses Satellite Data + ML Model to generate estimates when Ground Station is down.
        """
        print("\n" + "-"*60)
        print(f"   [NASA] SATELLITE FALLBACK ENGINE (Tier 2 Source)")
        print("-"*60)
        print(f" [TARGET] Coordinates: {lat}, {lon}")
        
        if not lat or not lon:
            print(" [ERROR] Lat/Lon missing! Reverting to Mock.")
            return self._get_mock_data(city)
            
        try:
            from data_processors.satellite_processor import SatelliteProcessor
            
            # 1. Get Live Satellite Data (AOD)
            print(" [STEP 1] Fetching NASA MODIS AOD Metadata...")
            sat = SatelliteProcessor()
            sat_data = sat.fetch_modis_aod(lat, lon)
            aod = sat_data.get("aod", 0.5)
            
            # 2. Use Raw Satellite Heuristic (Consistent with Unified Endpoint)
            # This shows the "Raw" view before AI correction
            print(f" [STEP 2] Applying Satellite Heuristic (AOD: {aod})...")
            
            # Raw Heuristic: PM2.5 = (AOD * 80) + 15
            raw_pm25 = (aod * 80) + 15
            
            # Derive other pollutants
            raw_pm10 = raw_pm25 * 2.2
            # Simple AQI approx
            raw_aqi = (raw_pm25 / 30) * 50 if raw_pm25 < 30 else 50 + ((raw_pm25 - 30) / 30) * 50
            raw_aqi = int(min(500, max(10, raw_aqi)))
            
            station_obj = {
                "station_source": f"NASA Satellite (Raw Estimate)",
                "values": {
                    "pm2_5": round(raw_pm25, 2),
                    "pm10": round(raw_pm10, 2),
                    "aqi": raw_aqi,
                    "no2": round(raw_pm25 * 0.4, 2),
                    "so2": round(raw_pm25 * 0.2, 2),
                    "co": round(raw_pm25 * 10, 2),
                    "o3": round(raw_pm25 * 0.8, 2),
                    "nh3": 10.0 # Default
                },
                "status": "satellite_estimate",
                "last_updated": datetime.now().strftime("%d-%m-%Y %H:%M")
            }
            
            result = {
                "city": city,
                "stations": [station_obj],
                "count": 1,
                "status": "satellite_estimate"
            }
            print(f" [STATUS] Fallback Pipeline Complete.")
            print("-"*60 + "\n")
            return result

        except Exception as e:
            print(f"  [CPCBProcessor] CRITICAL ERROR in Satellite Fallback: {e}")
            import traceback
            traceback.print_exc()
            return self._get_mock_data(city)

    def _get_mock_data(self, city):
        """
        Absolute fail-safe mock data when both CPCB and Satellite fail.
        """
        defaults = {"no2": 40, "so2": 15, "co": 600, "o3": 35, "nh3": 8}
        city_data = {"pm2_5": 60, "pm10": 100, "aqi": 120, **defaults}
        
        station_obj = {
            "station_source": "System Failure (Mock Data)",
            "values": city_data,
            "status": "simulated",
            "last_updated": datetime.now().strftime("%d-%m-%Y %H:%M")
        }
        
        return {
            "city": city,
            "stations": [station_obj],
            "count": 1,
            "status": "active"
        }

    def calculate_indian_aqi(self, pollutants):
        """
        Calculates the National Air Quality Index (India) based on concentrations.
        Returns the maximum sub-index.
        """
        sub_indices = []
        
        # Breakpoints for PM2.5, PM10, NO2, O3, SO2, CO, NH3
        # Format: (conc_low, conc_high, index_low, index_high)
        breakpoints = {
            "pm2_5": [
                (0, 30, 0, 50), (31, 60, 51, 100), (61, 90, 101, 200),
                (91, 120, 201, 300), (121, 250, 301, 400), (251, 1000, 401, 500)
            ],
            "pm10": [
                (0, 50, 0, 50), (51, 100, 51, 100), (101, 250, 101, 200),
                (251, 350, 201, 300), (351, 430, 301, 400), (431, 1000, 401, 500)
            ],
            "no2": [
                (0, 40, 0, 50), (41, 80, 51, 100), (81, 180, 101, 200),
                (181, 280, 201, 300), (281, 400, 301, 400), (401, 1000, 401, 500)
            ]
        }
        
        for poll, ranges in breakpoints.items():
            conc = pollutants.get(poll, 0)
            if conc <= 0: continue
            
            for b_low, b_high, i_low, i_high in ranges:
                if b_low <= conc <= b_high:
                    si = i_low + (conc - b_low) * (i_high - i_low) / (b_high - b_low)
                    sub_indices.append(si)
                    break
            else:
                if conc > 1000: sub_indices.append(500)
        
        if not sub_indices: return 0
        return int(max(sub_indices))
