const mongoose = require('mongoose');

const PredictionSchema = new mongoose.Schema({
    location: {
        type: { type: String, default: 'Point' },
        coordinates: { type: [Number], required: true } // [lon, lat]
    },
    timestamp: { type: Date, default: Date.now, index: true },
    pollutant: { type: String, required: true }, // 'PM2.5', 'PM10', 'NO2'
    value: { type: Number, required: true },
    confidence: { type: Number },
    source: { type: String, enum: ['satellite', 'ground', 'hybrid', 'mock'], default: 'hybrid' },
    metadata: {
        aod: Number,
        weather: Object,
        modelVersion: String
    }
});

PredictionSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Prediction', PredictionSchema);
