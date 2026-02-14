const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    type: {
        type: String,
        enum: ['plantation', 'cleanup', 'awareness', 'competition', 'other'],
        default: 'other'
    },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    location: {
        type: { type: String, default: 'Point' },
        coordinates: { type: [Number], required: true }, // [lon, lat]
        address: { type: String, required: true }
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' },
    impact: {
        treesPlanted: { type: Number, default: 0 },
        wasteCollected: { type: Number, default: 0 }, // in kg
        participantCount: { type: Number, default: 0 }
    },
    images: [String],
    createdAt: { type: Date, default: Date.now }
});

EventSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Event', EventSchema);
