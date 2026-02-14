import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, Shield, Camera, Upload, CheckCircle, Navigation } from 'lucide-react';

const GlassCard = ({ children, className = '' }) => (
    <div className={`bg-gray-900/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 text-white ${className}`}>
        {children}
    </div>
);

const HazardsPage = () => {
    const [hazards, setHazards] = useState([]);
    // const [loading, setLoading] = useState(true); // Unused for now

    // eslint-disable-next-line no-unused-vars
    const [reportMode, setReportMode] = useState(false);
    const [location, setLocation] = useState({ lat: 20.5937, lon: 78.9629, zoom: 5 }); // India center

    const [selectedFile, setSelectedFile] = useState(null);
    const fileInputRef = React.useRef(null);

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const handleSubmit = () => {
        if (!selectedFile) {
            alert('Please upload a photo of the hazard first.');
            return;
        }
        alert('Report submitted for verification! Thank you for your contribution.');
        setReportMode(false);
        setSelectedFile(null);
    };

    useEffect(() => {
        fetchHazards();
    }, []);

    const fetchHazards = async () => {
        // setLoading(true); // Removed
        try {
            // Fetch live hazards from our news service (GDACS feed)
            const response = await axios.get('http://localhost:5000/api/news?category=hazards');
            if (Array.isArray(response.data)) {

                const mapHazards = response.data
                    .filter(item => item.lat && item.lon)
                    .map(item => ({
                        location: { lat: item.lat, lon: item.lon },
                        type: item.eventType || 'Hazard',
                        severity: item.alertLevel || 'Moderate',
                        detectedAt: item.isoDate,
                        description: item.content || item.title,
                        source: item.source,
                        link: item.link
                    }));
                setHazards(mapHazards);
                if (mapHazards.length > 0) {
                    // Center map on first hazard
                    setLocation(prev => ({ ...prev, lat: mapHazards[0].location.lat, lon: mapHazards[0].location.lon, zoom: 4 }));
                }
            }
        } catch (error) {
            console.error('Error fetching hazards:', error);
        } finally {
            // setLoading(false); // Removed
        }
    };

    const getSeverityColor = (severity) => {
        const sev = (severity || '').toLowerCase();
        if (sev.includes('red') || sev.includes('high') || sev.includes('critical')) return '#ef4444'; // Red-500
        if (sev.includes('orange') || sev.includes('medium')) return '#f97316'; // Orange-500
        if (sev.includes('green') || sev.includes('low')) return '#22c55e'; // Green-500
        return '#fbbf24'; // Amber-400 (Default)
    };

    return (
        <div className="min-h-screen bg-[#0f172a] text-white p-4 pb-20 relative overflow-hidden">
            {/* Background Map Effect */}
            <div className="absolute inset-0 z-0 opacity-30 pointer-events-none">
                {/* Decorative elements */}
            </div>

            <div className="max-w-7xl mx-auto space-y-6 relative z-10">
                <div className="flex justify-between items-center bg-gray-900/60 p-4 rounded-2xl border border-white/5 backdrop-blur-xl">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2 text-red-400">
                            <AlertTriangle className="animate-pulse" /> Live Hazard Command
                        </h1>
                        <p className="text-sm text-gray-400">Real-time disaster monitoring & response coordination</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all shadow-lg shadow-red-500/20"
                            onClick={() => setReportMode(!reportMode)}
                        >
                            <Camera size={18} /> Report Incident
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[70vh]">
                    {/* Map Section */}
                    <div className="lg:col-span-2 bg-gray-800 rounded-2xl overflow-hidden border border-white/10 relative shadow-2xl">
                        <MapContainer
                            center={[location.lat, location.lon]}
                            zoom={location.zoom}
                            style={{ height: '100%', width: '100%', background: '#1e293b' }}
                            className="z-0"
                        >
                            {/* Dark Matter Map Style */}
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                            />

                            {hazards.map((h, i) => (
                                <CircleMarker
                                    key={i}
                                    center={[h.location.lat, h.location.lon]}
                                    radius={15}
                                    pathOptions={{
                                        color: getSeverityColor(h.severity),
                                        fillColor: getSeverityColor(h.severity),
                                        fillOpacity: 0.4
                                    }}
                                >
                                    <Popup className="glass-popup">
                                        <div className="p-2 min-w-[200px]">
                                            <h4 className="font-bold text-gray-900">{h.type.toUpperCase()} ALERT</h4>
                                            <p className="text-sm text-gray-700">Severity: <b style={{ color: getSeverityColor(h.severity) }}>{h.severity}</b></p>
                                            <p className="text-xs text-gray-500 mt-1">{new Date(h.detectedAt).toLocaleString()}</p>
                                            <p className="text-xs text-gray-600 mt-2 line-clamp-3">{h.description}</p>
                                            <a
                                                href={h.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mt-2 w-full block text-center bg-blue-600 text-white text-xs py-1 rounded hover:bg-blue-700"
                                            >
                                                View Updates
                                            </a>
                                        </div>
                                    </Popup>
                                </CircleMarker>
                            ))}
                        </MapContainer>

                        {/* Overlay Stats */}
                        <div className="absolute top-4 right-4 bg-black/70 backdrop-blur pointer-events-none p-4 rounded-xl border border-white/10 z-[400]">
                            <p className="text-xs text-gray-400 uppercase tracking-wider">Active Hazards</p>
                            <p className="text-3xl font-bold text-white">{hazards.length}</p>
                        </div>
                    </div>

                    {/* Sidebar / Reporting */}
                    <div className="lg:col-span-1 space-y-4 overflow-y-auto pr-2">
                        {reportMode ? (
                            <GlassCard className="animate-in fade-in slide-in-from-right duration-300">
                                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                                    <Upload size={20} /> Submit Citizen Report
                                </h3>
                                <p className="text-xs text-gray-400 mb-4">
                                    Upload a photo of the hazard. Our AI will verify coordinates and severity.
                                </p>

                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileSelect}
                                />

                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`border-2 border-dashed ${selectedFile ? 'border-green-500 bg-green-500/10' : 'border-gray-600 bg-black/20'} rounded-xl h-40 flex flex-col items-center justify-center hover:bg-black/40 transition-colors cursor-pointer mb-4 relative overflow-hidden`}
                                >
                                    {selectedFile ? (
                                        <>
                                            <img src={URL.createObjectURL(selectedFile)} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-50" />
                                            <CheckCircle size={32} className="text-green-500 mb-2 relative z-10" />
                                            <span className="text-sm text-green-400 relative z-10">{selectedFile.name}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Camera size={32} className="text-gray-400 mb-2" />
                                            <span className="text-sm text-gray-400">Tap to Capture / Upload</span>
                                        </>
                                    )}
                                </div>
                                <div className="space-y-3">
                                    <input type="text" placeholder="Description (e.g., Road blocked by flood)" className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none" />
                                    <button
                                        onClick={handleSubmit}
                                        className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl font-bold text-white shadow-lg shadow-blue-500/20"
                                    >
                                        Submit for Verification
                                    </button>
                                    <button
                                        onClick={() => setReportMode(false)}
                                        className="w-full bg-transparent border border-gray-600 hover:bg-white/5 py-2 rounded-xl text-sm font-medium text-gray-400"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </GlassCard>
                        ) : (
                            <div className="space-y-4 h-full">
                                <h3 className="font-bold text-gray-400 uppercase text-xs tracking-wider px-1">Nearby Alerts</h3>
                                {hazards.length === 0 && (
                                    <div className="text-center py-10 text-gray-500 border border-dashed border-gray-700 rounded-xl">
                                        <div className="flex justify-center mb-2"><CheckCircle size={24} /></div>
                                        <p>No active hazards in your vicinity.</p>
                                    </div>
                                )}
                                {hazards.map((h, i) => (
                                    <GlassCard key={i} className="hover:bg-white/5 transition-colors cursor-pointer group">
                                        <div className="flex justify-between items-start">
                                            <div className="flex gap-3">
                                                <div className={`p-2 rounded-lg ${h.severity === 'Critical' ? 'bg-red-500/20 text-red-500' : 'bg-orange-500/20 text-orange-500'}`}>
                                                    <AlertTriangle size={20} />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-white group-hover:text-blue-400 transition-colors">{h.type.toUpperCase()}</h4>
                                                    <p className="text-xs text-gray-400 mt-1">Detected: {new Date(h.detectedAt).toLocaleTimeString()}</p>
                                                </div>
                                            </div>
                                            <span className={`text-xs px-2 py-1 rounded font-bold ${h.severity === 'Critical' ? 'bg-red-500 text-white' : 'bg-orange-500 text-black'}`}>
                                                {h.severity}
                                            </span>
                                        </div>
                                        <div className="mt-4 flex gap-2">
                                            <button className="flex-1 bg-white/10 hover:bg-white/20 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1">
                                                <Navigation size={12} /> Directions
                                            </button>
                                            <button className="flex-1 bg-white/10 hover:bg-white/20 py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1">
                                                <Shield size={12} /> Safety Tips
                                            </button>
                                        </div>
                                    </GlassCard>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HazardsPage;
