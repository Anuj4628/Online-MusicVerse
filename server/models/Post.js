const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community' },
  content: { type: String, required: true },
  trackRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Track' },
  imageUrl: { type: String, default: '' },
  audioUrl: { type: String, default: '' },
  isVoicePost: { type: Boolean, default: false },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  shares: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
