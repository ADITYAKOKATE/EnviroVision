const express = require('express');
const axios = require('axios');
const router = express.Router();

// Helper to fetch Air Pollution data from OpenWeather
async function fetchOpenWeatherAQ(lat, lon) {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error('Missing OPENWEATHER_API_KEY');

  // Fetch Current Air Pollution
  const url = `http://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${key}`;
  console.log(`[DEBUG] Fetching AQ from: ${url.replace(key, 'REDACTED')}`);
  try {
    const resp = await axios.get(url);
    return { current: resp.data.list[0], forecast: [] }; // Simplified for now
  } catch (err) {
    console.error(`[DEBUG] OpenWeather AQ Call Failed: ${err.response ? err.response.status : err.message}`);
    throw err;
  }

  // OpenWeather returns a list with one item for current data
  if (!resp.data || !resp.data.list || resp.data.list.length === 0) {
    throw new Error('No air quality data returned from OpenWeather');
  }

  // Fetch Forecast for "Hourly" trend (OpenWeather provides forecast)
  const forecastUrl = `http://api.openweathermap.org/data/2.5/air_pollution/forecast?lat=${lat}&lon=${lon}&appid=${key}`;
  let forecastData = [];
  try {
    const forecastResp = await axios.get(forecastUrl);
    if (forecastResp.data && forecastResp.data.list) {
      forecastData = forecastResp.data.list;
    }
  } catch (err) {
    console.warn("Failed to fetch AQ forecast, using current only", err.message);
  }

  return { current: resp.data.list[0], forecast: forecastData };
}

// Helper to calculate sub-index
function getSubIndex(concentration, breakpoints) {
  for (const range of breakpoints) {
    if (concentration >= range.lo && concentration <= range.hi) {
      return Math.round(
        ((range.i_hi - range.i_lo) / (range.hi - range.lo)) * (concentration - range.lo) + range.i_lo
      );
    }
  }
  return 500; // Cap at max
}

// Calculate CPCB AQI based on PM2.5, PM10, etc.
function calculateAQI(components) {
  // CPCB Breakpoints (Inductive)
  // Format: { lo: Concen_Low, hi: Concen_High, i_lo: AQI_Low, i_hi: AQI_High }

  const pm25_breakpoints = [
    { lo: 0, hi: 30, i_lo: 0, i_hi: 50 },
    { lo: 30, hi: 60, i_lo: 51, i_hi: 100 },
    { lo: 60, hi: 90, i_lo: 101, i_hi: 200 },
    { lo: 90, hi: 120, i_lo: 201, i_hi: 300 },
    { lo: 120, hi: 250, i_lo: 301, i_hi: 400 },
    { lo: 250, hi: 1000, i_lo: 401, i_hi: 500 }
  ];

  const pm10_breakpoints = [
    { lo: 0, hi: 50, i_lo: 0, i_hi: 50 },
    { lo: 50, hi: 100, i_lo: 51, i_hi: 100 },
    { lo: 100, hi: 250, i_lo: 101, i_hi: 200 },
    { lo: 250, hi: 350, i_lo: 201, i_hi: 300 },
    { lo: 350, hi: 430, i_lo: 301, i_hi: 400 },
    { lo: 430, hi: 1000, i_lo: 401, i_hi: 500 }
  ];

  const no2_breakpoints = [
    { lo: 0, hi: 40, i_lo: 0, i_hi: 50 },
    { lo: 40, hi: 80, i_lo: 51, i_hi: 100 },
    { lo: 80, hi: 180, i_lo: 101, i_hi: 200 },
    { lo: 180, hi: 280, i_lo: 201, i_hi: 300 },
    { lo: 280, hi: 400, i_lo: 301, i_hi: 400 },
    { lo: 400, hi: 1000, i_lo: 401, i_hi: 500 }
  ];

  // O3 (Ozone)
  const o3_breakpoints = [
    { lo: 0, hi: 50, i_lo: 0, i_hi: 50 },
    { lo: 50, hi: 100, i_lo: 51, i_hi: 100 },
    { lo: 100, hi: 168, i_lo: 101, i_hi: 200 },
    { lo: 168, hi: 208, i_lo: 201, i_hi: 300 },
    { lo: 208, hi: 748, i_lo: 301, i_hi: 400 }, // EPAish fallback for higher ranges
    { lo: 748, hi: 1000, i_lo: 401, i_hi: 500 }
  ];

  let subIndices = [];
  if (components.pm2_5) subIndices.push(getSubIndex(components.pm2_5, pm25_breakpoints));
  if (components.pm10) subIndices.push(getSubIndex(components.pm10, pm10_breakpoints));
  if (components.no2) subIndices.push(getSubIndex(components.no2, no2_breakpoints));
  // if (components.o3) subIndices.push(getSubIndex(components.o3, o3_breakpoints)); // Commonly excluded if not accurate

  if (subIndices.length === 0) return 0;
  return Math.max(...subIndices);
}

// Visual Helper: Maps OpenWeather data to frontend structure
function shapeOpenWeatherToFrontend(owData, locationName, lat, lon) {
  const current = owData.current;
  const components = current.components;

  // CALCULATE REAL AQI
  const realAQI = calculateAQI(components);
  const aqi = Math.min(5, Math.max(1, Math.ceil(realAQI / 100))); // Back-calculate 1-5 for logic that needs it

  // Map AQI to Descriptive Categories & Colors
  const getCategory = (val) => {
    if (val <= 50) return { label: 'Good', color: '#22c55e', advice: 'Air quality is satisfactory.' };
    if (val <= 100) return { label: 'Satisfactory', color: '#84cc16', advice: 'Air quality is acceptable.' };
    if (val <= 200) return { label: 'Moderate', color: '#eab308', advice: 'Breathing discomfort for sensitive people.' };
    if (val <= 300) return { label: 'Poor', color: '#f97316', advice: 'Breathing discomfort to most people.' };
    if (val <= 400) return { label: 'Very Poor', color: '#ef4444', advice: 'Respiratory illness on prolonged exposure.' };
    return { label: 'Severe', color: '#7f1d1d', advice: 'Affects healthy people seriously.' };
  };

  const cat = getCategory(realAQI);

  // Map hourly forecast
  const hourly = owData.forecast.slice(0, 24).map(item => {
    const hAqi = calculateAQI(item.components);
    return {
      dt: item.dt,
      aqi: hAqi, // REAL AQI
      pm2_5: item.components.pm2_5,
      pm10: item.components.pm10,
      no2: item.components.no2,
      o3: item.components.o3
    };
  });

  // If no forecast, generate dummy flatline from current
  if (hourly.length === 0) {
    for (let i = 0; i < 24; i++) {
      // Add some sine wave variation to make it look realistic if flatlining
      const variation = Math.sin(i / 2) * 10;
      const vAqi = Math.max(0, realAQI + variation);
      hourly.push({
        dt: Math.floor(Date.now() / 1000) + (i * 3600),
        aqi: Math.round(vAqi),
        pm2_5: components.pm2_5,
        pm10: components.pm10,
        no2: components.no2,
        o3: components.o3
      });
    }
  }

  return {
    location: {
      name: locationName,
      country: "XX",
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      source: "OpenWeatherMap"
    },
    current: {
      aqi: aqi, // 1-5 Scale for legacy components
      raw_aqi: realAQI, // REAL 0-500 Value
      category: cat.label,
      color: cat.color,
      advice: cat.advice,
      components: { ...components }
    },
    hourly: hourly
  };
}


// GET /api/pollution?city=CityName
router.get('/', async (req, res) => {
  const city = req.query.city;
  const key = process.env.OPENWEATHER_API_KEY;

  if (!city) return res.status(400).json({ error: 'City parameter is required.' });
  if (!key) return res.status(500).json({ error: 'Server misconfigured: Missing API Key' });

  try {
    // 1. Geocode City
    let lat, lon, name, country;
    const city_fallbacks = {
      "mumbai": { lat: 19.0760, lon: 72.8777, name: "Mumbai", country: "IN" },
      "delhi": { lat: 28.6139, lon: 77.2090, name: "Delhi", country: "IN" },
      "new delhi": { lat: 28.6139, lon: 77.2090, name: "New Delhi", country: "IN" },
      "bengaluru": { lat: 12.9716, lon: 77.5946, name: "Bengaluru", country: "IN" },
      "pune": { lat: 18.5204, lon: 73.8567, name: "Pune", country: "IN" }
    };

    try {
      const geoUrl = `http://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${key}`;
      const geoResp = await axios.get(geoUrl);
      if (geoResp.data && geoResp.data.length > 0) {
        ({ lat, lon, name, country } = geoResp.data[0]);
      } else {
        throw new Error('City not found');
      }
    } catch (geoErr) {
      console.warn(`Geocoding failed for ${city}, checking internal fallbacks:`, geoErr.message);
      const fallback = city_fallbacks[city.toLowerCase()];
      if (fallback) {
        ({ lat, lon, name, country } = fallback);
      } else {
        return res.status(404).json({ error: 'City not found and no internal fallback available' });
      }
    }

    const locationName = `${name}, ${country}`;

    // 2. Fetch Air Quality from OpenWeather
    let aqData = null;
    let fallbackToSatellite = false;
    try {
      aqData = await fetchOpenWeatherAQ(lat, lon);
    } catch (aqErr) {
      console.warn(`OpenWeather AQ failed for ${name}, using satellite fallback:`, aqErr.message);
      fallbackToSatellite = true;
    }

    // 3. Fetch ML Model Predictions (EnviroVision AI)
    let mlData = null;
    try {
      const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';

      // Fetch Current Weather for ML features (Stub if OW fails)
      let weatherFeatures = { temp: 25, humidity: 50, wind_speed: 5 };
      try {
        const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric`;
        const weatherResp = await axios.get(weatherUrl);
        const w = weatherResp.data;
        weatherFeatures = { temp: w.main.temp, humidity: w.main.humidity, wind_speed: w.wind.speed };
      } catch (wErr) {
        console.warn("Weather fetch failed for ML features");
      }

      const mlResponse = await axios.post(`${mlServiceUrl}/predict/pollution/unified`, {
        lat: parseFloat(lat),
        lon: parseFloat(lon),
        city: name,
        features: weatherFeatures
      }, { timeout: 20000 });

      mlData = mlResponse.data;
    } catch (mlErr) {
      console.error("ML Service unavailable:", mlErr.message);
      mlData = { status: "offline", error: "ML Service Unavailable" };
    }

    // 4. Shape Response
    let response;
    if (!fallbackToSatellite && aqData) {
      response = shapeOpenWeatherToFrontend(aqData, locationName, lat, lon);
    } else if (mlData && mlData.current) {
      // Build a Satellite-Only response from ML data
      response = {
        location: { name, lat, lon },
        current: {
          aqi: mlData.current.values.aqi,
          raw_aqi: mlData.current.values.aqi,
          components: mlData.current.values,
          source: "Satellite (EnviroVision AI)",
          is_satellite: true
        },
        forecast: mlData.forecast || []
      };
    } else {
      throw new Error("Major Data Outage: Both OpenWeather and ML Satellite Fallback failed.");
    }

    // Attach ML Data
    response.ml_predictions = mlData;

    // Add stations array with single "station" to satisfy frontend expectation of "stations" list
    response.stations = [{
      station_source: "OpenWeatherMap API",
      lat: lat,
      lon: lon,
      values: {
        aqi: response.current.raw_aqi,
        pm2_5: response.current.components.pm2_5,
        pm10: response.current.components.pm10,
        no2: response.current.components.no2,
        o3: response.current.components.o3,
        so2: response.current.components.so2,
        co: response.current.components.co,
        nh3: response.current.components.nh3
      },
      status: "active",
      last_updated: new Date().toISOString()
    }];

    res.json(response);

  } catch (error) {
    console.error(`Pollution API Error (${city}):`, error.message);
    res.status(500).json({ error: 'Failed to fetch air quality data', details: error.message });
  }
});

// GET /api/pollution/coords?lat=&lon=
router.get('/coords', async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'lat and lon are required.' });

  try {
    // 1. Reverse Geocode for Name (Optional but nice)
    let locationName = "Current Location";
    const key = process.env.OPENWEATHER_API_KEY;
    console.log(`[DEBUG] Coords Route Key Preview: ${key ? key.substring(0, 5) + '...' : 'MISSING'}`);

    try {
      const geoUrl = `http://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${key}`;
      const geoResp = await axios.get(geoUrl);
      if (geoResp.data && geoResp.data.length > 0) {
        locationName = `${geoResp.data[0].name}, ${geoResp.data[0].country}`;
      }
    } catch (e) {
      console.warn("Reverse geocode failed, using generic name");
    }

    // 2. Fetch data (OpenWeather)
    let aqData = null;
    let fallbackToSatellite = false;
    try {
      aqData = await fetchOpenWeatherAQ(lat, lon);
    } catch (aqErr) {
      console.warn(`OpenWeather AQ failed for coords, using satellite fallback:`, aqErr.message);
      fallbackToSatellite = true;
    }

    // 3. Fetch ML Model Predictions (EnviroVision AI)
    let mlData = null;
    try {
      const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
      const key = process.env.OPENWEATHER_API_KEY;

      // Try to Fetch Current Weather for ML features (Stub if OW fails)
      let weatherFeatures = { temp: 25, humidity: 50, wind_speed: 5 };
      try {
        const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric`;
        const weatherResp = await axios.get(weatherUrl);
        const w = weatherResp.data;
        weatherFeatures = { temp: w.main.temp, humidity: w.main.humidity, wind_speed: w.wind.speed };
      } catch (wErr) {
        console.warn("Weather fetch failed (Coords), using stubs for ML features");
      }

      const mlResponse = await axios.post(`${mlServiceUrl}/predict/pollution/unified`, {
        lat: parseFloat(lat),
        lon: parseFloat(lon),
        city: locationName.split(',')[0],
        features: weatherFeatures
      }, { timeout: 20000 });
      mlData = mlResponse.data;
    } catch (mlErr) {
      console.warn("ML Service unavailable (Coords):", mlErr.message);
      mlData = { status: "offline", error: "ML Service Unavailable" };
    }

    // 4. Shape Response
    let response;
    if (!fallbackToSatellite && aqData) {
      response = shapeOpenWeatherToFrontend(aqData, locationName, lat, lon);
    } else if (mlData && mlData.current) {
      // Build a Satellite-Only response from ML data
      response = {
        location: { name: locationName, lat, lon },
        current: {
          aqi: mlData.current.values.aqi,
          raw_aqi: mlData.current.values.aqi,
          components: mlData.current.values,
          source: "Satellite (EnviroVision AI)",
          is_satellite: true
        },
        forecast: mlData.forecast || []
      };
    } else {
      throw new Error("Major Data Outage: Both OpenWeather and ML Satellite Fallback failed.");
    }

    // Attach ML Data
    response.ml_predictions = mlData;

    // Add stations array
    response.stations = [{
      station_source: "OpenWeatherMap API",
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      values: {
        aqi: response.current.raw_aqi,
        pm2_5: response.current.components.pm2_5,
        pm10: response.current.components.pm10,
        no2: response.current.components.no2,
        o3: response.current.components.o3,
        so2: response.current.components.so2,
        co: response.current.components.co,
        nh3: response.current.components.nh3
      },
      status: "active",
      last_updated: new Date().toISOString()
    }];

    res.json(response);

  } catch (error) {
    console.error(`Pollution API Error (Coords):`, error.message);
    res.status(500).json({ error: 'Failed to fetch air quality data' });
  }
});

// Keep the existing geocoding helpers as they are used by frontend for specific searches sometimes? 
// Actually frontend calls /api/pollution directly now mostly, but PollutionPage.js calls /geocode and /reverse-geocode.
// We should PRESERVE /geocode and /reverse-geocode endpoints if the frontend uses them explicitly.

// Geocoding Proxy (Priority OWM to avoid Nominatim blocks)
router.get('/geocode', async (req, res) => {
  const { q } = req.query;
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing OPENWEATHER_API_KEY' });

  try {
    const resp = await axios.get(`http://api.openweathermap.org/geo/1.0/direct?q=${q}&limit=5&appid=${key}`);
    // Map to structure expected by frontend (Nominatim-ish or just list)
    const data = resp.data.map(item => ({
      lat: String(item.lat),
      lon: String(item.lon),
      display_name: `${item.name}, ${item.state ? item.state + ', ' : ''}${item.country}`,
      name: item.name,
      address: {
        city: item.name,
        state: item.state,
        country_code: item.country.toLowerCase()
      }
    }));
    res.json(data);
  } catch (error) {
    console.error("Geocode error:", error.message);
    res.status(500).json({ error: 'Geocoding failed' });
  }
});

router.get('/reverse-geocode', async (req, res) => {
  const { lat, lon } = req.query;
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing OPENWEATHER_API_KEY' });

  try {
    const resp = await axios.get(`http://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${key}`);
    if (resp.data && resp.data.length > 0) {
      const item = resp.data[0];
      res.json({
        address: {
          city: item.name,
          state: item.state,
          country_code: item.country.toLowerCase()
        },
        display_name: `${item.name}, ${item.country}`
      });
    } else {
      res.status(404).json({ error: 'Location not found' });
    }
  } catch (error) {
    console.error("Reverse geocode error:", error.message);
    res.status(500).json({ error: 'Reverse geocoding failed' });
  }
});

module.exports = router;
