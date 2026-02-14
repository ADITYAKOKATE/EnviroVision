"""
CPCB-Only Data Collector
Collects real CPCB data with estimated weather features
Works without OpenWeatherMap API key
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

import pandas as pd
import numpy as np
from datetime import datetime
import time
from data_processors.cpcb_processor import CPCBProcessor

class CPCBOnlyCollector:
    """Collect CPCB data with estimated weather features"""
    
    def __init__(self, output_dir='data/training'):
        self.output_dir = output_dir
        os.makedirs(output_dir, exist_ok=True)
        
        self.cpcb = CPCBProcessor()
        
        self.cities = {
            'Delhi': (28.6139, 77.2090),
            'Mumbai': (19.0760, 72.8777),
            'Bangalore': (12.9716, 77.5946),
            'Kolkata': (22.5726, 88.3639),
            'Chennai': (13.0827, 80.2707),
            'Hyderabad': (17.3850, 78.4867),
            'Pune': (18.5204, 73.8567),
            'Ahmedabad': (23.0225, 72.5714)
        }
        
        # Typical weather patterns by city and season
        self.weather_patterns = {
            'Delhi': {'winter': (15, 60, 5), 'summer': (35, 30, 8), 'monsoon': (28, 80, 12)},
            'Mumbai': {'winter': (25, 65, 10), 'summer': (32, 70, 12), 'monsoon': (28, 85, 15)},
            'Bangalore': {'winter': (20, 55, 8), 'summer': (30, 45, 10), 'monsoon': (24, 75, 12)},
            'Kolkata': {'winter': (20, 70, 6), 'summer': (35, 60, 10), 'monsoon': (30, 85, 12)},
            'Chennai': {'winter': (25, 70, 12), 'summer': (35, 65, 15), 'monsoon': (30, 80, 18)},
            'Hyderabad': {'winter': (22, 50, 8), 'summer': (35, 40, 12), 'monsoon': (28, 75, 10)},
            'Pune': {'winter': (20, 55, 10), 'summer': (32, 45, 12), 'monsoon': (26, 80, 14)},
            'Ahmedabad': {'winter': (22, 45, 8), 'summer': (38, 35, 10), 'monsoon': (30, 75, 12)}
        }
    
    def estimate_weather(self, city: str, hour: int, month: int) -> dict:
        """
        Estimate weather based on typical patterns
        
        Args:
            city: City name
            hour: Hour of day (0-23)
            month: Month (1-12)
            
        Returns:
            Estimated weather features
        """
        # Determine season
        if month in [11, 12, 1, 2]:
            season = 'winter'
        elif month in [6, 7, 8, 9]:
            season = 'monsoon'
        else:
            season = 'summer'
        
        # Get base values
        base_temp, base_humidity, base_wind = self.weather_patterns.get(
            city, (25, 60, 10)
        )[season]
        
        # Add hourly variation
        temp_variation = 5 * np.sin((hour - 6) * np.pi / 12)  # Peak at 2 PM
        humidity_variation = -15 * np.sin((hour - 6) * np.pi / 12)  # Inverse of temp
        
        temp = base_temp + temp_variation + np.random.normal(0, 2)
        humidity = np.clip(base_humidity + humidity_variation + np.random.normal(0, 5), 20, 95)
        wind_speed = base_wind + np.random.normal(0, 2)
        
        return {
            'temp': round(temp, 1),
            'humidity': round(humidity, 1),
            'pressure': 1013 + np.random.normal(0, 5),
            'wind_speed': max(1, round(wind_speed, 1)),
            'wind_deg': np.random.randint(0, 360),
            'clouds': np.random.randint(20, 80),
            'visibility': 8000 if season == 'monsoon' else 10000
        }
    
    def collect_now(self) -> pd.DataFrame:
        """Collect current CPCB data from all cities"""
        print(f"\n{'='*70}")
        print(f"CPCB DATA COLLECTION (No Weather API Required)")
        print(f"{'='*70}")
        print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"Cities: {len(self.cities)}")
        print(f"{'='*70}\n")
        
        all_data = []
        now = datetime.now()
        
        for city, (lat, lon) in self.cities.items():
            try:
                # Get CPCB data
                cpcb_data = self.cpcb.fetch_ground_pm(city, lat, lon)
                
                # Estimate weather
                weather = self.estimate_weather(city, now.hour, now.month)
                
                if cpcb_data and cpcb_data.get('stations'):
                    # Process each station
                    for station in cpcb_data['stations']:
                        if station.get('pollutant_avg'):
                            row = {
                                'timestamp': now,
                                'city': city,
                                'station': station.get('station'),
                                'lat': lat,
                                'lon': lon,
                                
                                # Pollutants (real data)
                                'pm2_5': station['pollutant_avg'].get('PM2.5'),
                                'pm10': station['pollutant_avg'].get('PM10'),
                                'no2': station['pollutant_avg'].get('NO2'),
                                'so2': station['pollutant_avg'].get('SO2'),
                                'co': station['pollutant_avg'].get('CO'),
                                'o3': station['pollutant_avg'].get('O3'),
                                'nh3': station['pollutant_avg'].get('NH3'),
                                'aqi': station.get('aqi'),
                                
                                # Weather (estimated)
                                'temp': weather['temp'],
                                'humidity': weather['humidity'],
                                'pressure': weather['pressure'],
                                'wind_speed': weather['wind_speed'],
                                'wind_deg': weather['wind_deg'],
                                'clouds': weather['clouds'],
                                'visibility': weather['visibility'],
                            }
                            
                            all_data.append(row)
                    
                    print(f"  ✓ {city}: {len(cpcb_data['stations'])} stations, {len([s for s in cpcb_data['stations'] if s.get('pollutant_avg')])} with data")
                else:
                    print(f"  ✗ {city}: No data available")
                
                time.sleep(0.5)
                
            except Exception as e:
                print(f"  ✗ {city}: Error - {e}")
        
        if all_data:
            df = pd.DataFrame(all_data)
            
            # Save
            output_file = os.path.join(self.output_dir, 'training_data_cpcb.csv')
            df.to_csv(output_file, index=False)
            
            print(f"\n{'='*70}")
            print(f"COLLECTION COMPLETE ✅")
            print(f"{'='*70}")
            print(f"Total Records: {len(df)}")
            print(f"Cities: {df['city'].nunique()}")
            print(f"Stations: {df['station'].nunique()}")
            print(f"Saved to: {output_file}")
            print(f"{'='*70}\n")
            
            # Data quality summary
            print("Data Quality:")
            for pollutant in ['pm2_5', 'pm10', 'no2', 'aqi']:
                non_null = df[pollutant].notna().sum()
                print(f"  {pollutant.upper()}: {non_null}/{len(df)} ({non_null/len(df)*100:.1f}%)")
            
            if len(df) >= 50:
                print(f"\n✅ Sufficient data for training!")
                print(f"   {len(df)} samples collected")
                print(f"   Ready to train ensemble model")
            else:
                print(f"\n⚠️ Limited data: {len(df)} samples")
                print(f"   Recommend: Run collection multiple times over different hours")
            
            return df
        else:
            print("\n❌ No data collected!")
            return pd.DataFrame()


def main():
    collector = CPCBOnlyCollector()
    df = collector.collect_now()
    
    if not df.empty and len(df) >= 50:
        print("\n" + "="*70)
        print("NEXT STEP: Train the ensemble model")
        print("="*70)
        print("Run this command:")
        print("  python train_ensemble.py")
        print("="*70)


if __name__ == "__main__":
    main()
