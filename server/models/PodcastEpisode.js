const mongoose = require('mongoose');

const podcastEpisodeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  podcast: { type: mongoose.Schema.Types.ObjectId, ref: 'Podcast', required: true },
  audioUrl: { type: String, required: true },
  description: { type: String, default: '' },
  duration: { type: Number, default: 0 },
  episodeNumber: { type: Number, required: true },
  playCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('PodcastEpisode', podcastEpisodeSchema);
