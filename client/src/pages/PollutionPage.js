import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Wind, AlertTriangle, CheckCircle, Activity, Stethoscope, Heart, Landmark, LocateFixed, Eye, Brain, Satellite } from 'lucide-react';
import axios from 'axios';
import { translateBatch } from '../utils/translator';
import { NotificationsContext } from '../context/NotificationsContext';
import i18n from 'i18next';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import AccuracyComparisonTable from '../components/AccuracyComparisonTable';
import LiveTraceViewer from '../components/LiveTraceViewer';

// Fix default Leaflet marker assets for bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

const MapAutoFocus = ({ lat, lon, zoom = 12 }) => {
  const map = useMap();
  const prevCoords = React.useRef({ lat: 0, lon: 0 });

  React.useEffect(() => {
    if (map && typeof lat === 'number' && typeof lon === 'number') {
      // Only fly if coordinates moved significantly (> ~10 meters)
      const dist = Math.abs(prevCoords.current.lat - lat) + Math.abs(prevCoords.current.lon - lon);
      if (dist > 0.0001) {
        map.flyTo([lat, lon], zoom, { duration: 1.5, easeLinearity: 0.25 });
        prevCoords.current = { lat, lon };
      }
    }
  }, [lat, lon, zoom, map]);
  return null;
};

const SourceBadge = ({ source }) => {
  const isSatellite = source?.toLowerCase().includes('satellite');
  const isGov = source?.toLowerCase().includes('cpcb');

  if (isSatellite) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg">
        <Satellite size={14} className="text-indigo-600" />
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider leading-none">Tier 2 Source</span>
          <span className="text-xs font-bold text-indigo-700 leading-none">NASA Satellite + ML</span>
        </div>
      </div>
    );
  }

  if (isGov) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-100 rounded-lg">
        <Landmark size={14} className="text-emerald-600" />
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider leading-none">Tier 1 Source</span>
          <span className="text-xs font-bold text-emerald-700 leading-none">Govt. Station (CPCB)</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg">
      <Activity size={14} className="text-slate-500" />
      <span className="text-xs font-bold text-slate-600">Aggregated Feed</span>
    </div>
  );
};

const RiskBadge = ({ label, color }) => (
  <span className="inline-flex items-center px-3 py-1 rounded-full text-white font-semibold" style={{ backgroundColor: color }}>
    {label}
  </span>
);

const HealthVisualizer = ({ components, aqi }) => {
  const [selectedOrgan, setSelectedOrgan] = useState(null);

  const getHealthRisks = () => {
    const risks = [];
    const pm25 = components?.pm2_5 || 0;
    const no2 = components?.no2 || 0;
    const o3 = components?.o3 || 0;

    if (pm25 > 10) risks.push({ id: 'lungs', organ: 'Respiratory System', icon: Wind, severity: pm25 > 50 ? 'High' : 'Moderate', text: 'PM2.5 particles penetrate deep into the lungs, causing long-term inflammation.', pollutant: 'PM2.5' });
    if (pm25 > 35) risks.push({ id: 'heart', organ: 'Cardiovascular', icon: Heart, severity: 'High', text: 'Fine particulates enter the bloodstream, increasing the risk of cardiac events.', pollutant: 'PM2.5' });
    if (no2 > 40) risks.push({ id: 'throat', organ: 'Airways', icon: Stethoscope, severity: 'Moderate', text: 'Nitrogen dioxide irritates respiratory linings and affects breathing.', pollutant: 'NO2' });
    if (o3 > 100) risks.push({ id: 'eyes', organ: 'Ocular Health', icon: Eye, severity: 'High', text: 'Ozone exposure causes severe oxidative stress to the eye surface.', pollutant: 'O3' });
    if (aqi > 150) risks.push({ id: 'brain', organ: 'Neurological', icon: Brain, severity: 'Moderate', text: 'Research links chronic air pollution to neuro-inflammation and cognitive decline.', pollutant: 'Systemic' });

    return risks;
  };

  const risks = getHealthRisks();

  const getSeverityColor = (severity) => {
    if (severity === 'High') return '#ef4444';
    if (severity === 'Moderate') return '#f59e0b';
    return '#22c55e';
  };

  return (
    <div className="bg-slate-50/50 rounded-2xl overflow-hidden border border-slate-100 h-full flex flex-col">
      <div className="p-6 pb-2">
        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
          <div className="p-1.5 bg-orange-500 rounded-lg text-white">
            <Activity size={12} />
          </div>
          System Status
        </h3>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 p-6 gap-8">
        {/* Anatomy Explorer */}
        <div className="relative flex items-center justify-center bg-white rounded-3xl border border-slate-100 shadow-inner p-4 min-h-[350px]">
          {/* Medical SVG Silhouette */}
          <svg viewBox="0 0 200 400" className="h-full w-auto drop-shadow-2xl">
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            {/* Minimalist Body Path */}
            <path
              d="M100 30c-15 0-25 10-25 25s10 25 25 25 25-10 25-25-10-25-25-25zm0 60c-25 0-40 20-40 45 0 20 5 80 5 100 0 10 5 15 15 15h40c10 0 15-5 15-15 0-20 5-80 5-100 0-25-15-45-40-45z"
              fill="#f1f5f9"
              stroke="#e2e8f0"
              strokeWidth="2"
            />
            {/* Hotspots with Glow Effects */}
            {risks.map((risk) => {
              let pos = { x: 100, y: 55 }; // Default Brain
              if (risk.id === 'eyes') pos = { x: 100, y: 65 };
              if (risk.id === 'lungs') pos = { x: 100, y: 120 };
              if (risk.id === 'heart') pos = { x: 110, y: 135 };
              if (risk.id === 'throat') pos = { x: 100, y: 90 };

              const color = getSeverityColor(risk.severity);

              return (
                <g key={risk.id} className="cursor-pointer group" onClick={() => setSelectedOrgan(risk)}>
                  {/* Outer Pulse/Glow */}
                  <motion.circle
                    cx={pos.x} cy={pos.y} r="15"
                    fill={color}
                    fillOpacity="0.1"
                    animate={{ r: [12, 18, 12], opacity: [0.1, 0.3, 0.1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    filter="url(#glow)"
                  />
                  {/* Inner Indicator */}
                  <circle
                    cx={pos.x} cy={pos.y} r="6"
                    fill={color}
                    className="group-hover:r-8 transition-all duration-300 shadow-lg"
                  />
                </g>
              );
            })}
          </svg>

          {/* Interactive Tooltop Component */}
          <AnimatePresence>
            {selectedOrgan && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="absolute inset-x-4 bottom-4 bg-slate-900/95 backdrop-blur-xl p-6 rounded-[2rem] text-white shadow-2xl border border-white/10 z-20"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/10 rounded-xl">
                      <selectedOrgan.icon size={20} className="text-orange-500" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm uppercase tracking-tighter">{selectedOrgan.organ}</h4>
                      <p className="text-[10px] font-bold text-slate-400">Trigger: {selectedOrgan.pollutant}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedOrgan(null)} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                    <CheckCircle size={16} />
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  {selectedOrgan.text}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* System Summary */}
        <div className="space-y-4 overflow-y-auto custom-scrollbar pr-2">
          {!selectedOrgan && (
            <div className="mb-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-loose">Diagnostic Scan Results</p>
            </div>
          )}

          {risks.length > 0 ? (
            risks.map((risk, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                onClick={() => setSelectedOrgan(risk)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer group hover:shadow-lg ${selectedOrgan?.id === risk.id
                  ? 'bg-slate-900 border-slate-900 text-white shadow-xl'
                  : 'bg-white border-slate-100 hover:border-slate-300'
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${selectedOrgan?.id === risk.id ? 'bg-white/10' : 'bg-slate-50'
                      }`}>
                      <risk.icon size={16} className={selectedOrgan?.id === risk.id ? 'text-orange-500' : 'text-slate-600'} />
                    </div>
                    <span className="text-xs font-black uppercase tracking-tight">{risk.organ}</span>
                  </div>
                  <span className={`text-[8px] px-2 py-0.5 rounded-full font-black ${risk.severity === 'High' ? 'bg-red-500 text-white' : 'bg-orange-400 text-white'
                    }`}>
                    {risk.severity}
                  </span>
                </div>
                <p className={`text-[10px] leading-relaxed line-clamp-2 ${selectedOrgan?.id === risk.id ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                  {risk.pollutant} specific impact detected.
                </p>
              </motion.div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-green-50 rounded-[2rem] border border-green-100">
              <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="text-green-500" size={32} />
              </div>
              <h4 className="font-black text-lg text-green-900">Optimal State</h4>
              <p className="text-xs text-green-700 font-medium">Internal systems running clear with no immediate environmental risks identified.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


const PollutionPage = () => {
  const [query, setQuery] = useState('Delhi');
  // const { t } = useTranslation(); // Unused
  const [error, setError] = useState('');

  const [stations, setStations] = useState([]);
  const [selectedStationIdx, setSelectedStationIdx] = useState(0);

  const [aq, setAq] = useState(null);

  // Cleaned up unused state: news, weatherAlerts, etc.

  const [translatedAdvice, setTranslatedAdvice] = React.useState('');
  // const [translatedCategory, setTranslatedCategory] = React.useState(''); // Unused

  // ML Comparison State REMOVED

  // Fetch from Server (OpenWeatherMap via Backend)
  const fetchCity = async (city) => {
    setError(''); setStations([]); setSelectedStationIdx(0);
    try {
      // 1. Fetch Air Quality & Location Data from Backend
      console.log(`[Frontend] Fetching AQ data for: ${city}...`);
      const res = await axios.get('/api/pollution', { params: { city } });
      const data = res.data;

      if (!data || !data.current) {
        throw new Error('No data received for this location.');
      }

      console.log(`[Frontend] Received Data:`, data);

      // 2. Set State
      setAq(data);

      if (data.stations && data.stations.length > 0) {
        setStations(data.stations);
      }

      // Removed ancillary fetches (news, weather) as they were unused in UI

    } catch (e) {
      console.error(e);
      setError(e.response?.data?.error || e.message || 'Unable to fetch air quality details');
      setAq(null);
      setStations([]);
    }
  };


  const fetchByCoords = async (lat, lon) => {
    setError('');
    try {
      // 1. Fetch from Backend using coords
      console.log(`[Frontend] Fetching AQ data for coords: ${lat}, ${lon}...`);
      const res = await axios.get('/api/pollution/coords', { params: { lat, lon } });
      const data = res.data;

      if (!data || !data.current) throw new Error('No data available for this location.');

      setQuery(data.location.name || 'Current Location');
      setAq(data);

      if (data.stations && data.stations.length > 0) {
        setStations(data.stations);
      }

    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Unable to fetch air quality');
      setAq(null);
    }
  };

  // Removed fetchNews, fetchWeatherAlerts


  // fetchAIComparison (Legacy ML) removed


  React.useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
        () => fetchCity(query),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      fetchCity(query);
    }
    /* eslint-disable-next-line */
  }, []);

  React.useEffect(() => {
    (async () => {
      const advice = aq?.current?.advice || '';
      if (!advice) { setTranslatedAdvice(''); return; }
      const tr = await translateBatch([advice], null); // Only translate advice
      setTranslatedAdvice(tr[0] || advice);
    })();
  }, [aq?.current?.advice, i18n.language]);

  const handleSearch = (e) => { e.preventDefault(); if (query.trim()) fetchCity(query); };

  const getStationPos = (pLat, pLon, index) => {
    if (!pLat || !pLon) return [20, 78];
    // Deterministic spiral offset to prevent overlapping and jumping
    const angle = index * 0.5;
    const radius = 0.005 * Math.sqrt(index);
    return [
      parseFloat(pLat) + radius * Math.cos(angle),
      parseFloat(pLon) + radius * Math.sin(angle)
    ];
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) { setError('Geolocation not supported'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
      () => setError('Permission denied for location'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleStationSelect = (idx) => {
    setSelectedStationIdx(idx);
    const station = stations[idx];
    // setGroundData(station); // Removed as groundData is unused


    // Update main AQ details view
    const aqi = station.values.aqi;
    let cat = { label: 'Good', color: '#22c55e', advice: 'Air quality is good.' };
    if (aqi > 50) cat = { label: 'Satisfactory', color: '#84cc16', advice: 'Air quality is acceptable.' };
    if (aqi > 100) cat = { label: 'Moderate', color: '#eab308', advice: 'Breathing discomfort for sensitive people.' };
    if (aqi > 200) cat = { label: 'Poor', color: '#f97316', advice: 'Breathing discomfort to most people.' };
    if (aqi > 300) cat = { label: 'Very Poor', color: '#ef4444', advice: 'Respiratory illness on prolonged exposure.' };
    if (aqi > 400) cat = { label: 'Severe', color: '#7f1d1d', advice: 'Affects healthy people seriously.' };

    setAq(prev => ({
      ...prev,
      location: { ...prev.location, name: station.station_source.replace('CPCB: ', ''), source: station.station_source },
      current: {
        ...prev.current,
        aqi: Math.min(5, Math.ceil(aqi / 100)),
        raw_aqi: aqi,
        category: cat.label,
        color: cat.color,
        advice: cat.advice,
        components: { ...station.values }
      }
    }));
  };

  const getAqiColor = (aqi) => {
    if (aqi <= 50) return '#22c55e';
    if (aqi <= 100) return '#84cc16';
    if (aqi <= 200) return '#eab308';
    if (aqi <= 300) return '#f97316';
    if (aqi <= 400) return '#ef4444';
    return '#7f1d1d';
  };

  const [healthTab, setHealthTab] = useState('advisory');

  const components = aq?.current?.components || {};
  const lat = aq?.location?.lat; const lon = aq?.location?.lon;

  const [alertData, setAlertData] = useState(null);
  const { pushAlert } = React.useContext(NotificationsContext);

  // Smart Alert Logic
  // Hook into data updates with Smart Alert Logic
  React.useEffect(() => {
    if (aq) {
      const checkSmartAlerts = (aqData) => {
        const aqi = aqData.current.raw_aqi;

        // Only alert if Poor (200+) or worse
        if (aqi > 200) {
          const components = aqData?.current?.components || {};

          // Determine the "Why"
          let culprit = 'General Pollution';
          let value = 0;
          let limit = 60; // Approximate safe limit for PM2.5/PM10

          if (components.pm2_5 > components.pm10 && components.pm2_5 > 60) {
            culprit = 'PM2.5';
            value = components.pm2_5;
            limit = 60;
          } else if (components.pm10 > 100) {
            culprit = 'PM10';
            value = components.pm10;
            limit = 100;
          } else if (components.no2 > 80) {
            culprit = 'NO2';
            value = components.no2;
            limit = 80;
          }

          const timesOver = Math.round(value / limit);
          const message = `High ${culprit} (${value} µg/m³). ~${timesOver}x safe limit.`;

          const alertPayload = {
            level: aqi > 400 ? 'SEVERE' : (aqi > 300 ? 'VERY POOR' : 'POOR'),
            color: aqi > 400 ? '#7f1d1d' : (aqi > 300 ? '#ef4444' : '#f97316'),
            title: aqi > 400 ? 'CRITICAL HEALTH HAZARD' : 'AIR QUALITY WARNING',
            message: message,
            action: 'Wear a mask immediately and avoid outdoor exertion.'
          };

          setAlertData(alertPayload);

          // Push to Notification Bell (Context)
          pushAlert({
            title: `${alertPayload.level} Air Quality in ${aqData.location.name}`,
            message: message,
            severity: aqi > 300 ? 'high' : 'medium',
            meta: { source: 'local', city: aqData.location.name }
          });

          // Trigger Native Browser Notification
          if (Notification.permission === 'granted') {
            new Notification(`⚠️ ${alertPayload.title} in ${aqData.location.name}`, {
              body: `${alertPayload.level} Air Quality (AQI: ${aqi}). ${message}`,
              icon: '/logo192.png'
            });
          }
        } else {
          setAlertData(null);
        }
      };

      checkSmartAlerts(aq);
    }
  }, [aq, pushAlert]);

  const chartData = aq?.hourly?.map(h => ({
    time: new Date((h?.dt || Date.now() / 1000) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    pm25: h?.pm2_5 || 0,
    pm10: h?.pm10 || 0,
    aqi: h?.aqi || 0
  })) || [];

  return (
    <div className="min-h-screen bg-[#f1f5f9] font-sans selection:bg-orange-100">

      {/* HAZARD MODAL */}
      <AnimatePresence>
        {alertData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2rem] shadow-2xl max-w-md w-full overflow-hidden border-4"
              style={{ borderColor: alertData.color }}
            >
              <div className="p-6 text-white text-center relaltive overflow-hidden" style={{ backgroundColor: alertData.color }}>
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-white/20 rounded-full animate-pulse">
                    <AlertTriangle size={48} className="text-white" />
                  </div>
                </div>
                <h2 className="text-2xl font-black uppercase tracking-tight mb-1">{alertData.title}</h2>
                <p className="text-white/90 font-bold tracking-widest text-xs">{alertData.level} LEVEL DETECTED</p>
              </div>

              <div className="p-8 space-y-6">
                <div>
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">The Detailed Why</h4>
                  <p className="text-slate-800 font-bold text-lg leading-snug">
                    {alertData.message}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Immediate Action</h4>
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="p-2 bg-slate-900 text-white rounded-lg">
                      <CheckCircle size={20} />
                    </div>
                    <p className="text-sm font-bold text-slate-700">{alertData.action}</p>
                  </div>
                </div>

                <button
                  onClick={() => setAlertData(null)}
                  className="w-full py-4 rounded-xl font-black text-white hover:opacity-90 transition-opacity shadow-lg"
                  style={{ backgroundColor: alertData.color }}
                >
                  I UNDERSTAND
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-[1700px] mx-auto p-4 lg:p-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row items-center gap-6 mb-8 bg-white/80 backdrop-blur-xl p-4 rounded-[2rem] border border-white shadow-sm"
        >
          <div className="flex items-center gap-4 px-2">
            <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-orange-200">
              <Wind size={24} />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 leading-tight">EnviroVision</h1>
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-orange-600 uppercase tracking-widest">
                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                Live Monitoring
              </div>
            </div>
          </div>

          <div className="flex-1 w-full max-w-3xl">
            <form onSubmit={handleSearch} className="relative group">
              <input
                type="text"
                className="w-full pl-14 pr-32 py-4 rounded-[1.5rem] bg-slate-100/50 border-none focus:ring-4 focus:ring-orange-500/10 focus:bg-white outline-none transition-all text-slate-700 font-medium"
                placeholder="Search city, district or station..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" size={20} />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button type="submit" className="px-5 py-2.5 bg-slate-900 text-white text-sm font-bold rounded-2xl hover:bg-orange-600 transition-all shadow-md">
                  Search
                </button>
                <button onClick={handleGeolocate} type="button" className="p-2.5 text-slate-500 hover:bg-slate-200 rounded-xl transition-colors">
                  <LocateFixed size={20} />
                </button>
              </div>
            </form>
          </div>

          <div className="hidden xl:flex items-center gap-2 ml-auto pr-4">
            <div className="text-right">
              <SourceBadge source={aq?.location?.name || ''} />
            </div>
            <div className="w-px h-8 bg-slate-200 mx-2" />
            <RiskBadge label={aq?.current?.category || 'Ready'} color={aq?.current?.color || '#94a3b8'} />
          </div>
        </motion.div>

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-50 text-red-600 px-6 py-4 rounded-3xl border border-red-100 mb-8 flex items-center gap-3 font-semibold">
            <AlertTriangle size={20} />
            {error}
          </motion.div>
        )}

        {aq ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-auto lg:h-[650px]">
              <div className="lg:col-span-3 flex flex-col bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-6 border-b border-slate-50">
                  <h3 className="text-lg font-black text-slate-900 flex items-center justify-between">
                    Stations
                    <span className="text-xs font-black px-2 py-0.5 bg-orange-100 text-orange-600 rounded-lg">{stations.length}</span>
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                  {stations.map((s, idx) => (
                    <motion.div
                      key={idx}
                      whileHover={{ x: 4 }}
                      onClick={() => handleStationSelect(idx)}
                      className={`p-4 rounded-2xl cursor-pointer transition-all border ${selectedStationIdx === idx
                        ? 'bg-slate-900 border-slate-900 text-white shadow-xl shadow-slate-200'
                        : 'bg-white border-slate-50 hover:border-slate-200 text-slate-600 shadow-sm'
                        }`}
                    >
                      <div className="flex justify-between items-start mb-1 h-full">
                        <div className="flex flex-col gap-1 flex-1 overflow-hidden pr-2">
                          <span className={`text-[10px] font-black uppercase tracking-wider ${selectedStationIdx === idx ? 'text-slate-300' : 'text-slate-400'}`}>
                            {s.station_source.includes('Satellite') ? 'NASA SATELLITE' : 'GOVT STATION'}
                          </span>
                          <span className={`text-xs font-bold truncate ${selectedStationIdx === idx ? 'text-white' : 'text-slate-800'}`}>
                            {s.station_source.replace('CPCB Station: ', '').replace('Satellite Estimation (NASA Terra/MODIS) + RF Model', 'Terra/MODIS + ML')}
                          </span>
                        </div>
                        <div
                          className="w-2 h-2 rounded-full mt-1 ml-2 flex-shrink-0"
                          style={{ backgroundColor: getAqiColor(s.values.aqi) }}
                        />
                      </div>
                      <div className="flex items-end justify-between">
                        <span className={`text-xl font-black ${selectedStationIdx === idx ? 'text-white' : 'text-slate-900'}`}>{s.values.aqi}</span>
                        <span className={`text-[9px] font-bold ${selectedStationIdx === idx ? 'text-slate-400' : 'text-slate-400'}`}>AQI INDEX</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 bg-white rounded-[2.5rem] shadow-sm border border-slate-200 p-3 relative overflow-hidden group">
                <div className="absolute top-6 left-6 z-10 pointer-events-none">
                  <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-xl border border-white/50">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Map View</p>
                    <p className="text-sm font-bold text-slate-900">Interactive Air Grid</p>
                  </div>
                </div>

                <div className="w-full h-full rounded-[2rem] overflow-hidden">
                  <MapContainer
                    center={[lat || 20, lon || 78]}
                    zoom={12}
                    scrollWheelZoom={false}
                    style={{ height: '100%', width: '100%', zIndex: 1 }}
                    className="grayscale-[0.2]"
                  >
                    <MapAutoFocus lat={lat} lon={lon} zoom={12} />
                    <TileLayer
                      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                      attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />
                    {stations.map((s, i) => (
                      <CircleMarker
                        key={i}
                        center={getStationPos(lat, lon, i)}
                        pathOptions={{
                          color: getAqiColor(s.values.aqi),
                          fillColor: getAqiColor(s.values.aqi),
                          fillOpacity: selectedStationIdx === i ? 0.9 : 0.4,
                          weight: selectedStationIdx === i ? 4 : 2,
                          stroke: true
                        }}
                        radius={selectedStationIdx === i ? 20 : 12}
                        eventHandlers={{ click: () => handleStationSelect(i) }}
                      >
                        <Popup className="custom-popup">
                          <div className="p-3">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Monitoring Station</p>
                            <h4 className="font-black text-slate-900 mb-2">{s.station_source.replace('CPCB: ', '')}</h4>
                            <div className="flex items-center gap-2">
                              <span className="text-2xl font-black" style={{ color: getAqiColor(s.values.aqi) }}>{s.values.aqi}</span>
                              <span className="text-[10px] font-bold text-slate-500 uppercase">Live Index</span>
                            </div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}
                  </MapContainer>
                </div>
              </div>

              <div className="lg:col-span-3 space-y-6">
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm p-6 relative overflow-hidden h-full flex flex-col">
                  <div className="absolute top-0 right-0 -trnaslate-y-1/2 p-12 bg-orange-500/5 rounded-full -mr-6 -mt-6" />

                  <div className="flex items-center justify-between mb-8 relative z-10">
                    <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-lg">
                      <Activity size={20} />
                    </div>
                    <RiskBadge label={aq.current.category} color={aq.current.color} />
                  </div>

                  <div className="text-center mb-8 relative z-10">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1 text-center">Concentration Level</p>
                    <h2 className="text-6xl font-black text-slate-900 tracking-tighter">{aq.current.raw_aqi}</h2>
                    <p className="text-sm font-bold text-slate-500 mt-1">AQI Units</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 flex-1 relative z-10">
                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex flex-col items-center justify-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">PM 2.5</p>
                      <p className="text-xl font-black text-red-500">{components.pm2_5}</p>
                      <p className="text-[8px] font-bold text-slate-400">µg/m³</p>
                    </div>
                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex flex-col items-center justify-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">PM 10</p>
                      <p className="text-xl font-black text-orange-500">{components.pm10}</p>
                      <p className="text-[8px] font-bold text-slate-400">µg/m³</p>
                    </div>
                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100 flex flex-col items-center justify-center col-span-2">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Station Type</p>
                      <p className="text-xs font-bold text-slate-700 text-center line-clamp-1 italic">Ambient Air Quality Monitor</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 space-y-6">
                <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm h-[500px] flex flex-col">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-2xl font-black text-slate-900">24-Hour Trend</h3>
                      <p className="text-sm font-medium text-slate-500">Historical concentration fluctuation</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500" /><span className="text-[10px] font-bold text-slate-600">PM2.5</span></div>
                      <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-orange-400" /><span className="text-[10px] font-bold text-slate-600">PM10</span></div>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 relative">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} />
                        <Tooltip
                          contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)', padding: '16px' }}
                        />
                        <Line type="monotone" dataKey="pm25" name="PM2.5" stroke="#ef4444" strokeWidth={6} dot={false} animationDuration={1500} />
                        <Line type="monotone" dataKey="pm10" name="PM10" stroke="#f59e0b" strokeWidth={6} dot={false} animationDuration={1500} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 mb-6 mt-6">
                  {/* LIVE PROCESSING TRACE */}
                  <LiveTraceViewer trace={aq?.model_debug?.processing_trace} />

                  {/* ACCURACY COMPARISON TABLE */}
                  <AccuracyComparisonTable
                    metrics={aq?.model_debug?.metrics}
                    liveValues={{
                      ai: aq?.current?.components?.pm2_5,
                      satellite: aq?.satellite_metadata?.aod ? (aq.satellite_metadata.aod * 115).toFixed(1) : '--',
                      openweather: aq?.current?.components?.pm2_5,
                      cpcb: aq?.actual?.pm2_5 || '--',
                      liveMetrics: aq?.model_debug?.live_metrics
                    }}
                  />
                </div>
              </div>

              <div className="xl:col-span-5 flex flex-col gap-6">
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
                  <div className="flex bg-slate-50 border-b border-slate-100 p-2 gap-2">
                    <button
                      onClick={() => setHealthTab('advisory')}
                      className={`flex-1 py-3 rounded-2xl text-xs font-black transition-all ${healthTab === 'advisory' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-200'}`}
                    >
                      Advisory
                    </button>
                    <button
                      onClick={() => setHealthTab('visualizer')}
                      className={`flex-1 py-3 rounded-2xl text-xs font-black transition-all ${healthTab === 'visualizer' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-200'}`}
                    >
                      Body Map
                    </button>
                  </div>

                  <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
                    <AnimatePresence mode="wait">
                      {healthTab === 'advisory' ? (
                        <motion.div
                          key="advisory"
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="h-full flex flex-col"
                        >
                          <div className="bg-slate-900 rounded-3xl p-6 text-white relative overflow-hidden flex-1 flex flex-col shadow-xl">
                            <div className="absolute top-0 right-0 p-20 bg-orange-500/10 rounded-full -mr-10 -mt-10" />
                            <div className="relative z-10 flex flex-col h-full">
                              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center mb-4 border border-white/10">
                                <Stethoscope className="text-orange-500" size={20} />
                              </div>
                              <h3 className="text-lg font-black mb-2">Smart Advisory</h3>
                              <p className="text-slate-400 text-xs leading-relaxed mb-6 italic">
                                "{translatedAdvice || aq.current.advice}"
                              </p>
                              <div className="space-y-3 mt-auto">
                                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                                  <Wind className="text-orange-500" size={16} />
                                  <span className="text-[10px] font-bold">Use N95 Protections</span>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                                  <Heart className="text-blue-500" size={16} />
                                  <span className="text-[10px] font-bold">Avoid Intense Sports</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="visualizer"
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="bg-white rounded-3xl"
                        >
                          <HealthVisualizer components={components} aqi={aq.current.raw_aqi} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            {/* Comparative Analysis moved to PredictionsPage */}


          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32">
            <motion.div
              animate={{ y: [0, -20, 0], opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="mb-8"
            >
              <Wind size={100} className="text-slate-200" />
            </motion.div>
            <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Enter a City</h2>
            <p className="text-slate-500 font-medium max-w-sm text-center">Search for a location to access high-precision, real-time air quality metrics and health data.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PollutionPage;
