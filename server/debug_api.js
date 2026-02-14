const axios = require('axios');
require('dotenv').config();

const key = process.env.OPENWEATHER_API_KEY;
const city = 'Nainital';

async function debug() {
    console.log(`Debugging for city: ${city}`);
    try {
        const geo = await axios.get(`http://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${key}`);
        console.log('Geo:', JSON.stringify(geo.data, null, 2));

        const { lat, lon } = geo.data[0];
        const pollution = await axios.get(`http://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${key}`);
        console.log('Pollution:', JSON.stringify(pollution.data, null, 2));

        const weather = await axios.get(`http://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}&units=metric`);
        console.log('Weather:', JSON.stringify(weather.data, null, 2));
    } catch (e) {
        console.error('Error:', e.message);
    }
}

debug();
