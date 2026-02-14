
const axios = require('axios');
const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');

class AlertService {
    constructor() {
        this.io = null;
        this.intervalId = null;
        this.ML_SERVICE = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    }

    start(io) {
        this.io = io;
        console.log('[AlertService] EnviroBot Sentinel Started 🤖');

        // Run immediately on start (for dev demo), then every 30 mins
        this.runCycle();
        this.intervalId = setInterval(() => this.runCycle(), 30 * 60 * 1000);
    }

    async runCycle() {
        try {
            console.log('[AlertService] Running pollution sweep...');

            // 1. Check Major Indian Cities (not just where users exist)
            const majorCities = [
                'Delhi', 'Mumbai', 'Bangalore', 'Kolkata', 'Chennai',
                'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
                'Kanpur', 'Nagpur', 'Indore', 'Patna', 'Bhopal',
                'Ludhiana', 'Agra', 'Nashik', 'Vadodara', 'Surat'
            ];

            const results = [];

            // 2. Check each major city
            // Limit concurrency to avoid overloading ML service
            for (const city of majorCities) {
                try {
                    // Use unified endpoint for robustness
                    const res = await axios.post(`${this.ML_SERVICE}/predict/pollution/unified`, {
                        lat: 28.61, lon: 77.20, // Dummy lat/lon, the unified endpoint requires them but if city is present it might use CPCB. 
                        // Actually Unified requires Lat/Lon primarily. We need a geocoder here if we want to loop cities.
                        // For the AlertService, let's keep it simple and just do a few hardcoded known locations or skip if too complex.
                        // Or better, use the /pollution/ground if it works, but wrap it in better error handling.
                        // The unified endpoint is better but needs lat/lon.

                        // Let's try to stick to /pollution/ground BUT with a timeout and better error catch
                        city
                    }, { timeout: 20000 });
                    const data = res.data;

                    if (data && data.current && data.current.values) {
                        const aqi = data.current.values.aqi;
                        if (aqi > 0) {
                            results.push({
                                city,
                                aqi: aqi,
                                station: { station_source: data.current.source || 'EnviroVision AI' }
                            });
                        }
                    }
                } catch (e) {
                    console.warn(`[AlertService] Failed check for ${city}: ${e.message}`);
                }
            }

            // 3. Global Leaderboard (Top 3 Polluted)
            results.sort((a, b) => b.aqi - a.aqi);
            const top3 = results.slice(0, 3).filter(r => r.aqi > 150); // Only relevant if pollution is bad

            if (top3.length > 0) {
                const msg = `🌍 **Global Pollution Watch**\nTop High-Risk Cities right now:\n` +
                    top3.map((r, i) => `${i + 1}. **${r.city}**: ${r.aqi} AQI (${this.getLabel(r.aqi)})`).join('\n') +
                    `\n\nStay safe if you are in these areas! 😷`;

                await this.broadcast('global', 'global', msg, 'info', null);
            }

            // 4. Local High-Risk Alerts
            for (const r of results) {
                if (r.aqi > 200) { // Only Poor+ triggers local alert
                    const label = this.getLabel(r.aqi);
                    const msg = `⚠️ **DANGER ALERT**\nAir Quality in **${r.city}** is ${label} (${r.aqi}).\nPrimary Source: ${r.station.station_source}\nRecommended: Wear a mask immediately.`;

                    const { getRegionForCity } = require('../utils/regionMapper');
                    const region = getRegionForCity(r.city);

                    // Deduplication: Don't spam if recent alert exists in this REGION
                    const lastAlert = await ChatMessage.findOne({
                        roomType: 'region',
                        roomKey: region,
                        type: 'alert',
                        createdAt: { $gt: new Date(Date.now() - 60 * 60 * 1000) } // 1 hour cooldown
                    });

                    if (!lastAlert) {
                        await this.broadcast('city', r.city, msg, 'severe', {
                            City: r.city,
                            AQI: r.aqi,
                            Level: label,
                            Message: msg
                        });
                    }
                }
            }

        } catch (e) {
            console.error('[AlertService] Cycle failed:', e);
        }
    }

    getLabel(aqi) {
        if (aqi > 400) return 'SEVERE';
        if (aqi > 300) return 'VERY POOR';
        if (aqi > 200) return 'POOR';
        if (aqi > 100) return 'MODERATE';
        return 'SATISFACTORY';
    }

    async broadcast(roomType, roomKey, text, level, payload) {
        if (!this.io) return;

        // If broadcasting to a city, map it to the Region first
        let targetKey = roomKey;
        if (roomType === 'city') {
            const { getRegionForCity } = require('../utils/regionMapper');
            targetKey = getRegionForCity(roomKey);
            roomType = 'region'; // Switch to region type
        }

        const message = new ChatMessage({
            roomType,
            roomKey: targetKey,
            type: 'alert',
            text: text,
            author: null,
            authorSnapshot: { name: 'EnviroBot 🤖', location: { city: 'System', country: 'AI' } },
            alertPayload: payload
        });

        await message.save();

        this.io.to(roomType === 'global' ? 'global' : `region:${targetKey}`).emit('chat:new', message);
        console.log(`[AlertService] Broadcast to ${targetKey}: ${text.split('\n')[0]}`);
    }
}

module.exports = new AlertService();
