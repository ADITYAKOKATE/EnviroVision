"""
Real-Time Data Collection for Model Training
Collects live CPCB + Weather data to build training dataset
Uses existing working CPCBProcessor + OpenWeatherMap
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

import pandas as pd
import numpy as np
from datetime import datetime
import time
from data_processors.cpcb_processor import CPCBProcessor
from data_collectors.weather_collector import WeatherCollector

class RealTimeDataCollector:
    """Collect real-time data for training"""
    
    def __init__(self, output_dir='data/training'):
        self.output_dir = output_dir
        os.makedirs(output_dir, exist_ok=True)
        
        self.cpcb = CPCBProcessor()
        self.weather = WeatherCollector()
        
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
    
    def collect_snapshot(self) -> pd.DataFrame:
        """
        Collect one snapshot of data from all cities
        
        Returns:
            DataFrame with current data
        """
        print(f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Collecting snapshot...")
        
        all_data = []
        
        for city, (lat, lon) in self.cities.items():
            try:
                # Get CPCB data
                cpcb_data = self.cpcb.fetch_ground_pm(city, lat, lon)
                
                # Get weather data
                weather_data = self.weather.get_current_weather(lat, lon)
                
                if cpcb_data and cpcb_data.get('stations') and weather_data:
                    # Process each station
                    for station in cpcb_data['stations']:
                        if station.get('pollutant_avg'):
                            row = {
                                'timestamp': datetime.now(),
                                'city': city,
                                'station': station.get('station'),
                                'lat': lat,
                                'lon': lon,
                                
                                # Pollutants
                                'pm2_5': station['pollutant_avg'].get('PM2.5'),
                                'pm10': station['pollutant_avg'].get('PM10'),
                                'no2': station['pollutant_avg'].get('NO2'),
                                'so2': station['pollutant_avg'].get('SO2'),
                                'co': station['pollutant_avg'].get('CO'),
                                'o3': station['pollutant_avg'].get('O3'),
                                'nh3': station['pollutant_avg'].get('NH3'),
                                'aqi': station.get('aqi'),
                                
                                # Weather
                                'temp': weather_data['temp'],
                                'humidity': weather_data['humidity'],
                                'pressure': weather_data['pressure'],
                                'wind_speed': weather_data['wind_speed'],
                                'wind_deg': weather_data['wind_deg'],
                                'clouds': weather_data['clouds'],
                                'visibility': weather_data.get('visibility', 10000),
                            }
                            
                            all_data.append(row)
                    
                    print(f"  ✓ {city}: {len(cpcb_data['stations'])} stations")
                else:
                    print(f"  ✗ {city}: No data")
                
                time.sleep(0.5)  # Rate limiting
                
            except Exception as e:
                print(f"  ✗ {city}: Error - {e}")
        
        if all_data:
            df = pd.DataFrame(all_data)
            print(f"\n[Collected] {len(df)} records from {df['city'].nunique()} cities")
            return df
        else:
            print("\n[Warning] No data collected in this snapshot")
            return pd.DataFrame()
    
    def collect_batch(self, num_snapshots: int = 10, interval_minutes: int = 30):
        """
        Collect multiple snapshots over time
        
        Args:
            num_snapshots: Number of snapshots to collect
            interval_minutes: Minutes between snapshots
        """
        print(f"\n{'='*70}")
        print(f"REAL-TIME DATA COLLECTION")
        print(f"{'='*70}")
        print(f"Snapshots: {num_snapshots}")
        print(f"Interval: {interval_minutes} minutes")
        print(f"Total time: ~{num_snapshots * interval_minutes / 60:.1f} hours")
        print(f"{'='*70}\n")
        
        all_snapshots = []
        
        for i in range(num_snapshots):
            print(f"\n--- Snapshot {i+1}/{num_snapshots} ---")
            
            snapshot = self.collect_snapshot()
            
            if not snapshot.empty:
                all_snapshots.append(snapshot)
                
                # Save incremental
                snapshot_file = os.path.join(
                    self.output_dir, 
                    f'snapshot_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv'
                )
                snapshot.to_csv(snapshot_file, index=False)
                print(f"[Saved] {snapshot_file}")
            
            if i < num_snapshots - 1:
                wait_seconds = interval_minutes * 60
                print(f"\n[Waiting] {interval_minutes} minutes until next snapshot...")
                time.sleep(wait_seconds)
        
        # Combine all snapshots
        if all_snapshots:
            combined = pd.concat(all_snapshots, ignore_index=True)
            
            combined_file = os.path.join(self.output_dir, 'training_data_realtime.csv')
            combined.to_csv(combined_file, index=False)
            
            print(f"\n{'='*70}")
            print(f"COLLECTION COMPLETE")
            print(f"{'='*70}")
            print(f"Total Records: {len(combined)}")
            print(f"Cities: {combined['city'].nunique()}")
            print(f"Stations: {combined['station'].nunique()}")
            print(f"Time Range: {combined['timestamp'].min()} to {combined['timestamp'].max()}")
            print(f"Saved to: {combined_file}")
            print(f"{'='*70}\n")
            
            return combined
        else:
            print("\n[Error] No data collected!")
            return pd.DataFrame()
    
    def quick_collect(self, samples_target: int = 1000):
        """
        Quick collection mode - collect as many samples as possible now
        
        Args:
            samples_target: Target number of samples
        """
        print(f"\n{'='*70}")
        print(f"QUICK COLLECTION MODE")
        print(f"{'='*70}")
        print(f"Target: {samples_target} samples")
        print(f"Strategy: Collect from all available stations NOW")
        print(f"{'='*70}\n")
        
        snapshot = self.collect_snapshot()
        
        if not snapshot.empty:
            # Save
            output_file = os.path.join(self.output_dir, 'training_data_quick.csv')
            snapshot.to_csv(output_file, index=False)
            
            print(f"\n{'='*70}")
            print(f"QUICK COLLECTION COMPLETE")
            print(f"{'='*70}")
            print(f"Collected: {len(snapshot)} samples")
            print(f"Cities: {snapshot['city'].nunique()}")
            print(f"Stations: {snapshot['station'].nunique()}")
            print(f"Coverage: {len(snapshot)/samples_target*100:.1f}% of target")
            print(f"Saved to: {output_file}")
            print(f"{'='*70}\n")
            
            if len(snapshot) >= 100:
                print("✅ Sufficient data for initial training!")
                print(f"   You can train the model with {len(snapshot)} samples")
                print(f"   Run more collections over time to improve accuracy")
            else:
                print("⚠️ Limited data - recommend collecting more snapshots")
                print(f"   Current: {len(snapshot)} samples")
                print(f"   Recommended: 500+ samples for good accuracy")
            
            return snapshot
        else:
            print("\n[Error] No data collected!")
            return pd.DataFrame()


def main():
    """Main execution"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Collect real-time data for training')
    parser.add_argument('--mode', choices=['quick', 'batch'], default='quick',
                       help='Collection mode')
    parser.add_argument('--snapshots', type=int, default=10,
                       help='Number of snapshots (batch mode)')
    parser.add_argument('--interval', type=int, default=30,
                       help='Minutes between snapshots (batch mode)')
    
    args = parser.parse_args()
    
    collector = RealTimeDataCollector()
    
    if args.mode == 'quick':
        df = collector.quick_collect(samples_target=1000)
    else:
        df = collector.collect_batch(
            num_snapshots=args.snapshots,
            interval_minutes=args.interval
        )
    
    if not df.empty:
        print("\n✅ Data collection successful!")
        print(f"   Next step: Train the ensemble model with this data")
        print(f"   Command: python -c \"from models.pm_prediction.model_ensemble import AdvancedEnsembleModel; m = AdvancedEnsembleModel(); m.train('data/training/training_data_quick.csv')\"")
    else:
        print("\n❌ Data collection failed!")
        print("   Check your internet connection and try again")


if __name__ == "__main__":
    main()
