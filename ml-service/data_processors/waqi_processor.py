import requests
import os
import time
from datetime import datetime

class WAQIProcessor:
    def __init__(self):
        # Users can get a free token at https://aqicn.org/api/
        self.api_token = os.getenv("WAQI_API_TOKEN", "demo") # Placeholder 'demo' works for limited testing
        self.base_url = "https://api.waqi.info"

    def fetch_ground_truth(self, lat, lon):
        """
        Fetch the nearest official station data using WAQI geolocalized feed.
        Returns a standardized station object.
        """
        try:
            url = f"{self.base_url}/feed/geo:{lat};{lon}/?token={self.api_token}"
            response = requests.get(url, timeout=10)
            data = response.json()

            if data.get("status") == "ok":
                res = data["data"]
                iaqi = res.get("iaqi", {})
                
                # WAQI provides iaqi (individual air quality index) values 
                # which are often directly PM2.5 concentrations or scaled indices.
                # For PM2.5 and PM10, they usually provide the concentration in µg/m³ if available.
                
                pm25 = iaqi.get("pm25", {}).get("v", 0)
                pm10 = iaqi.get("pm10", {}).get("v", 0)
                no2 = iaqi.get("no2", {}).get("v", 0)
                so2 = iaqi.get("so2", {}).get("v", 0)
                co = iaqi.get("co", {}).get("v", 0)
                o3 = iaqi.get("o3", {}).get("v", 0)
                
                # Official AQI for the station
                aqi = res.get("aqi", 0)
                
                station_name = res.get("city", {}).get("name", "Unknown WAQI Station")
                
                return {
                    "station_source": f"WAQI Station: {station_name}",
                    "values": {
                        "pm2_5": float(pm25),
                        "pm10": float(pm10),
                        "aqi": int(aqi),
                        "no2": float(no2),
                        "so2": float(so2),
                        "co": float(co),
                        "o3": float(o3),
                        "nh3": 0.0 # WAQI rarely provides NH3
                    },
                    "status": "active",
                    "last_updated": res.get("time", {}).get("s", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
                }
            return None
        except Exception as e:
            print(f"[WAQI] Error fetching data for {lat}, {lon}: {e}")
            return None

    def fetch_by_city(self, city):
        """
        Fetch air quality for a specific city name.
        """
        try:
            url = f"{self.base_url}/feed/{city}/?token={self.api_token}"
            response = requests.get(url, timeout=10)
            data = response.json()

            if data.get("status") == "ok":
                # Reshape to match the geo feed logic
                return self.fetch_ground_truth(data["data"]["city"]["geo"][0], data["data"]["city"]["geo"][1])
            return None
        except Exception as e:
            print(f"[WAQI] Error fetching data for city {city}: {e}")
            return None
