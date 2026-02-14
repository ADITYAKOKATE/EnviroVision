import React from 'react';
import { CloudRain, Wind, ThermometerSun, CloudLightning, Snowflake, Sun, AlertTriangle } from 'lucide-react';

const WeatherAlertCard = ({ alert }) => {
    const getIcon = (type) => {
        switch (type) {
            case 'rainfall': return <CloudRain className="w-6 h-6" />;
            case 'wind': return <Wind className="w-6 h-6" />;
            case 'heatwave': return <ThermometerSun className="w-6 h-6" />;
            case 'heat': return <Sun className="w-6 h-6" />;
            case 'cold': return <Snowflake className="w-6 h-6" />;
            case 'severe': return <CloudLightning className="w-6 h-6" />;
            default: return <AlertTriangle className="w-6 h-6" />;
        }
    };

    const severityStyles = {
        severe: 'bg-red-50 border-red-200 text-red-900',
        high: 'bg-orange-50 border-orange-200 text-orange-900',
        moderate: 'bg-yellow-50 border-yellow-200 text-yellow-900',
        info: 'bg-blue-50 border-blue-200 text-blue-900'
    };

    const iconColors = {
        severe: 'text-red-600',
        high: 'text-orange-600',
        moderate: 'text-yellow-600',
        info: 'text-blue-600'
    };

    return (
        <div className={`rounded-2xl border-2 p-4 ${severityStyles[alert.severity] || severityStyles.info}`}>
            <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl bg-white/50 ${iconColors[alert.severity]}`}>
                    {getIcon(alert.type)}
                </div>
                <div className="flex-1">
                    <h3 className="font-bold text-lg mb-1">{alert.title}</h3>
                    <p className="text-sm opacity-90">{alert.message}</p>
                    <p className="text-xs mt-2 opacity-70">
                        {new Date(alert.timestamp).toLocaleString()}
                    </p>
                </div>
            </div>
        </div>
    );
};

const WeatherAlertsSection = ({ alerts }) => {
    if (!alerts || alerts.length === 0) return null;

    return (
        <div className="mb-8">
            <h2 className="text-2xl font-black text-slate-900 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-orange-500" />
                Weather Alerts
            </h2>
            <div className="grid gap-4">
                {alerts.map((alert, idx) => (
                    <WeatherAlertCard key={idx} alert={alert} />
                ))}
            </div>
        </div>
    );
};

export default WeatherAlertsSection;
