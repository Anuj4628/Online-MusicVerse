const router = require('express').Router();
const User = require('../models/User');
const Track = require('../models/Track');
const Post = require('../models/Post');
const Community = require('../models/Community');
const Podcast = require('../models/Podcast');
const { adminAuth } = require('../middleware/auth');

// Get all users (admin)
router.get('/users', adminAuth, async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;
    if (search) query.name = { $regex: search, $options: 'i' };
    const users = await User.find(query).select('-password')
      .sort('-createdAt')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    const total = await User.countDocuments(query);
    res.json({ users, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user role (admin)
router.put('/users/:id/role', adminAuth, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true })
      .select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete user (admin)
router.delete('/users/:id', adminAuth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Track.deleteMany({ artist: req.params.id });
    await Post.deleteMany({ author: req.params.id });
    res.json({ message: 'User and related content removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get platform stats (admin)
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const [userCount, trackCount, communityCount, podcastCount] = await Promise.all([
      User.countDocuments(),
      Track.countDocuments(),
      Community.countDocuments(),
      Podcast.countDocuments()
    ]);
    const roleCounts = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);
    res.json({ userCount, trackCount, communityCount, podcastCount, roleCounts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete track (admin)
router.delete('/tracks/:id', adminAuth, async (req, res) => {
  try {
    await Track.findByIdAndDelete(req.params.id);
    res.json({ message: 'Track removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete community (admin)
router.delete('/communities/:id', adminAuth, async (req, res) => {
  try {
    await Community.findByIdAndDelete(req.params.id);
    res.json({ message: 'Community removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
