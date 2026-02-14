import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, LocateFixed, Thermometer, Droplets, Wind as WindIcon, CloudFog, CloudRain, Snowflake, AlertTriangle, Globe, Layers } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle, CircleMarker, Tooltip, Pane, useMapEvent } from 'react-leaflet';
import axios from 'axios';
import { NotificationsContext } from '../context/NotificationsContext';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Ensure default Leaflet marker icons load correctly in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

const FlyToOnDemand = ({ target, onDone }) => {
  const map = useMap();
  React.useEffect(() => {
    if (!target || !map) return;
    const { lat, lon, zoom } = target;
    if (typeof lat === 'number' && typeof lon === 'number') {
      try { map.flyTo([lat, lon], zoom || 11, { duration: 0.8 }); } catch { }
      if (onDone) onDone();
    }
  }, [target, map, onDone]);
  return null;
};

const MapMoveFetcher = ({ onCenterChangeDebounced }) => {
  const map = useMap();
  const timerRef = React.useRef(null);
  useMapEvent('moveend', () => {
    if (!map) return;
    const center = map.getCenter();
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onCenterChangeDebounced({ lat: center.lat, lon: center.lng });
    }, 500);
  });
  return null;
};

const SectionTab = ({ active, label, icon: Icon, onClick, color }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${active ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white border-transparent shadow' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
    title={label}
  >
    {Icon && <Icon className={`w-4 h-4 ${active ? 'text-white' : color || 'text-gray-500'}`} />}
    <span className="font-semibold">{label}</span>
  </button>
);

function getTempColor(tempC) {
  if (tempC <= 0) return '#60a5fa';
  if (tempC <= 10) return '#38bdf8';
  if (tempC <= 20) return '#10b981';
  if (tempC <= 30) return '#f59e0b';
  return '#ef4444';
}

function getRainColor(mm) {
  if (mm <= 0.1) return '#cbd5e1';
  if (mm <= 1) return '#93c5fd';
  if (mm <= 5) return '#60a5fa';
  if (mm <= 15) return '#3b82f6';
  return '#1d4ed8';
}

function getSnowColor(mm) {
  if (mm <= 0.1) return '#e2e8f0';
  if (mm <= 1) return '#c7d2fe';
  if (mm <= 5) return '#a5b4fc';
  return '#818cf8';
}

function aqiRadius(aqi) {
  return 5000 + aqi * 2000; // meters
}

function toLocalHM(dtTxt) {
  try { return dtTxt.split(' ')[1].slice(0, 5); } catch { return ''; }
}

function buildRainInsights(forecast) {
  const next = (forecast || []).slice(0, 8);
  const entries = next.map(x => ({
    time: x.dt_txt,
    mm: (x.rain && (x.rain['3h'] || 0)) || 0,
    pop: x.pop || 0
  }));
  const likely = entries.filter(e => e.mm > 0.1 || e.pop >= 0.5);
  const peak = entries.reduce((a, b) => (b.mm > (a.mm || 0) ? b : a), {});
  return { entries, likely, peak };
}

function buildSnowInsights(forecast) {
  const next = (forecast || []).slice(0, 8);
  const entries = next.map(x => ({ time: x.dt_txt, mm: (x.snow && (x.snow['3h'] || 0)) || 0 }));
  const likely = entries.filter(e => e.mm > 0.1);
  const peak = entries.reduce((a, b) => (b.mm > (a.mm || 0) ? b : a), {});
  return { entries, likely, peak };
}

function buildTempInsights(forecast) {
  const next = (forecast || []).slice(0, 8);
  const temps = next.map(x => x.main?.temp).filter(v => typeof v === 'number');
  const min = temps.length ? Math.min(...temps) : 0;
  const max = temps.length ? Math.max(...temps) : 0;
  const hotHours = next.filter(x => (x.main?.temp || 0) >= 30).map(x => x.dt_txt);
  const coldHours = next.filter(x => (x.main?.temp || 0) <= 5).map(x => x.dt_txt);
  return { min, max, hotHours, coldHours, next };
}

function buildWindInsights(forecast) {
  const next = (forecast || []).slice(0, 8);
  const entries = next.map(x => ({ time: x.dt_txt, speed: x.wind?.speed || 0, deg: x.wind?.deg || 0 }));
  const peak = entries.reduce((a, b) => (b.speed > (a.speed || 0) ? b : a), {});
  return { entries, peak };
}

function aqiCategoryInfo(aqi) {
  const scale = {
    1: { label: 'Good', color: '#22c55e' },
    2: { label: 'Fair', color: '#84cc16' },
    3: { label: 'Moderate', color: '#eab308' },
    4: { label: 'Poor', color: '#f97316' },
    5: { label: 'Very Poor', color: '#ef4444' }
  };
  return scale[aqi] || scale[3];
}

function buildAirInsights(air) {
  const hours = (air?.hourly || []).slice(0, 8);
  const peak = hours.reduce((a, b) => (b.aqi > (a?.aqi || 0) ? b : a), null);
  return { hours, peak };
}

const MapsPage = () => {
  const [coords, setCoords] = React.useState({ lat: 20.5937, lon: 78.9629 }); // India center
  const [hasLocation, setHasLocation] = React.useState(false);
  const [error, setError] = React.useState('');
  const [query, setQuery] = React.useState('Delhi');
  const [units, setUnits] = React.useState('metric');
  const [loading, setLoading] = React.useState(false);
  const [weather, setWeather] = React.useState(null);
  const [air, setAir] = React.useState(null);
  const [activeLayer, setActiveLayer] = React.useState('temperature');
  const [mapType, setMapType] = React.useState('streets'); // 'streets' or 'satellite'
  const [hazards, setHazards] = React.useState([]);
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [flyTo, setFlyTo] = React.useState(null);
  const [suggestions, setSuggestions] = React.useState([]);
  const [suggestLoading, setSuggestLoading] = React.useState(false);
  const [showSuggest, setShowSuggest] = React.useState(false);
  const [displayName, setDisplayName] = React.useState('Selected Location');
  React.useContext(NotificationsContext); // consume to keep behavior; no pushAlert used
  const lastHazardsRef = React.useRef([]);
  const { t } = useTranslation();

  const unitTemp = units === 'metric' ? '°C' : '°F';
  const unitWind = units === 'metric' ? 'm/s' : 'mph';

  const fetchAllByCity = async (city) => {
    setLoading(true); setError('');
    try {
      // Resolve precise coordinates via geocoding first
      const geo = await axios.get('/api/geocode/suggest', { params: { query: city, limit: 1 } });
      const top = (geo.data?.suggestions || [])[0];
      if (top && typeof top.lat === 'number' && typeof top.lon === 'number') {
        const label = `${top.name}${top.state ? ', ' + top.state : ''}, ${top.country}`;
        setDisplayName(label);
        setCoords({ lat: top.lat, lon: top.lon });
        setHasLocation(true);
        setFlyTo({ lat: top.lat, lon: top.lon, zoom: 11 });
        const [wRes, aRes] = await Promise.all([
          axios.get('/api/weather/coords', { params: { lat: top.lat, lon: top.lon, units } }),
          axios.get('/api/pollution/coords', { params: { lat: top.lat, lon: top.lon } })
        ]);
        setWeather(wRes.data);
        setAir(aRes.data);
      } else {
        // Fallback to city endpoints if no geocode result
        const [wRes, aRes] = await Promise.all([
          axios.get('/api/weather', { params: { city, units } }),
          axios.get('/api/pollution', { params: { city } })
        ]);
        setWeather(wRes.data);
        setAir(aRes.data);
        const lat = wRes.data?.city?.coord?.lat;
        const lon = wRes.data?.city?.coord?.lon;
        if (typeof lat === 'number' && typeof lon === 'number') {
          setCoords({ lat, lon });
          setHasLocation(true);
          setFlyTo({ lat, lon, zoom: 11 });
        }
        setDisplayName(wRes.data?.city?.name ? `${wRes.data.city.name}, ${wRes.data.city.country}` : city);
      }
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to fetch map data');
      setWeather(null); setAir(null);
    }
    setLoading(false);
  };

  const fetchAllByCoords = async (lat, lon) => {
    setLoading(true); setError('');
    try {
      const [wRes, aRes] = await Promise.all([
        axios.get('/api/weather/coords', { params: { lat, lon, units } }),
        axios.get('/api/pollution/coords', { params: { lat, lon } })
      ]);
      setWeather(wRes.data);
      setAir(aRes.data);
      setHasLocation(true);
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to fetch map data');
      setWeather(null); setAir(null);
    }
    setLoading(false);
  };

  const handleGeolocate = () => {
    setError('');
    if (!navigator.geolocation) {
      setError(t('weather.geolocationNotSupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude; const lon = pos.coords.longitude;
        setCoords({ lat, lon });
        setHasLocation(true);
        setFlyTo({ lat, lon, zoom: 12 });
        setDisplayName('My Location');
        fetchAllByCoords(lat, lon);
      },
      () => setError(t('weather.permissionDenied'))
    );
  };

  React.useEffect(() => {
    fetchAllByCity(query);
    // eslint-disable-next-line
  }, [units]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setShowSuggest(false);
      fetchAllByCity(query.trim());
    }
  };

  // Autocomplete suggestions (debounced)
  React.useEffect(() => {
    const q = query.trim();
    if (!q || q.length < 2) { setSuggestions([]); return; }
    const t = setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const res = await axios.get('/api/geocode/suggest', { params: { query: q, limit: 6 } });
        setSuggestions(res.data?.suggestions || []);
      } catch {
        setSuggestions([]);
      }
      setSuggestLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  // Fetch real hazards/news for map
  React.useEffect(() => {
    async function loadHazards() {
      try {
        const [hazRes, climRes] = await Promise.all([
          axios.get('/api/news?category=hazards'),
          axios.get('/api/news?category=climate')
        ]);
        const all = [...hazRes.data, ...climRes.data];

        const mapped = all
          .filter(item => item.lat && item.lon) // Only items with coords
          .map(item => {
            let type = 'storm'; // default
            const t = item.title.toLowerCase();
            if (t.includes('flood')) type = 'flood';
            else if (t.includes('fire') || t.includes('heat')) type = 'fire';
            else if (t.includes('cyclone') || t.includes('hurricane') || t.includes('typhoon')) type = 'cyclone';
            else if (t.includes('earthquake') || t.includes('quake')) type = 'quake'; // New style needed

            return {
              type,
              label: item.eventType || (item.isUrgent ? 'Urgent Alert' : 'Global Update'),
              details: item.title,
              position: { lat: item.lat, lon: item.lon },
              isUrgent: item.isUrgent,
              link: item.link
            };
          });

        setHazards(mapped);
      } catch (e) {
        console.error("Failed to fetch map hazards", e);
      }
    }

    // Initial load
    loadHazards();

    // Poll every 5 mins
    const interval = setInterval(loadHazards, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-cyan-100 p-8">
      {/* Inline styles for hazard animations */}
      <style>{`
        .hazard-marker { position: relative; width: 40px; height: 40px; }
        .hazard-marker .pulse { position:absolute; inset:8px; border-radius:9999px; opacity:0.6; }
        .hazard-marker .symbol { position:absolute; left:50%; top:50%; width:12px; height:12px; transform:translate(-50%,-50%); border-radius:9999px; background:#111; }
        .hazard-marker .ring { position:absolute; left:50%; top:50%; width:34px; height:34px; transform:translate(-50%,-50%); border-radius:9999px; border:2px solid currentColor; opacity:0.6; }

        /* Cyclone: rotating ring */
        .hazard-marker.cyclone { color:#f43f5e; }
        .hazard-marker.cyclone .ring { animation: spin 2s linear infinite; }
        .hazard-marker.cyclone .pulse { background:#fecaca; animation: pulse 1.8s ease-in-out infinite; }

        /* Fire: pulsing glow */
        .hazard-marker.fire { color:#f97316; }
        .hazard-marker.fire .pulse { background:radial-gradient(circle, rgba(251,146,60,0.6) 0%, rgba(251,146,60,0.1) 70%); animation: glow 1.2s ease-in-out infinite; }
        .hazard-marker.fire .symbol { background:#fb923c; box-shadow:0 0 8px 2px rgba(251,146,60,0.7); }

        /* Flood: ripple */
        .hazard-marker.flood { color:#2563eb; }
        .hazard-marker.flood .ring { border-color:#3b82f6; animation: ripple 1.8s ease-out infinite; }
        .hazard-marker.flood .pulse { background:#bfdbfe; }

        /* Storm: flashing */
        .hazard-marker.storm { color:#4f46e5; }
        .hazard-marker.storm .symbol { background:#6366f1; }
        .hazard-marker.storm .pulse { background:#c7d2fe; animation: flash 1s steps(2,end) infinite; }

        /* Quake: shake */
        .hazard-marker.quake { color:#7f1d1d; }
        .hazard-marker.quake .symbol { background:#991b1b; }
        .hazard-marker.quake .ring { border-color:#991b1b; animation: ripple 0.8s ease-out infinite; }
        .hazard-marker.quake .pulse { background:#fecaca; animation: shake 0.5s ease-in-out infinite; }

        @keyframes spin { to { transform: translate(-50%,-50%) rotate(360deg); } }
        @keyframes pulse { 0%,100% { transform: scale(0.9); opacity:0.5; } 50% { transform: scale(1.05); opacity:0.8; } }
        @keyframes glow { 0%,100% { box-shadow: 0 0 6px 2px rgba(251,146,60,0.5); } 50% { box-shadow:0 0 14px 4px rgba(251,146,60,0.9); } }
        @keyframes ripple { 0% { transform:translate(-50%,-50%) scale(0.7); opacity:0.8; } 100% { transform:translate(-50%,-50%) scale(1.25); opacity:0.1; } }
        @keyframes flash { 0% { opacity:0.35; } 50% { opacity:1; } 100% { opacity:0.35; } }
        @keyframes shake { 0%, 100% { transform: translate(0,0); } 25% { transform: translate(-1px, 1px); } 75% { transform: translate(1px, -1px); } }
      `}</style>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-6xl mx-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-2xl flex items-center justify-center">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t('maps.title')}</h1>
              <p className="text-gray-600">{t('maps.subtitle')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-2 py-1 bg-white rounded-2xl border border-teal-200 shadow flex items-center">
              <button
                className={`px-3 py-1 rounded-xl font-semibold ${units === 'metric' ? 'bg-teal-600 text-white' : 'text-teal-700 hover:bg-teal-50'}`}
                onClick={() => setUnits('metric')}
                type="button"
              >°C</button>
              <button
                className={`px-3 py-1 rounded-xl font-semibold ${units === 'imperial' ? 'bg-teal-600 text-white' : 'text-teal-700 hover:bg-teal-50'}`}
                onClick={() => setUnits('imperial')}
                type="button"
              >°F</button>
            </div>
            <button
              onClick={handleGeolocate}
              className="px-4 py-2 bg-white rounded-xl border border-teal-200 shadow flex items-center gap-2 hover:bg-teal-50"
              title={t('common.useMyLocation')}
            >
              <LocateFixed className="w-5 h-5 text-teal-600" />
              {t('common.myLocation')}
            </button>
          </div>
        </div>

        <div className="relative mb-4">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <input
              type="text"
              className="w-full px-5 py-3 rounded-2xl border border-teal-200 focus:outline-none focus:ring-2 focus:ring-teal-400 bg-white text-lg shadow"
              placeholder={t('maps.searchPlaceholder')}
              value={query}
              onChange={e => { setQuery(e.target.value); setShowSuggest(true); }}
              onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
              required
            />
            <button
              type="submit"
              className="px-5 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-semibold rounded-2xl shadow hover:from-teal-600 hover:to-cyan-600 transition-all text-lg"
              disabled={loading}
            >{loading ? t('maps.searching') : t('weather.search')}</button>
          </form>
          {showSuggest && (suggestions.length > 0 || suggestLoading) && (
            <div className="absolute z-50 mt-2 w-full bg-white border border-teal-100 rounded-xl shadow-lg overflow-hidden">
              {suggestLoading && <div className="px-4 py-3 text-sm text-gray-500">Searching…</div>}
              {!suggestLoading && suggestions.map((s, i) => {
                const label = `${s.name}${s.state ? ', ' + s.state : ''}, ${s.country}`;
                return (
                  <button
                    key={`${s.lat}-${s.lon}-${i}`}
                    className="w-full text-left px-4 py-3 hover:bg-teal-50 flex items-center gap-2"
                    onClick={() => {
                      setQuery(label);
                      setCoords({ lat: s.lat, lon: s.lon });
                      setHasLocation(true);
                      setFlyTo({ lat: s.lat, lon: s.lon, zoom: 11 });
                      setShowSuggest(false);
                      setSuggestions([]);
                      setDisplayName(label);
                      fetchAllByCoords(s.lat, s.lon);
                    }}
                    type="button"
                  >
                    <MapPin className="w-4 h-4 text-teal-600" />
                    <span className="text-sm text-gray-700">{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 rounded-lg px-6 py-4 mb-4 shadow font-semibold">
            {error}
          </div>
        )}

        <div className="bg-white rounded-3xl shadow-xl p-4 border border-teal-100">
          <div className="flex flex-wrap gap-2 mb-4">
            <SectionTab active={activeLayer === 'temperature'} label="Temperature" icon={Thermometer} onClick={() => setActiveLayer('temperature')} color="text-rose-500" />
            <SectionTab active={activeLayer === 'rainfall'} label="Rainfall" icon={CloudRain} onClick={() => setActiveLayer('rainfall')} color="text-blue-600" />
            <SectionTab active={activeLayer === 'snowfall'} label="Snowfall" icon={Snowflake} onClick={() => setActiveLayer('snowfall')} color="text-indigo-600" />
            <SectionTab active={activeLayer === 'wind'} label="Wind" icon={WindIcon} onClick={() => setActiveLayer('wind')} color="text-emerald-600" />
            <SectionTab active={activeLayer === 'pollution'} label="Air Pollution" icon={Droplets} onClick={() => setActiveLayer('pollution')} color="text-orange-600" />
            <SectionTab active={activeLayer === 'smog'} label="Smog" icon={CloudFog} onClick={() => setActiveLayer('smog')} color="text-gray-600" />
            <SectionTab active={activeLayer === 'hazards'} label="Hazards" icon={AlertTriangle} onClick={() => setActiveLayer('hazards')} color="text-amber-600" />
          </div>

          <div className="rounded-2xl overflow-hidden">
            <div className="flex gap-4">
              <div className="flex-1 min-w-0">
                <MapContainer
                  center={[coords.lat, coords.lon]}
                  zoom={activeLayer === 'hazards' ? 3 : (hasLocation ? 11 : 5)}
                  scrollWheelZoom={true}
                  style={{ height: '70vh', width: '100%' }}
                >
                  {activeLayer !== 'hazards' && (
                    <FlyToOnDemand target={flyTo} onDone={() => setFlyTo(null)} />
                  )}
                  <MapMoveFetcher onCenterChangeDebounced={({ lat, lon }) => {
                    setCoords({ lat, lon });
                    if (activeLayer !== 'hazards') {
                      fetchAllByCoords(lat, lon);
                    }
                  }} />
                  <TileLayer
                    url={mapType === 'satellite'
                      ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                      : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    }
                    attribution={mapType === 'satellite'
                      ? '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
                      : '&copy; OpenStreetMap contributors'
                    }
                  />
                  {mapType === 'satellite' && (
                    <TileLayer
                      url="https://stamen-tiles-{s}.a.ssl.fastly.net/toner-labels/{z}/{x}/{y}{r}.png"
                      opacity={0.7}
                    />
                  )}

                  {/* Marker at center with popup summary */}
                  {activeLayer !== 'hazards' && (
                    <Marker position={[coords.lat, coords.lon]} eventHandlers={{ click: () => setPanelOpen(true) }}>
                      <Popup>
                        <div className="min-w-[200px]">
                          <div className="font-semibold">{displayName || (weather?.city?.name ? `${weather.city.name}, ${weather.city.country}` : 'Selected Location')}</div>
                          {weather && (
                            <div className="text-sm text-gray-600 mt-1">
                              Temp: <span className="font-semibold">{Math.round(weather.current.temp)}{unitTemp}</span>, Wind: <span className="font-semibold">{weather.current.wind_speed} {unitWind}</span>
                            </div>
                          )}
                          {air && (
                            <div className="text-sm text-gray-600">AQI: <span className="font-semibold" style={{ color: air.current.color }}>{air.current.aqi} • {air.current.category}</span></div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  )}

                  {/* Temperature Layer */}
                  {activeLayer === 'temperature' && weather && (
                    <>
                      <Pane name="temp" style={{ zIndex: 420 }}>
                        <Circle
                          center={[coords.lat, coords.lon]}
                          radius={8000}
                          pathOptions={{ color: getTempColor(weather.current.temp), fillColor: getTempColor(weather.current.temp), fillOpacity: 0.2 }}
                        />
                        <CircleMarker
                          center={[coords.lat, coords.lon]}
                          radius={16}
                          pathOptions={{ color: getTempColor(weather.current.temp), fillColor: getTempColor(weather.current.temp), fillOpacity: 0.9 }}
                        >
                          <Tooltip direction="top" permanent>
                            <div className="text-xs font-semibold">{Math.round(weather.current.temp)}{unitTemp}</div>
                          </Tooltip>
                        </CircleMarker>
                      </Pane>
                    </>
                  )}

                  {/* Rainfall Layer (uses forecast first item rain or pop) */}
                  {activeLayer === 'rainfall' && weather && (
                    <Pane name="rain" style={{ zIndex: 420 }}>
                      {(() => {
                        const f0 = weather.forecast?.[0];
                        const mm = (f0?.rain?.['3h'] || 0);
                        const intensity = mm || (f0?.pop ? f0.pop * 3 : 0);
                        const color = getRainColor(intensity);
                        return (
                          <>
                            <Circle center={[coords.lat, coords.lon]} radius={10000 + intensity * 2000} pathOptions={{ color, fillColor: color, fillOpacity: 0.25 }} />
                            <CircleMarker center={[coords.lat, coords.lon]} radius={14} pathOptions={{ color, fillColor: color, fillOpacity: 0.95 }}>
                              <Tooltip direction="top" permanent>
                                <div className="text-xs font-semibold">{mm ? `${mm.toFixed(1)} mm/3h` : `Chance ${(Math.round((f0?.pop || 0) * 100))}%`}</div>
                              </Tooltip>
                            </CircleMarker>
                          </>
                        );
                      })()}
                    </Pane>
                  )}

                  {/* Snowfall Layer */}
                  {activeLayer === 'snowfall' && weather && (
                    <Pane name="snow" style={{ zIndex: 420 }}>
                      {(() => {
                        const f0 = weather.forecast?.[0];
                        const mm = (f0?.snow?.['3h'] || 0);
                        const color = getSnowColor(mm);
                        return (
                          <>
                            <Circle center={[coords.lat, coords.lon]} radius={9000 + mm * 2500} pathOptions={{ color, fillColor: color, fillOpacity: 0.25 }} />
                            <CircleMarker center={[coords.lat, coords.lon]} radius={14} pathOptions={{ color, fillColor: color, fillOpacity: 0.95 }}>
                              <Tooltip direction="top" permanent>
                                <div className="text-xs font-semibold">{mm ? `${mm.toFixed(1)} mm/3h` : 'No snow expected'}</div>
                              </Tooltip>
                            </CircleMarker>
                          </>
                        );
                      })()}
                    </Pane>
                  )}

                  {/* Wind Layer: arrow icon rotated by dir, sized by speed */}
                  {activeLayer === 'wind' && weather && (
                    <Pane name="wind" style={{ zIndex: 430 }}>
                      {(() => {
                        const speed = weather.current.wind_speed;
                        const deg = (weather.current?.wind_deg || 0);
                        const size = 32 + speed * 2;
                        const arrowSvg = encodeURIComponent(`
<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 24 24' fill='none' stroke='%23059669' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>
  <g transform='rotate(${deg} 12 12)'>
    <path d='M12 19V5'/>
    <path d='M5 12l7-7 7 7'/>
  </g>
</svg>`);
                        const icon = L.icon({ iconUrl: `data:image/svg+xml,${arrowSvg}`, iconSize: [32 + speed * 2, 32 + speed * 2], iconAnchor: [(32 + speed * 2) / 2, (32 + speed * 2) / 2] });
                        const WindMarker = ({ position }) => (
                          <Marker position={position} icon={icon}>
                            <Tooltip direction="top" permanent>
                              <div className="text-xs font-semibold">{speed} {unitWind}</div>
                            </Tooltip>
                          </Marker>
                        );
                        return (
                          <>
                            <Circle center={[coords.lat, coords.lon]} radius={6000 + speed * 1500} pathOptions={{ color: '#059669', fillColor: '#10b981', fillOpacity: 0.15 }} />
                            <WindMarker position={[coords.lat, coords.lon]} />
                          </>
                        );
                      })()}
                    </Pane>
                  )}

                  {/* Air Pollution Layer */}
                  {activeLayer === 'pollution' && air && (
                    <Pane name="pollution" style={{ zIndex: 420 }}>
                      <Circle center={[coords.lat, coords.lon]} radius={aqiRadius(air.current.aqi)} pathOptions={{ color: air.current.color, fillColor: air.current.color, fillOpacity: 0.18 }} />
                      <CircleMarker center={[coords.lat, coords.lon]} radius={18} pathOptions={{ color: air.current.color, fillColor: air.current.color, fillOpacity: 0.95 }}>
                        <Tooltip direction="top" permanent>
                          <div className="text-xs font-semibold">AQI {air.current.aqi} • {air.current.category}</div>
                        </Tooltip>
                      </CircleMarker>
                    </Pane>
                  )}

                  {/* Smog Layer (visualize PM2.5 as haze via concentric circles) */}
                  {activeLayer === 'smog' && air && (
                    <Pane name="smog" style={{ zIndex: 415 }}>
                      {(() => {
                        const pm25 = air.current.components?.pm2_5 || 0;
                        const base = Math.min(15000, 5000 + pm25 * 300);
                        const c = '#6b7280';
                        return (
                          <>
                            <Circle center={[coords.lat, coords.lon]} radius={base} pathOptions={{ color: c, fillColor: c, fillOpacity: 0.15 }} />
                            <Circle center={[coords.lat, coords.lon]} radius={base * 0.66} pathOptions={{ color: c, fillColor: c, fillOpacity: 0.12 }} />
                            <Circle center={[coords.lat, coords.lon]} radius={base * 0.33} pathOptions={{ color: c, fillColor: c, fillOpacity: 0.1 }} />
                            <CircleMarker center={[coords.lat, coords.lon]} radius={16} pathOptions={{ color: c, fillColor: c, fillOpacity: 0.9 }}>
                              <Tooltip direction="top" permanent>
                                <div className="text-xs font-semibold">PM2.5 {Math.round(pm25)} μg/m³</div>
                              </Tooltip>
                            </CircleMarker>
                          </>
                        );
                      })()}
                    </Pane>
                  )}

                  {/* Hazards Layer with animated markers */}
                  {activeLayer === 'hazards' && hazards.length > 0 && (
                    <Pane name="hazards" style={{ zIndex: 500 }}>
                      {hazards.map((h, idx) => {
                        const html = `
<div class="hazard-marker ${h.type}">
  <div class="pulse"></div>
  <div class="symbol"></div>
  <div class="ring"></div>
</div>`;
                        const icon = L.divIcon({
                          className: 'hazard-icon',
                          html,
                          iconSize: [40, 40],
                          iconAnchor: [20, 20]
                        });
                        return (
                          <Marker key={idx} position={[h.position.lat, h.position.lon]} icon={icon} eventHandlers={{ click: () => setPanelOpen(true) }}>
                            <Tooltip direction="top" permanent>
                              <div className="text-xs font-semibold">{h.label}</div>
                              <div className="text-[10px] text-gray-600">{h.details}</div>
                            </Tooltip>
                          </Marker>
                        );
                      })}
                    </Pane>
                  )}
                </MapContainer>
              </div>

              {/* Insights Sidebar */}
              <div className={`${panelOpen ? 'w-[380px] opacity-100' : 'w-0 opacity-0'} transition-all duration-300 overflow-hidden bg-white border border-teal-100 rounded-2xl`} style={{ height: '70vh' }}>
                <div className="h-full flex flex-col">
                  <div className="flex items-center justify-between p-4 border-b">
                    <div>
                      <div className="text-sm text-gray-500">{t('maps.insights')}</div>
                      <div className="font-semibold text-gray-900">{displayName || (weather?.city?.name ? `${weather.city.name}, ${weather.city.country}` : 'Selected Location')}</div>
                    </div>
                    <button className="px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200" onClick={() => setPanelOpen(false)}>{t('maps.close')}</button>
                  </div>
                  <div className="p-4 space-y-4 overflow-y-auto">
                    {activeLayer === 'rainfall' && weather && (() => {
                      const { entries, likely, peak } = buildRainInsights(weather.forecast);
                      return (
                        <div className="rounded-xl border border-blue-100 p-4 bg-gradient-to-br from-white to-blue-50">
                          <div className="flex items-center gap-2 mb-2"><CloudRain className="w-4 h-4 text-blue-600" /><div className="font-semibold text-blue-700">{t('maps.rainfallOutlook')}</div></div>
                          {likely.length > 0 ? (
                            <div className="text-gray-700">Likely around: {likely.slice(0, 8).map(e => toLocalHM(e.time)).join(', ')}{likely.length > 8 ? '…' : ''}</div>
                          ) : (
                            <div className="text-gray-500">{t('maps.lowChanceRain')}</div>
                          )}
                          {peak && peak.mm > 0 && <div className="text-gray-700 mt-1">Peak ~ {peak.mm.toFixed(1)} mm at {toLocalHM(peak.time)}</div>}
                          <div className="mt-3 flex items-end gap-1">
                            {entries.map((e, i) => {
                              const val = e.mm || (e.pop * 2);
                              const h = Math.min(32, Math.max(6, Math.round(val * 8)));
                              return <div key={i} className="w-3 rounded-t bg-blue-500" style={{ height: `${h}px`, opacity: 0.8 }} title={`${toLocalHM(e.time)} • ${e.mm ? e.mm.toFixed(1) + ' mm' : 'POP ' + Math.round(e.pop * 100) + '%'}`}></div>;
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {activeLayer === 'snowfall' && weather && (() => {
                      const { entries, likely, peak } = buildSnowInsights(weather.forecast);
                      return (
                        <div className="rounded-xl border border-indigo-100 p-4 bg-gradient-to-br from-white to-indigo-50">
                          <div className="flex items-center gap-2 mb-2"><Snowflake className="w-4 h-4 text-indigo-600" /><div className="font-semibold text-indigo-700">{t('maps.snowfall')} (next 24h)</div></div>
                          {likely.length > 0 ? (
                            <div className="text-gray-700">Possible around: {likely.slice(0, 8).map(e => toLocalHM(e.time)).join(', ')}{likely.length > 8 ? '…' : ''}</div>
                          ) : (
                            <div className="text-gray-500">{t('maps.noSnowExpected')}</div>
                          )}
                          {peak && peak.mm > 0 && <div className="text-gray-700 mt-1">Peak ~ {peak.mm.toFixed(1)} mm at {toLocalHM(peak.time)}</div>}
                          <div className="mt-3 flex items-end gap-1">
                            {entries.map((e, i) => {
                              const h = Math.min(32, Math.max(6, Math.round(e.mm * 10)));
                              return <div key={i} className="w-3 rounded-t bg-indigo-500" style={{ height: `${h}px`, opacity: 0.8 }} title={`${toLocalHM(e.time)} • ${e.mm.toFixed(1)} mm`}></div>;
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {activeLayer === 'temperature' && weather && (() => {
                      const { min, max, hotHours, coldHours, next } = buildTempInsights(weather.forecast);
                      return (
                        <div className="rounded-xl border border-rose-100 p-4 bg-gradient-to-br from-white to-rose-50">
                          <div className="flex items-center gap-2 mb-2"><Thermometer className="w-4 h-4 text-rose-600" /><div className="font-semibold text-rose-700">{t('maps.tempNext24')}</div></div>
                          <div className="text-gray-700">Range: {Math.round(min)}{unitTemp} — {Math.round(max)}{unitTemp}</div>
                          {hotHours.length > 0 && <div className="text-gray-700">Hot around: {hotHours.slice(0, 8).map(toLocalHM).join(', ')}{hotHours.length > 8 ? '…' : ''}</div>}
                          {coldHours.length > 0 && <div className="text-gray-700">Cold around: {coldHours.slice(0, 8).map(toLocalHM).join(', ')}{coldHours.length > 8 ? '…' : ''}</div>}
                          <div className="mt-3 flex items-end gap-1">
                            {next.map((e, i) => {
                              const t = e.main?.temp || 0; const h = 8 + (t + 10) * 0.8; const c = getTempColor(t);
                              return <div key={i} className="w-3 rounded-t" style={{ height: `${h}px`, background: c, opacity: 0.9 }} title={`${toLocalHM(e.dt_txt)} • ${Math.round(t)}${unitTemp}`}></div>;
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {activeLayer === 'wind' && weather && (() => {
                      const { entries, peak } = buildWindInsights(weather.forecast);
                      return (
                        <div className="rounded-xl border border-emerald-100 p-4 bg-gradient-to-br from-white to-emerald-50">
                          <div className="flex items-center gap-2 mb-2"><WindIcon className="w-4 h-4 text-emerald-600" /><div className="font-semibold text-emerald-700">{t('maps.windNext24')}</div></div>
                          {peak && <div className="text-gray-700">Peak: {peak.speed} {unitWind} at {toLocalHM(peak.time)}</div>}
                          <div className="mt-3 flex items-end gap-1">
                            {entries.map((e, i) => {
                              const h = 8 + e.speed * 4;
                              return <div key={i} className="w-3 rounded-t bg-emerald-500" style={{ height: `${h}px`, opacity: 0.85 }} title={`${toLocalHM(e.time)} • ${e.speed} ${unitWind}`}></div>;
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {activeLayer === 'pollution' && air && (() => {
                      const { hours, peak } = buildAirInsights(air);
                      return (
                        <div className="rounded-xl border border-orange-100 p-4 bg-gradient-to-br from-white to-orange-50">
                          <div className="flex items-center gap-2 mb-2"><Droplets className="w-4 h-4 text-orange-600" /><div className="font-semibold text-orange-700">{t('maps.airQualityNext24')}</div></div>
                          {peak && <div className="text-gray-700">Worst: AQI {peak.aqi} ({aqiCategoryInfo(peak.aqi).label}) at {new Date(peak.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>}
                          <div className="mt-3 flex items-end gap-1">
                            {hours.map((h, i) => {
                              const info = aqiCategoryInfo(h.aqi);
                              const bar = 8 + h.aqi * 6;
                              return <div key={i} className="w-3 rounded-t" style={{ height: `${bar}px`, background: info.color, opacity: 0.9 }} title={`AQI ${h.aqi} • ${info.label}`}></div>;
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {activeLayer === 'smog' && air && (() => {
                      const hours = (air.hourly || []).slice(0, 8);
                      const peak = hours.reduce((a, b) => ((b.pm2_5 || 0) > ((a?.pm2_5) || 0) ? b : a), null);
                      return (
                        <div className="rounded-xl border border-gray-200 p-4 bg-gradient-to-br from-white to-gray-50">
                          <div className="flex items-center gap-2 mb-2"><CloudFog className="w-4 h-4 text-gray-600" /><div className="font-semibold text-gray-700">{t('maps.smogNext24')}</div></div>
                          {peak && <div className="text-gray-700">Peak PM2.5: {Math.round(peak.pm2_5 || 0)} μg/m³ at {new Date(peak.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>}
                          <div className="mt-3 flex items-end gap-1">
                            {hours.map((h, i) => {
                              const v = Math.min(60, Math.round((h.pm2_5 || 0) / 2));
                              return <div key={i} className="w-3 rounded-t bg-gray-500" style={{ height: `${8 + v}px`, opacity: 0.8 }} title={`PM2.5 ${Math.round(h.pm2_5 || 0)} μg/m³`}></div>;
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {activeLayer === 'hazards' && hazards && hazards.length > 0 && (
                      <div className="rounded-xl border border-amber-100 p-4 bg-gradient-to-br from-white to-amber-50">
                        <div className="flex items-center gap-2 mb-2"><AlertTriangle className="w-4 h-4 text-amber-600" /><div className="font-semibold text-amber-700">{t('maps.nearbyHazards')}</div></div>
                        <div className="space-y-2">
                          {hazards.slice(0, 10).map((h, i) => (
                            <div key={i} className="p-2 rounded-lg border flex items-start gap-2" style={{ borderColor: '#fde68a' }}>
                              <span className="mt-1 inline-block w-2 h-2 rounded-full" style={{ background: h.type === 'cyclone' ? '#f43f5e' : h.type === 'fire' ? '#f97316' : h.type === 'flood' ? '#2563eb' : '#4f46e5' }}></span>
                              <div>
                                <div className="font-semibold text-gray-900">{h.label}</div>
                                <div className="text-xs text-gray-600">{h.details}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-700">
            {activeLayer === 'temperature' && weather && (
              <div className="p-4 rounded-xl border border-teal-100 bg-gradient-to-r from-white to-teal-50">
                <div className="font-semibold mb-2">{t('maps.temperature')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getTempColor(-2) }}></span> {t('maps.legend.cold')} (&lt;=0{unitTemp})</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getTempColor(15) }}></span> {t('maps.legend.mild')} (~15{unitTemp})</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getTempColor(28) }}></span> {t('maps.legend.warm')} (~28{unitTemp})</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getTempColor(35) }}></span> {t('maps.legend.hot')} (&gt;30{unitTemp})</div>
              </div>
            )}
            {activeLayer === 'rainfall' && (
              <div className="p-4 rounded-xl border border-blue-100 bg-gradient-to-r from-white to-blue-50">
                <div className="font-semibold mb-2">{t('maps.legend.rainfall3h')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getRainColor(0.05) }}></span> {t('maps.legend.trace')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getRainColor(1) }}></span> {t('maps.legend.light')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getRainColor(5) }}></span> {t('maps.legend.moderate')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getRainColor(20) }}></span> {t('maps.legend.heavy')}</div>
              </div>
            )}
            {activeLayer === 'snowfall' && (
              <div className="p-4 rounded-xl border border-indigo-100 bg-gradient-to-r from-white to-indigo-50">
                <div className="font-semibold mb-2">{t('maps.snowfall')} (next 3h)</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getSnowColor(0.05) }}></span> {t('maps.legend.trace')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getSnowColor(1) }}></span> {t('maps.legend.light')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getSnowColor(5) }}></span> {t('maps.legend.moderate')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: getSnowColor(15) }}></span> {t('maps.legend.heavy')}</div>
              </div>
            )}
            {activeLayer === 'wind' && weather && (
              <div className="p-4 rounded-xl border border-emerald-100 bg-gradient-to-r from-white to-emerald-50">
                <div className="font-semibold mb-2">{t('maps.wind')}</div>
                <div>Speed: {weather.current.wind_speed} {unitWind}</div>
                <div>Direction: {weather.current?.wind_deg || 0}°</div>
              </div>
            )}
            {activeLayer === 'pollution' && air && (
              <div className="p-4 rounded-xl border border-orange-100 bg-gradient-to-r from-white to-orange-50">
                <div className="font-semibold mb-2">{t('maps.airPollution')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: '#22c55e' }}></span> {t('maps.legend.good')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: '#eab308' }}></span> {t('maps.legend.moderate')}</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: '#ef4444' }}></span> {t('maps.legend.veryPoor')}</div>
                <div className="text-sm text-gray-600 mt-2">{t('maps.advice')}: {air.current.advice}</div>
              </div>
            )}
            {activeLayer === 'smog' && air && (
              <div className="p-4 rounded-xl border border-gray-200 bg-gradient-to-r from-white to-gray-50">
                <div className="font-semibold mb-2">{t('maps.smog')} (PM2.5)</div>
                <div>PM2.5: {Math.round(air.current.components?.pm2_5 || 0)} μg/m³</div>
                <div className="text-sm text-gray-600 mt-1">Higher values indicate dense smog and reduced visibility.</div>
              </div>
            )}
            {activeLayer === 'hazards' && (
              <div className="p-4 rounded-xl border border-amber-100 bg-gradient-to-r from-white to-amber-50">
                <div className="font-semibold mb-2">{t('maps.hazards')}</div>
                <div className="flex items-center gap-2 mb-1"><span className="inline-block w-3 h-3 rounded-full bg-rose-500"></span> Cyclone: rotating ring marker</div>
                <div className="flex items-center gap-2 mb-1"><span className="inline-block w-3 h-3 rounded-full bg-orange-500"></span> Forest Fire: pulsing flame marker</div>
                <div className="flex items-center gap-2 mb-1"><span className="inline-block w-3 h-3 rounded-full bg-blue-600"></span> Flood: expanding ripple marker</div>
                <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded-full bg-indigo-600"></span> Storm: flashing marker</div>
                <div className="text-xs text-gray-600 mt-2">Derived from local conditions to highlight potential risk areas.</div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MapsPage;


