const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'MusicGroup', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, default: '' },
  type: { 
    type: String, 
    enum: ['text', 'audio', 'song', 'image', 'system'], 
    default: 'text' 
  },
  // Audio voice message (base64 data URI)
  audioUrl: { type: String, default: '' },
  audioDuration: { type: Number, default: 0 },
  // Shared track from platform
  sharedTrack: { type: mongoose.Schema.Types.ObjectId, ref: 'Track' },
  // Image attachment
  imageUrl: { type: String, default: '' },
  // Reply to another message
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  // Message delivery status
  status: { 
    type: String, 
    enum: ['sent', 'delivered', 'seen'], 
    default: 'sent' 
  },
  // Users who have read this message
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // Pinned message
  isPinned: { type: Boolean, default: false },
  pinnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  pinnedAt: { type: Date, default: null },
  // Soft delete
  deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  deletedForEveryone: { type: Boolean, default: false },
  // System message flag
  isSystem: { type: Boolean, default: false }
}, { timestamps: true });

// Indexes for efficient queries
messageSchema.index({ group: 1, createdAt: -1 });
messageSchema.index({ group: 1, isPinned: 1 });
messageSchema.index({ content: 'text' });

module.exports = mongoose.model('Message', messageSchema);
