const mongoose = require('mongoose');

const collaborationSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  skillsNeeded: [{ type: String }],
  genre: { type: String, default: '' },
  status: { type: String, enum: ['open', 'in-progress', 'closed'], default: 'open' },
  applicants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: { type: String, default: '' },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    appliedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Collaboration', collaborationSchema);
