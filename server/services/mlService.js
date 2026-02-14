const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

class MLService {
    // Pollution prediction removed (replaced by OpenWeather)


    async detectFlood(imageUrl) {
        try {
            const response = await axios.post(`${ML_SERVICE_URL}/predict/flood`, null, {
                params: { image_url: imageUrl }
            });
            return response.data;
        } catch (error) {
            console.error('ML Service Error (Flood):', error.message);
            return { is_flooded: false, error: true };
        }
    }

    async verifyNews(title, content, source) {
        try {
            const response = await axios.post(`${ML_SERVICE_URL}/verify/news`, {
                title, content, source
            });
            return response.data;
        } catch (error) {
            console.error('ML Service Error (News):', error.message);
            return { status: 'Unverified', score: 0, error: true };
        }
    }
}

module.exports = new MLService();
