import requests
import time

def trigger():
    url = "http://localhost:8000/predict/pollution"
    payload = {
        "lat": 19.0760,
        "lon": 72.8777,
        "features": {"humidity": 50, "temp": 30, "wind_speed": 10}
    }
    
    print(f"Sending request to {url}...")
    try:
        res = requests.post(url, json=payload)
        print(f"Status Code: {res.status_code}")
        print("Response:", res.json())
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    time.sleep(2) # Give server a moment
    trigger()
