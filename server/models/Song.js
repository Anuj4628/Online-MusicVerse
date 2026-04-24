const mongoose = require('mongoose');

const songSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  audioUrl: { type: String, required: true },
  coverImage: { type: String, default: '' },
  genre: { type: String, required: true },
  category: { type: String, enum: ['bollywood', 'hollywood', 'south indian', 'electronic', 'lo-fi'], default: 'bollywood' },
  mood: { type: String, default: '' },
  tags: [{ type: String }],
  duration: { type: Number, default: 0 },
  playCount: { type: Number, default: 0 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isPublic: { type: Boolean, default: true },
  description: { type: String, default: '' }
}, { timestamps: true });

// Add indexing for fast search
songSchema.index({ title: 'text', genre: 'text', tags: 'text', mood: 'text' });
// Add normal indexes
songSchema.index({ artist: 1 });
songSchema.index({ genre: 1 });
songSchema.index({ mood: 1 });

module.exports = mongoose.model('Song', songSchema);
