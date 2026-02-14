const express = require('express');
const router = express.Router();
const axios = require('axios');
const { analyzeWeatherForecast } = require('../utils/weatherAlertAnalyzer');

// helper to build response shape
async function buildWeatherResponse(params) {
  const weatherKey = process.env.OPENWEATHER_API_KEY;
  if (!weatherKey) {
    const err = new Error('Missing OPENWEATHER_API_KEY. Set it in server/.env');
    err.status = 500;
    throw err;
  }
  const units = params.units || 'metric';

  try {
    // current weather
    const currentResp = await axios.get(`https://api.openweathermap.org/data/2.5/weather`, {
      params: { ...params, units, appid: weatherKey }
    });

    // forecast (3-hour steps)
    const forecastResp = await axios.get(`https://api.openweathermap.org/data/2.5/forecast`, {
      params: { ...params, units, appid: weatherKey }
    });

    const current = currentResp.data;
    const forecast = forecastResp.data;

    // derive hourly simplified list (limit ~24h)
    const hourly = forecast.list.slice(0, 8).map(item => ({
      dt: item.dt,
      dt_txt: item.dt_txt,
      temp: item.main.temp,
      feels_like: item.main.feels_like,
      icon: item.weather[0].icon,
      pop: item.pop || 0
    }));

    // daily rollup: take every ~8 entries (~24h) first entry for simple summary
    const daily = [];
    for (let i = 0; i < forecast.list.length; i += 8) {
      const item = forecast.list[i];
      daily.push({
        dt: item.dt,
        dt_txt: item.dt_txt,
        temp_min: item.main.temp_min,
        temp_max: item.main.temp_max,
        icon: item.weather[0].icon
      });
    }

    // Generate weather alerts from forecast
    const alerts = analyzeWeatherForecast(forecastResp.data.list || []);

    return {
      current: {
        city: current.name,
        country: current.sys.country,
        lat: current.coord.lat,
        lon: current.coord.lon,
        temp: current.main.temp,
        feels_like: current.main.feels_like,
        temp_min: current.main.temp_min,
        temp_max: current.main.temp_max,
        pressure: current.main.pressure,
        humidity: current.main.humidity,
        weather: current.weather[0].main,
        description: current.weather[0].description,
        icon: current.weather[0].icon,
        wind_speed: current.wind.speed,
        wind_deg: current.wind.deg,
        clouds: current.clouds.all,
        visibility: current.visibility,
        sunrise: current.sys.sunrise,
        sunset: current.sys.sunset,
        timezone: current.timezone,
        dt: current.dt
      },
      forecast: daily,
      hourly: hourly,
      alerts: alerts // Add weather alerts
    };
  } catch (error) {
    // Map OpenWeather errors to clearer responses
    if (error.response) {
      const status = error.response.status;
      if (status === 404) {
        const err = new Error('City not found. Try another city or check spelling.');
        err.status = 404;
        throw err;
      }
      if (status === 401) {
        const err = new Error('Invalid OpenWeather API key. Check OPENWEATHER_API_KEY.');
        err.status = 401;
        throw err;
      }
    }
    throw error;
  }
}

// GET /api/weather?city=CityName&units=metric|imperial
router.get('/', async (req, res) => {
  const city = req.query.city;
  const units = req.query.units;
  if (!city) return res.status(400).json({ error: 'City parameter is required.' });
  try {
    const data = await buildWeatherResponse({ q: city, units });
    res.json(data);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || 'Failed to fetch weather data'
    });
  }
});

// GET /api/weather/coords?lat=..&lon=..&units=
router.get('/coords', async (req, res) => {
  const { lat, lon, units } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'lat and lon are required.' });
  try {
    const data = await buildWeatherResponse({ lat, lon, units });
    res.json(data);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || 'Failed to fetch weather data'
    });
  }
});

module.exports = router;
