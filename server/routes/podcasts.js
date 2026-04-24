const router = require('express').Router();
const Podcast = require('../models/Podcast');
const PodcastEpisode = require('../models/PodcastEpisode');
const { auth } = require('../middleware/auth');
const { uploadAudio } = require('../middleware/upload');

// Create podcast series
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, category, coverUrl } = req.body;
    const podcast = await Podcast.create({
      title, description, category, coverUrl, host: req.user._id
    });
    await podcast.populate('host', 'name avatar');
    res.status(201).json(podcast);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all podcasts
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    const query = {};
    if (category) query.category = category;
    if (search) query.title = { $regex: search, $options: 'i' };
    const podcasts = await Podcast.find(query)
      .populate('host', 'name avatar')
      .sort('-createdAt');
    res.json(podcasts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single podcast with episodes
router.get('/:id', async (req, res) => {
  try {
    const podcast = await Podcast.findById(req.params.id).populate('host', 'name avatar');
    if (!podcast) return res.status(404).json({ message: 'Podcast not found' });
    const episodes = await PodcastEpisode.find({ podcast: req.params.id }).sort('episodeNumber');
    res.json({ ...podcast.toObject(), episodes });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add episode
router.post('/:id/episodes', auth, uploadAudio.single('audio'), async (req, res) => {
  try {
    const podcast = await Podcast.findById(req.params.id);
    if (!podcast) return res.status(404).json({ message: 'Podcast not found' });
    if (podcast.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const episodeCount = await PodcastEpisode.countDocuments({ podcast: req.params.id });
    const episode = await PodcastEpisode.create({
      title: req.body.title,
      podcast: req.params.id,
      audioUrl: req.file ? req.file.path : req.body.audioUrl || '',
      description: req.body.description,
      duration: req.body.duration || 0,
      episodeNumber: req.body.episodeNumber || episodeCount + 1
    });
    res.status(201).json(episode);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Follow / Unfollow podcast
router.post('/:id/follow', auth, async (req, res) => {
  try {
    const podcast = await Podcast.findById(req.params.id);
    if (!podcast) return res.status(404).json({ message: 'Podcast not found' });
    const isFollowing = podcast.followers.includes(req.user._id);
    if (isFollowing) {
      podcast.followers.pull(req.user._id);
    } else {
      podcast.followers.push(req.user._id);
    }
    await podcast.save();
    res.json({ following: !isFollowing, followersCount: podcast.followers.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete podcast
router.delete('/:id', auth, async (req, res) => {
  try {
    const podcast = await Podcast.findById(req.params.id);
    if (!podcast) return res.status(404).json({ message: 'Podcast not found' });
    if (podcast.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await PodcastEpisode.deleteMany({ podcast: podcast._id });
    await podcast.deleteOne();
    res.json({ message: 'Podcast removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
