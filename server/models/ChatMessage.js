const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema({
  roomType: { type: String, enum: ['global', 'city', 'region'], required: true, index: true },
  roomKey: { type: String, required: true, index: true }, // 'global' or city name/slug
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  authorSnapshot: {
    name: String,
    location: {
      city: String,
      country: String
    }
  },
  text: { type: String },
  media: [
    {
      url: { type: String, required: true },
      type: { type: String, enum: ['image', 'video'], required: true }
    }
  ],
  type: { type: String, enum: ['user', 'system', 'alert'], default: 'user', index: true },
  alertPayload: {
    City: String,
    AQI: Number,
    Level: String, // 'POOR', 'SEVERE', etc.
    Message: String
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ChatMessage', ChatMessageSchema);


