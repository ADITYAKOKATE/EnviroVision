"""
Weather Data Collector
Fetches historical and real-time weather data for air quality prediction
"""

import requests
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import time
import os
from typing import Dict, Optional

class WeatherCollector:
    """Collect weather data from OpenWeatherMap API"""
    
    def __init__(self):
        self.api_key = os.getenv('OPENWEATHER_API_KEY', '')
        self.base_url = "https://api.openweathermap.org/data/2.5"
        
        # City coordinates
        self.city_coords = {
            'Delhi': (28.6139, 77.2090),
            'Mumbai': (19.0760, 72.8777),
            'Bangalore': (12.9716, 77.5946),
            'Kolkata': (22.5726, 88.3639),
            'Chennai': (13.0827, 80.2707),
            'Hyderabad': (17.3850, 78.4867),
            'Pune': (18.5204, 73.8567),
            'Ahmedabad': (23.0225, 72.5714),
            'Jaipur': (26.9124, 75.7873),
            'Lucknow': (26.8467, 80.9462)
        }
    
    def get_current_weather(self, lat: float, lon: float) -> Optional[Dict]:
        """
        Get current weather for a location
        
        Args:
            lat: Latitude
            lon: Longitude
            
        Returns:
            Weather data dictionary
        """
        try:
            url = f"{self.base_url}/weather"
            params = {
                'lat': lat,
                'lon': lon,
                'appid': self.api_key,
                'units': 'metric'
            }
            
            response = requests.get(url, params=params, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                
                return {
                    'temp': data['main']['temp'],
                    'feels_like': data['main']['feels_like'],
                    'temp_min': data['main']['temp_min'],
                    'temp_max': data['main']['temp_max'],
                    'pressure': data['main']['pressure'],
                    'humidity': data['main']['humidity'],
                    'wind_speed': data['wind']['speed'],
                    'wind_deg': data['wind'].get('deg', 0),
                    'clouds': data['clouds']['all'],
                    'visibility': data.get('visibility', 10000),
                    'weather_main': data['weather'][0]['main'],
                    'weather_description': data['weather'][0]['description'],
                    'timestamp': datetime.fromtimestamp(data['dt'])
                }
            else:
                print(f"Weather API Error: {response.status_code}")
                return None
                
        except Exception as e:
            print(f"Error fetching weather: {e}")
            return None
    
    def get_forecast(self, lat: float, lon: float, hours: int = 24) -> pd.DataFrame:
        """
        Get weather forecast
        
        Args:
            lat: Latitude
            lon: Longitude
            hours: Number of hours to forecast
            
        Returns:
            DataFrame with forecast data
        """
        try:
            url = f"{self.base_url}/forecast"
            params = {
                'lat': lat,
                'lon': lon,
                'appid': self.api_key,
                'units': 'metric',
                'cnt': min(hours // 3, 40)  # API returns 3-hour intervals
            }
            
            response = requests.get(url, params=params, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                forecasts = []
                
                for item in data['list']:
                    forecasts.append({
                        'timestamp': datetime.fromtimestamp(item['dt']),
                        'temp': item['main']['temp'],
                        'pressure': item['main']['pressure'],
                        'humidity': item['main']['humidity'],
                        'wind_speed': item['wind']['speed'],
                        'wind_deg': item['wind'].get('deg', 0),
                        'clouds': item['clouds']['all'],
                        'weather': item['weather'][0]['main']
                    })
                
                return pd.DataFrame(forecasts)
            else:
                print(f"Forecast API Error: {response.status_code}")
                return pd.DataFrame()
                
        except Exception as e:
            print(f"Error fetching forecast: {e}")
            return pd.DataFrame()
    
    def collect_all_cities_current(self) -> pd.DataFrame:
        """
        Collect current weather for all major cities
        
        Returns:
            DataFrame with current weather for all cities
        """
        print("\n[Weather] Collecting current weather for all cities...")
        
        all_weather = []
        
        for city, (lat, lon) in self.city_coords.items():
            weather = self.get_current_weather(lat, lon)
            
            if weather:
                weather['city'] = city
                weather['lat'] = lat
                weather['lon'] = lon
                all_weather.append(weather)
                print(f"    {city}: {weather['temp']}°C, {weather['humidity']}% humidity")
            
            time.sleep(0.5)  # Rate limiting
        
        if all_weather:
            df = pd.DataFrame(all_weather)
            print(f"\n[Weather] Collected weather for {len(df)} cities")
            return df
        else:
            return pd.DataFrame()
    
    def engineer_weather_features(self, weather: Dict) -> Dict:
        """
        Engineer advanced weather features for prediction
        
        Args:
            weather: Raw weather data
            
        Returns:
            Dictionary with engineered features
        """
        features = {
            # Basic meteorological
            'temp': weather.get('temp', 25),
            'humidity': weather.get('humidity', 50),
            'pressure': weather.get('pressure', 1013),
            'wind_speed': weather.get('wind_speed', 5),
            'wind_deg': weather.get('wind_deg', 0),
            'clouds': weather.get('clouds', 50),
            
            # Derived features
            'temp_humidity_interaction': weather.get('temp', 25) * weather.get('humidity', 50) / 100,
            'wind_pressure_ratio': weather.get('wind_speed', 5) / (weather.get('pressure', 1013) / 1000),
            'atmospheric_stability': weather.get('temp', 25) / (weather.get('wind_speed', 5) + 0.1),
            
            # Wind components
            'wind_u': weather.get('wind_speed', 5) * np.cos(np.radians(weather.get('wind_deg', 0))),
            'wind_v': weather.get('wind_speed', 5) * np.sin(np.radians(weather.get('wind_deg', 0))),
            
            # Boundary layer approximation
            'mixing_height': 1000 * (1 + weather.get('temp', 25) / 30) * (1 + weather.get('wind_speed', 5) / 10),
            
            # Dispersion potential
            'dispersion_index': weather.get('wind_speed', 5) * (1 - weather.get('humidity', 50) / 100)
        }
        
        return features


def main():
    """Test the weather collector"""
    collector = WeatherCollector()
    
    # Test current weather
    print("\n" + "="*70)
    print("WEATHER DATA COLLECTION TEST")
    print("="*70)
    
    # Get current weather for Delhi
    delhi_weather = collector.get_current_weather(28.6139, 77.2090)
    if delhi_weather:
        print("\nDelhi Current Weather:")
        for key, value in delhi_weather.items():
            print(f"  {key}: {value}")
        
        # Engineer features
        features = collector.engineer_weather_features(delhi_weather)
        print("\nEngineered Features:")
        for key, value in features.items():
            print(f"  {key}: {value:.2f}")
    
    # Collect all cities
    all_weather = collector.collect_all_cities_current()
    if not all_weather.empty:
        print(f"\n[SUCCESS] Collected weather for {len(all_weather)} cities")
        print(all_weather[['city', 'temp', 'humidity', 'wind_speed', 'pressure']].to_string())


if __name__ == "__main__":
    main()
