import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Wind, BarChart3, Brain, Satellite, Search, LocateFixed, AlertTriangle, Activity } from 'lucide-react';
import axios from 'axios';
import AccuracyComparisonTable from '../components/AccuracyComparisonTable';
import LiveTraceViewer from '../components/LiveTraceViewer';

const PredictionsPage = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('Delhi');
    const [aq, setAq] = useState(null);
    const [components, setComponents] = useState({});

    // Fetch logic mirrored from PollutionPage but stripped down for just this view
    const fetchCity = async (city) => {
        setLoading(true); setError('');
        try {
            const res = await axios.get('/api/pollution', { params: { city } });
            const data = res.data;
            if (!data || !data.current) throw new Error('No data received');

            setAq(data);
            setComponents(data.current.components || {});
        } catch (e) {
            setError(e.response?.data?.error || e.message || 'Failed to fetch data');
            setAq(null);
        }
        setLoading(false);
    };

    const fetchByCoords = async (lat, lon) => {
        setLoading(true); setError('');
        try {
            const res = await axios.get('/api/pollution/coords', { params: { lat, lon } });
            const data = res.data;
            if (!data || !data.current) throw new Error('No data received');

            setQuery(data.location.name || 'Current Location');
            setAq(data);
            setComponents(data.current.components || {});
        } catch (e) {
            setError('Failed to fetch data');
            setAq(null);
        }
        setLoading(false);
    };

    const handleSearch = (e) => { e.preventDefault(); if (query.trim()) fetchCity(query); };

    const handleGeolocate = () => {
        if (!navigator.geolocation) { setError('Geolocation not supported'); return; }
        navigator.geolocation.getCurrentPosition(
            (pos) => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
            () => setError('Permission denied'),
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    // Initial load
    useEffect(() => {
        fetchCity('Delhi');
    }, []);


    return (
        <div className="min-h-screen bg-[#f8fafc] p-6 lg:p-10 font-sans">
            <div className="max-w-7xl mx-auto space-y-8 pb-20">

                {/* Header & Search */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                            <Brain className="text-indigo-600" size={32} />
                            AI Predictions & Analysis
                        </h1>
                        <p className="text-slate-500 font-medium mt-1">Comparative view: Real-time Sensors vs. EnviroVision AI</p>
                    </div>

                    <form onSubmit={handleSearch} className="relative group w-full md:w-96">
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search location..."
                            className="w-full pl-12 pr-12 py-3 rounded-2xl bg-white border border-slate-200 focus:ring-4 focus:ring-indigo-100 outline-none transition-all font-bold text-slate-700 shadow-sm"
                        />
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                        <button type="button" onClick={handleGeolocate} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors">
                            <LocateFixed size={18} />
                        </button>
                    </form>
                </div>

                {error && (
                    <div className="bg-red-50 text-red-600 px-6 py-4 rounded-2xl border border-red-100 flex items-center gap-3 font-bold">
                        <AlertTriangle size={20} /> {error}
                    </div>
                )}

                {loading && (
                    <div className="py-20 flex justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                    </div>
                )}

                {/* COMPARATIVE ANALYSIS SECTION */}
                {!loading && aq && (
                    <div className="space-y-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                            {/* LEFT PANEL: OpenWeather Data */}
                            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden relative group h-full">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-emerald-300" />
                                <div className="p-8">
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                                                <Wind size={20} />
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-black text-slate-900 leading-none mb-1">OpenWeather API</h4>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="relative flex h-2 w-2">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                                    </span>
                                                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Live Stream</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 mb-6">
                                        <div className="flex justify-between items-end mb-2">
                                            <span className="text-xs font-bold text-slate-500 uppercase">Current AQI</span>
                                            <span className="text-3xl font-black text-slate-900">{aq.current.raw_aqi}</span>
                                        </div>
                                        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                                            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.min(100, (aq.current.raw_aqi / 500) * 100)}%` }} />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        {[
                                            { label: 'PM 2.5', val: components.pm2_5, unit: 'µg/m³' },
                                            { label: 'PM 10', val: components.pm10, unit: 'µg/m³' },
                                            { label: 'NO2', val: components.no2, unit: 'µg/m³' },
                                            { label: 'O3', val: components.o3, unit: 'µg/m³' },
                                            { label: 'SO2', val: components.so2, unit: 'µg/m³' },
                                            { label: 'CO', val: components.co, unit: 'µg/m³' },
                                            { label: 'NH3', val: components.nh3, unit: 'µg/m³' },
                                            { label: 'AQI', val: aq.current.raw_aqi, unit: '' }
                                        ].map((item, i) => (
                                            <div key={i} className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100/50">
                                                <p className="text-[10px] font-black text-emerald-600 uppercase mb-1">{item.label}</p>
                                                <p className="text-lg font-black text-slate-900">{item.val || '0'}</p>
                                                <p className="text-[8px] font-bold text-slate-400">{item.unit}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* RIGHT PANEL: EnviroVision AI */}
                            <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-xl relative overflow-hidden flex flex-col group h-full">
                                <div className="absolute top-0 right-0 p-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none group-hover:bg-indigo-500/20 transition-all duration-500" />

                                <div className="relative z-10">
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-indigo-400 border border-white/5">
                                                <Brain size={20} />
                                            </div>
                                            <div>
                                                <h4 className="text-lg font-black text-white leading-none mb-1">EnviroVision AI</h4>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="relative flex h-2 w-2">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                                                    </span>
                                                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Live Inference</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {aq.ml_predictions && !aq.ml_predictions.error && aq.ml_predictions.current ? (
                                        <div className="space-y-6">
                                            <div className="bg-white/5 rounded-3xl p-6 border border-white/5 backdrop-blur-sm">
                                                <div className="flex justify-between items-end mb-2">
                                                    <span className="text-xs font-bold text-slate-400 uppercase">AI Prediction (AQI)</span>
                                                    <span className="text-3xl font-black text-white">
                                                        {Math.round(aq.ml_predictions.current.values?.aqi || 0)}
                                                    </span>
                                                </div>
                                                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                                                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${Math.min(100, ((aq.ml_predictions.current.values?.aqi || 0) / 500) * 100)}%` }} />
                                                </div>
                                                <p className="text-[10px] text-slate-500 mt-2 text-right italic font-medium">
                                                    Refined by Ground-Truth Nudging
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                                {Object.entries(aq.ml_predictions.current.values).map(([key, val], i) => (
                                                    <div key={i} className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                                                        <p className="text-[10px] font-black text-indigo-300 uppercase mb-1">{key.replace('_', '.')}</p>
                                                        <p className="text-lg font-black text-white">{typeof val === 'number' ? val.toFixed(1) : val}</p>
                                                    </div>
                                                ))}
                                            </div>

                                            {aq.ml_predictions.satellite_metadata && (
                                                <div className="flex items-center gap-4 text-[11px] text-slate-500 justify-center p-4 bg-white/5 rounded-2xl mt-4">
                                                    <div className="flex items-center gap-1.5">
                                                        <Satellite size={14} className="text-indigo-400" />
                                                        <span>AOD: {aq.ml_predictions.satellite_metadata.aod?.toFixed(3)}</span>
                                                    </div>
                                                    <div className="w-px h-4 bg-slate-700" />
                                                    <div className="flex items-center gap-1.5">
                                                        <Activity size={14} className="text-emerald-400" />
                                                        <span>{aq.ml_predictions.satellite_metadata.source}</span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="space-y-6 text-center py-8">
                                            <AlertTriangle className="text-orange-500 mx-auto" size={32} />
                                            <p className="text-slate-400 text-sm">Model currently in high-load standby.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* ACCURACY TRANSPARENCY DASHBOARD */}
                        <div className="mt-12 grid grid-cols-1 gap-8">
                            <LiveTraceViewer trace={aq?.ml_predictions?.model_debug?.processing_trace} />
                            <AccuracyComparisonTable
                                metrics={aq?.ml_predictions?.model_debug?.metrics}
                                liveValues={{
                                    ai: aq?.ml_predictions?.current?.values?.pm2_5,
                                    satellite: aq?.ml_predictions?.satellite_metadata?.aod ? (aq.ml_predictions.satellite_metadata.aod * 115).toFixed(1) : '--',
                                    openweather: components.pm2_5,
                                    cpcb: aq?.ml_predictions?.actual?.pm2_5 || '--'
                                }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PredictionsPage;
