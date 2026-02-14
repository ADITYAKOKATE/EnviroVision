const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: { type: String, default: '' },
  media: [{
    url: { type: String },
    type: { type: String, enum: ['image', 'video', 'link'], default: 'image' }
  }],
  scope: { type: String, enum: ['global', 'city'], default: 'global', index: true },
  targetCity: { type: String, default: '', index: true },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
  commentsCount: { type: Number, default: 0 },
  visibility: { type: String, enum: ['public', 'followers'], default: 'public' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Post', PostSchema);


