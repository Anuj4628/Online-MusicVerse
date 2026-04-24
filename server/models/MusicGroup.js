const mongoose = require('mongoose');

const musicGroupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isPublic: { type: Boolean, default: true }
}, { timestamps: true });

// Index for search
musicGroupSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('MusicGroup', musicGroupSchema);
