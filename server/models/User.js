const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  passwordHash: { type: String, required: true },
  phone: { type: String, default: '', trim: true },
  role: { type: String, enum: ['user', 'org', 'admin'], default: 'user', index: true },
  location: {
    city: { type: String, default: '' },
    region: { type: String, default: '' }, // e.g. "Mumbai MMR"
    country: { type: String, default: '' },
    lat: { type: Number },
    lon: { type: Number }
  },
  // Social graph
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);


