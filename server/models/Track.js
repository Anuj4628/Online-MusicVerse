const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  audioUrl: { type: String, required: true },
  coverUrl: { type: String, default: '' },
  genre: { type: String, required: true },
  mood: { type: String, default: '' },
  tags: [{ type: String }],
  duration: { type: Number, default: 0 },
  playCount: { type: Number, default: 0 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isPublic: { type: Boolean, default: true },
  description: { type: String, default: '' }
}, { timestamps: true });

trackSchema.index({ title: 'text', genre: 'text', tags: 'text', mood: 'text' });

module.exports = mongoose.model('Track', trackSchema);
