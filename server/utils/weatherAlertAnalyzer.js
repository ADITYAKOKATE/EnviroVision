/**
 * Weather Alert Analyzer
 * Analyzes weather forecast data and generates structured alerts
 */

const THRESHOLDS = {
    rainfall: { high: 50, moderate: 25 }, // mm in 3 hours
    windSpeed: { high: 40, moderate: 25 }, // km/h
    temperature: { extreme_hot: 40, hot: 35, cold: 5, extreme_cold: 0 }, // °C
};

const SEVERE_WEATHER_KEYWORDS = [
    'thunderstorm', 'storm', 'cyclone', 'hurricane', 'tornado',
    'hail', 'snow', 'blizzard', 'squall'
];

/**
 * Analyze 5-day forecast and generate alerts
 * @param {Array} forecastList - Array of forecast items from OpenWeatherMap
 * @returns {Array} - Array of alert objects
 */
function analyzeWeatherForecast(forecastList) {
    if (!Array.isArray(forecastList) || forecastList.length === 0) {
        return [];
    }

    const alerts = [];
    const now = Date.now();
    const next24h = now + (24 * 60 * 60 * 1000);
    const next48h = now + (48 * 60 * 60 * 1000);

    // Group forecast by day for better analysis
    const next24hData = forecastList.filter(f => {
        const time = new Date(f.dt * 1000).getTime();
        return time >= now && time <= next24h;
    });

    const next48hData = forecastList.filter(f => {
        const time = new Date(f.dt * 1000).getTime();
        return time >= now && time <= next48h;
    });

    // 1. Check for Heavy Rainfall
    const totalRain24h = next24hData.reduce((sum, f) => sum + (f.rain?.['3h'] || 0), 0);
    if (totalRain24h > THRESHOLDS.rainfall.high) {
        alerts.push({
            type: 'rainfall',
            severity: 'high',
            title: 'Heavy Rainfall Warning',
            message: `${Math.round(totalRain24h)}mm rainfall expected in next 24 hours. Flooding possible.`,
            icon: 'cloud-rain',
            color: '#f97316',
            timestamp: new Date(next24hData[0].dt * 1000).toISOString()
        });
    } else if (totalRain24h > THRESHOLDS.rainfall.moderate) {
        alerts.push({
            type: 'rainfall',
            severity: 'moderate',
            title: 'Moderate Rainfall Expected',
            message: `${Math.round(totalRain24h)}mm rainfall forecasted in next 24 hours.`,
            icon: 'cloud-drizzle',
            color: '#eab308',
            timestamp: new Date(next24hData[0].dt * 1000).toISOString()
        });
    }

    // 2. Check for High Wind Speed
    const maxWind = Math.max(...next24hData.map(f => f.wind?.speed || 0));
    if (maxWind > THRESHOLDS.windSpeed.high) {
        alerts.push({
            type: 'wind',
            severity: 'high',
            title: 'High Wind Alert',
            message: `Wind gusts up to ${Math.round(maxWind)} km/h expected. Secure loose objects.`,
            icon: 'wind',
            color: '#f97316',
            timestamp: new Date(next24hData[0].dt * 1000).toISOString()
        });
    } else if (maxWind > THRESHOLDS.windSpeed.moderate) {
        alerts.push({
            type: 'wind',
            severity: 'moderate',
            title: 'Moderate Wind Warning',
            message: `Wind speeds up to ${Math.round(maxWind)} km/h forecasted.`,
            icon: 'wind',
            color: '#eab308',
            timestamp: new Date(next24hData[0].dt * 1000).toISOString()
        });
    }

    // 3. Check for Extreme Temperatures
    const maxTemp = Math.max(...next48hData.map(f => f.main?.temp || 0));
    const minTemp = Math.min(...next48hData.map(f => f.main?.temp || 100));

    if (maxTemp > THRESHOLDS.temperature.extreme_hot) {
        alerts.push({
            type: 'heatwave',
            severity: 'severe',
            title: 'Extreme Heat Warning',
            message: `Temperature will reach ${Math.round(maxTemp)}°C. Stay hydrated and avoid outdoor activities.`,
            icon: 'thermometer-sun',
            color: '#ef4444',
            timestamp: new Date(next48hData[0].dt * 1000).toISOString()
        });
    } else if (maxTemp > THRESHOLDS.temperature.hot) {
        alerts.push({
            type: 'heat',
            severity: 'moderate',
            title: 'High Temperature Alert',
            message: `Temperature will reach ${Math.round(maxTemp)}°C. Stay cool and hydrated.`,
            icon: 'sun',
            color: '#eab308',
            timestamp: new Date(next48hData[0].dt * 1000).toISOString()
        });
    }

    if (minTemp < THRESHOLDS.temperature.extreme_cold) {
        alerts.push({
            type: 'cold',
            severity: 'severe',
            title: 'Extreme Cold Warning',
            message: `Temperature will drop to ${Math.round(minTemp)}°C. Protect yourself from frostbite.`,
            icon: 'snowflake',
            color: '#3b82f6',
            timestamp: new Date(next48hData[0].dt * 1000).toISOString()
        });
    } else if (minTemp < THRESHOLDS.temperature.cold) {
        alerts.push({
            type: 'cold',
            severity: 'moderate',
            title: 'Cold Weather Alert',
            message: `Temperature will drop to ${Math.round(minTemp)}°C. Dress warmly.`,
            icon: 'thermometer-snowflake',
            color: '#3b82f6',
            timestamp: new Date(next48hData[0].dt * 1000).toISOString()
        });
    }

    // 4. Check for Severe Weather Conditions
    next24hData.forEach(f => {
        const description = (f.weather?.[0]?.description || '').toLowerCase();
        const main = (f.weather?.[0]?.main || '').toLowerCase();

        const isSevere = SEVERE_WEATHER_KEYWORDS.some(keyword =>
            description.includes(keyword) || main.includes(keyword)
        );

        if (isSevere && !alerts.some(a => a.type === 'severe')) {
            alerts.push({
                type: 'severe',
                severity: 'severe',
                title: 'Severe Weather Alert',
                message: `${f.weather[0].description} forecasted. Stay indoors and follow safety guidelines.`,
                icon: 'cloud-lightning',
                color: '#ef4444',
                timestamp: new Date(f.dt * 1000).toISOString()
            });
        }
    });

    // Sort by severity (severe > high > moderate > info)
    const severityOrder = { severe: 0, high: 1, moderate: 2, info: 3 };
    alerts.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    return alerts;
}

module.exports = { analyzeWeatherForecast };
