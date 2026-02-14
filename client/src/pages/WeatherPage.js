import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Cloud, Thermometer, Droplets, Wind, Sun, MapPin, LocateFixed, Newspaper } from 'lucide-react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTranslation } from 'react-i18next';
import i18n from 'i18next';
import { translateBatch } from '../utils/translator';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import WeatherAlertsSection from '../components/WeatherAlertsSection';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix Leaflet marker icons in bundlers (CRA/Vite)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

const MapAutoFocus = ({ lat, lon, zoom = 10 }) => {
  const map = useMap();
  React.useEffect(() => {
    if (map && typeof lat === 'number' && typeof lon === 'number') {
      map.flyTo([lat, lon], zoom, { duration: 1.2 });
    }
  }, [lat, lon, zoom, map]);
  return null;
};



const WeatherPage = () => {
  const [query, setQuery] = useState('');
  const [units, setUnits] = useState('metric'); // metric or imperial
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [weather, setWeather] = useState(null);
  const [news, setNews] = useState({ loading: false, error: '', articles: [] });
  const newsReqIdRef = useRef(0);

  const unitLabel = units === 'metric' ? '°C' : '°F';
  const speedLabel = units === 'metric' ? 'm/s' : 'mph';
  const { t } = useTranslation();

  const fetchNews = async (city, country) => {
    const reqId = ++newsReqIdRef.current;
    setNews({ loading: true, error: '', articles: [] });
    try {
      const locationString = country ? `${city}, ${country}` : city;
      const res = await axios.get('/api/news', { params: { query: city, location: locationString, limit: 6, topic: 'weather', keywords: 'rain,rainfall,storm,thunderstorm,monsoon,flood' } });
      if (reqId === newsReqIdRef.current) {
        setNews({ loading: false, error: '', articles: res.data.articles || [] });
      }
    } catch (e) {
      if (reqId === newsReqIdRef.current) {
        setNews({ loading: false, error: (e?.response?.data?.error || 'Failed to fetch news'), articles: [] });
      }
    }
  };

  const fetchWeather = async (city) => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/weather`, { params: { city, units } });
      setWeather(res.data);
      fetchNews(city, res.data.current?.country);
    } catch (err) {
      setError(err?.response?.data?.error || t('common.loading'));
      setWeather(null);
      setNews(n => ({ ...n, articles: [] }));
    }
    setLoading(false);
  };

  const fetchByCoords = async (lat, lon) => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`/api/weather/coords`, { params: { lat, lon, units } });
      setWeather(res.data);
      const name = res.data.current?.city || '';
      fetchNews(name, res.data.current?.country);
      if (name) setQuery(name);
    } catch (err) {
      setError(err?.response?.data?.error || t('common.loading'));
      setWeather(null);
      setNews(n => ({ ...n, articles: [] }));
    }
    setLoading(false);
  };

  React.useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          fetchByCoords(pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.error("Geolocation denied or error:", err);
          setQuery('Delhi');
          fetchWeather('Delhi');
        }
      );
    } else {
      setQuery('Delhi');
      fetchWeather('Delhi');
    }
    // eslint-disable-next-line
  }, []);

  React.useEffect(() => {
    if (query) fetchWeather(query);
    // eslint-disable-next-line
  }, [units]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) fetchWeather(query);
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setError(t('weather.geolocationNotSupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        fetchByCoords(latitude, longitude);
      },
      () => setError(t('weather.permissionDenied'))
    );
  };

  // Prepare forecast data for chart
  const chartData = weather?.hourly
    ? weather.hourly.map((f) => ({
      time: new Date(f.dt * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      temp: f.temp
    }))
    : [];

  const formatTime = (unix, tzOffset) => {
    try {
      const date = new Date((unix + (tzOffset || 0)) * 1000);
      return date.toUTCString().split(' ')[4];
    } catch { return ''; }
  };

  const localTime = weather ? new Date(((weather.current?.dt || 0) + (weather.current?.timezone || 0)) * 1000).toUTCString() : '';
  const [translatedDesc, setTranslatedDesc] = React.useState('');

  React.useEffect(() => {
    (async () => {
      const d = weather?.current?.description || '';
      if (!d) { setTranslatedDesc(''); return; }
      const [tr] = await translateBatch([d], null);
      setTranslatedDesc(tr);
    })();
  }, [weather?.current?.description, i18n?.language]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-100 p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-6xl mx-auto"
      >
        {/* Search + Controls */}
        <div className="flex flex-col md:flex-row gap-3 mb-8">
          <form onSubmit={handleSearch} className="flex flex-1 items-center gap-0">
            <input
              type="text"
              className="w-full px-6 py-4 rounded-l-2xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white text-lg shadow"
              placeholder={t('weather.placeholderSearch')}
              value={query}
              onChange={e => setQuery(e.target.value)}
              required
            />
            <button
              type="submit"
              className="px-6 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold rounded-r-2xl shadow hover:from-blue-600 hover:to-cyan-600 transition-all text-lg"
              disabled={loading}
            >
              {loading ? t('weather.searching') : t('weather.search')}
            </button>
          </form>
          <button
            onClick={handleGeolocate}
            className="px-4 py-4 bg-white rounded-2xl border border-blue-200 shadow flex items-center gap-2 hover:bg-blue-50"
            title={t('common.useMyLocation')}
          >
            <LocateFixed className="w-5 h-5 text-blue-600" />
            {t('common.useMyLocation')}
          </button>
          <div className="px-2 py-1 bg-white rounded-2xl border border-blue-200 shadow flex items-center">
            <button
              className={`px-4 py-2 rounded-xl font-semibold ${units === 'metric' ? 'bg-blue-600 text-white' : 'text-blue-700 hover:bg-blue-50'}`}
              onClick={() => setUnits('metric')}
              type="button"
            >°C</button>
            <button
              className={`px-4 py-2 rounded-xl font-semibold ${units === 'imperial' ? 'bg-blue-600 text-white' : 'text-blue-700 hover:bg-blue-50'}`}
              onClick={() => setUnits('imperial')}
              type="button"
            >°F</button>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 rounded-lg px-6 py-4 mb-6 shadow font-semibold">
            {error}
          </div>
        )}

        {weather && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left: Current Weather */}
            <div className="lg:col-span-2 bg-white rounded-3xl shadow-xl p-8 flex flex-col gap-8 animate-fade-in">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-2xl flex items-center justify-center">
                  <Cloud className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    {weather.current.city}, {weather.current.country}
                    <MapPin className="inline w-6 h-6 text-cyan-400 ml-2" />
                  </h1>
                  <p className="text-gray-500">{translatedDesc || (weather.current.description.charAt(0).toUpperCase() + weather.current.description.slice(1))}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <img
                      src={`https://openweathermap.org/img/wn/${weather.current.icon}@2x.png`}
                      alt="icon"
                      className="w-12 h-12 animate-float"
                    />
                    <span className="text-5xl font-bold text-blue-600">
                      {Math.round(weather.current.temp)}{unitLabel}
                    </span>
                    <span className="text-gray-400 ml-2">{t('weather.feels')} {Math.round(weather.current.feels_like)}{unitLabel}</span>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">{t('weather.localTime')}: {localTime}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-2">
                <div className="flex items-center gap-3">
                  <Thermometer className="w-6 h-6 text-cyan-800" />
                  <span className="font-medium text-gray-600">{t('weather.pressure')}</span>
                  <span className="ml-auto font-bold text-gray-900">{weather.current.pressure} hPa</span>
                </div>
                <div className="flex items-center gap-3">
                  <Droplets className="w-6 h-6 text-blue-800" />
                  <span className="font-medium text-gray-600">{t('weather.humidity')}</span>
                  <span className="ml-auto font-bold text-gray-900">{weather.current.humidity}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <Wind className="w-6 h-6 text-indigo-800" />
                  <span className="font-medium text-gray-600">{t('weather.wind')}</span>
                  <span className="ml-auto font-bold text-gray-900">{weather.current.wind_speed} {speedLabel}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-cyan-100 text-cyan-700 px-2 py-1 text-xs font-semibold mr-2">{t('weather.clouds')}</span>
                  <span>{weather.current.clouds}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-blue-100 text-blue-700 px-2 py-1 text-xs font-semibold mr-2">{t('weather.visibility')}</span>
                  <span>{(weather.current.visibility / 1000).toFixed(1)} km</span>
                </div>
                <div className="flex items-center gap-3">
                  <Sun className="w-6 h-6 text-yellow-500" />
                  <span className="font-medium text-gray-600">{t('weather.sunrise')}</span>
                  <span className="ml-auto font-bold text-gray-900">{formatTime(weather.current.sunrise, weather.current.timezone)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Sun className="w-6 h-6 text-orange-500" />
                  <span className="font-medium text-gray-600">{t('weather.sunset')}</span>
                  <span className="ml-auto font-bold text-gray-900">{formatTime(weather.current.sunset, weather.current.timezone)}</span>
                </div>
              </div>


              <WeatherAlertsSection alerts={weather?.alerts || []} />

              {/* Forecast chart */}
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-3">5-Day Temperature Forecast</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="temp" stroke="#06b6d4" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Weather News Section */}
              <div className="bg-white rounded-2xl p-6 border border-blue-100">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                    <Newspaper className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">Latest Weather News (Rain & Storms)</h3>
                </div>
                {news.loading && <div className="text-gray-500">Loading news…</div>}
                {news.error && !news.loading && (
                  <div className="text-red-600">{news.error}</div>
                )}
                {!news.loading && !news.error && news.articles.length === 0 && (
                  <div className="text-gray-500">No recent items found.</div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {news.articles.map((a, idx) => (
                    <a
                      key={idx}
                      href={a.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group rounded-xl border border-blue-100 overflow-hidden bg-gradient-to-br from-white to-blue-50 hover:shadow-md transition"
                    >
                      {a.image && (
                        <div className="h-36 w-full overflow-hidden">
                          <img src={a.image} alt={a.title} className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform" />
                        </div>
                      )}
                      <div className="p-4">
                        <div className="text-xs text-gray-500 mb-1">{a.source} • {new Date(a.publishedAt).toLocaleString()}</div>
                        <div className="font-semibold text-gray-900 mb-1 line-clamp-2">{a.title}</div>
                        {a.description && <div className="text-sm text-gray-600 line-clamp-3">{a.description}</div>}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Map */}
            <div className="bg-white rounded-3xl shadow-xl p-6 animate-fade-in">
              <h2 className="text-lg font-bold text-gray-800 mb-3">{t('pollution.mapTitle')} {weather.current.city}, {weather.current.country}</h2>
              <div className="overflow-hidden rounded-2xl border border-cyan-100">
                <MapContainer
                  center={[weather.current.lat, weather.current.lon]}
                  zoom={10}
                  scrollWheelZoom={false}
                  style={{ height: '520px', width: '100%' }}
                >
                  <MapAutoFocus lat={weather.current.lat} lon={weather.current.lon} zoom={10} />
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[weather.current.lat, weather.current.lon]}>
                    <Popup>
                      {weather.current.city}, {weather.current.country}
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>
          </div>
        )}

        {!loading && !weather && !error && (
          <div className="text-center py-24">
            <Sun className="w-24 h-24 text-yellow-400 mx-auto mb-6 animate-float" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Start by searching for a city or use your location!</h2>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default WeatherPage;
