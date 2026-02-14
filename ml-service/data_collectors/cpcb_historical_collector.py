"""
CPCB Historical Data Collector
Collects real air quality measurements from CPCB stations for model training
"""

import requests
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import time
import json
import os
from typing import List, Dict, Optional

class CPCBHistoricalCollector:
    """Collect historical air quality data from CPCB stations"""
    
    def __init__(self, output_dir='data/historical'):
        self.base_url = "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"
        self.output_dir = output_dir
        os.makedirs(output_dir, exist_ok=True)
        
        # Major Indian cities with CPCB stations
        self.cities = [
            'Delhi', 'Mumbai', 'Bangalore', 'Kolkata', 'Chennai',
            'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
            'Kanpur', 'Nagpur', 'Indore', 'Bhopal', 'Patna'
        ]
        
        self.pollutants = ['PM2.5', 'PM10', 'NO2', 'SO2', 'CO', 'O3', 'NH3']
        
    def collect_city_data(self, city: str, start_date: str, end_date: str, 
                          max_records: int = 10000) -> pd.DataFrame:
        """
        Collect historical data for a specific city
        
        Args:
            city: City name
            start_date: Start date (YYYY-MM-DD)
            end_date: End date (YYYY-MM-DD)
            max_records: Maximum records to fetch
            
        Returns:
            DataFrame with historical measurements
        """
        print(f"\n[Collector] Fetching data for {city} ({start_date} to {end_date})...")
        
        all_data = []
        offset = 0
        limit = 1000  # API limit per request
        
        while offset < max_records:
            try:
                params = {
                    'api-key': os.getenv('DATA_GOV_API_KEY', ''),
                    'format': 'json',
                    'filters[city]': city,
                    'filters[from_date]': start_date,
                    'filters[to_date]': end_date,
                    'offset': offset,
                    'limit': limit
                }
                
                response = requests.get(self.base_url, params=params, timeout=30)
                
                if response.status_code == 200:
                    data = response.json()
                    records = data.get('records', [])
                    
                    if not records:
                        print(f"    No more records found (offset: {offset})")
                        break
                    
                    all_data.extend(records)
                    offset += limit
                    
                    print(f"    Fetched {len(records)} records (total: {len(all_data)})")
                    time.sleep(0.5)  # Rate limiting
                else:
                    print(f"    Error: HTTP {response.status_code}")
                    break
                    
            except Exception as e:
                print(f"    Error fetching data: {e}")
                break
        
        if all_data:
            df = pd.DataFrame(all_data)
            print(f"[Collector] Collected {len(df)} records for {city}")
            return df
        else:
            print(f"[Collector] No data collected for {city}")
            return pd.DataFrame()
    
    def collect_all_cities(self, months_back: int = 6) -> pd.DataFrame:
        """
        Collect data for all major cities
        
        Args:
            months_back: Number of months of historical data to collect
            
        Returns:
            Combined DataFrame with all city data
        """
        end_date = datetime.now()
        start_date = end_date - timedelta(days=months_back * 30)
        
        start_str = start_date.strftime('%Y-%m-%d')
        end_str = end_date.strftime('%Y-%m-%d')
        
        print(f"\n{'='*70}")
        print(f"CPCB HISTORICAL DATA COLLECTION")
        print(f"{'='*70}")
        print(f"Date Range: {start_str} to {end_str}")
        print(f"Cities: {len(self.cities)}")
        print(f"{'='*70}\n")
        
        all_city_data = []
        
        for city in self.cities:
            city_df = self.collect_city_data(city, start_str, end_str)
            
            if not city_df.empty:
                city_df['city'] = city
                all_city_data.append(city_df)
                
                # Save individual city data
                city_file = os.path.join(self.output_dir, f'{city.lower()}_historical.csv')
                city_df.to_csv(city_file, index=False)
                print(f"    Saved to {city_file}")
            
            time.sleep(1)  # Rate limiting between cities
        
        if all_city_data:
            combined_df = pd.concat(all_city_data, ignore_index=True)
            
            # Save combined dataset
            combined_file = os.path.join(self.output_dir, 'all_cities_historical.csv')
            combined_df.to_csv(combined_file, index=False)
            
            print(f"\n{'='*70}")
            print(f"COLLECTION COMPLETE")
            print(f"{'='*70}")
            print(f"Total Records: {len(combined_df)}")
            print(f"Cities: {combined_df['city'].nunique()}")
            print(f"Date Range: {combined_df['last_update'].min()} to {combined_df['last_update'].max()}")
            print(f"Saved to: {combined_file}")
            print(f"{'='*70}\n")
            
            return combined_df
        else:
            print("\n[Collector] No data collected!")
            return pd.DataFrame()
    
    def clean_and_process(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Clean and process the collected data
        
        Args:
            df: Raw DataFrame
            
        Returns:
            Cleaned DataFrame
        """
        print("\n[Processor] Cleaning data...")
        
        # Convert timestamp
        if 'last_update' in df.columns:
            df['timestamp'] = pd.to_datetime(df['last_update'])
        
        # Extract pollutant values
        pollutant_cols = {}
        for pollutant in self.pollutants:
            col_name = pollutant.lower().replace('.', '_')
            if pollutant in df.columns:
                df[col_name] = pd.to_numeric(df[pollutant], errors='coerce')
                pollutant_cols[pollutant] = col_name
        
        # Remove rows with all null pollutant values
        pollutant_col_names = list(pollutant_cols.values())
        df = df.dropna(subset=pollutant_col_names, how='all')
        
        # Add temporal features
        df['hour'] = df['timestamp'].dt.hour
        df['day_of_week'] = df['timestamp'].dt.dayofweek
        df['month'] = df['timestamp'].dt.month
        df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
        
        print(f"[Processor] Cleaned data: {len(df)} records")
        print(f"[Processor] Columns: {list(df.columns)}")
        
        return df


def main():
    """Main execution function"""
    collector = CPCBHistoricalCollector()
    
    # Collect 6 months of data
    df = collector.collect_all_cities(months_back=6)
    
    if not df.empty:
        # Clean and process
        df_clean = collector.clean_and_process(df)
        
        # Save processed data
        processed_file = 'data/historical/processed_training_data.csv'
        df_clean.to_csv(processed_file, index=False)
        print(f"\n[SUCCESS] Processed data saved to: {processed_file}")
        print(f"[SUCCESS] Ready for model training with {len(df_clean)} samples!")
    else:
        print("\n[ERROR] No data collected. Check API key and connectivity.")


if __name__ == "__main__":
    main()
