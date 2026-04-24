const router = require('express').Router();
const Track = require('../models/Track');
const User = require('../models/User');
const Playlist = require('../models/Playlist');
const { auth } = require('../middleware/auth');

// Artist dashboard
router.get('/artist', auth, async (req, res) => {
  try {
    const tracks = await Track.find({ artist: req.user._id });
    const totalPlays = tracks.reduce((sum, t) => sum + t.playCount, 0);
    const totalLikes = tracks.reduce((sum, t) => sum + t.likes.length, 0);
    const user = await User.findById(req.user._id);

    // Genre distribution
    const genreMap = {};
    tracks.forEach(t => { genreMap[t.genre] = (genreMap[t.genre] || 0) + t.playCount; });

    // Top tracks
    const topTracks = [...tracks].sort((a, b) => b.playCount - a.playCount).slice(0, 10).map(t => ({
      _id: t._id, title: t.title, playCount: t.playCount, likes: t.likes.length
    }));

    // Monthly trend (simplified - group by month)
    const monthlyPlays = {};
    tracks.forEach(t => {
      const month = t.createdAt.toISOString().slice(0, 7);
      monthlyPlays[month] = (monthlyPlays[month] || 0) + t.playCount;
    });

    res.json({
      totalTracks: tracks.length,
      totalPlays,
      totalLikes,
      totalFollowers: user.followers.length,
      genreDistribution: genreMap,
      topTracks,
      monthlyPlays,
      recentTracks: tracks.slice(-5).reverse()
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Company dashboard
router.get('/company', auth, async (req, res) => {
  try {
    // Discover top artists
    const topArtists = await User.aggregate([
      { $match: { role: 'artist' } },
      { $project: { name: 1, avatar: 1, bio: 1, followersCount: { $size: '$followers' } } },
      { $sort: { followersCount: -1 } },
      { $limit: 20 }
    ]);

    // Trending tracks
    const trendingTracks = await Track.find({ isPublic: true })
      .populate('artist', 'name avatar')
      .sort('-playCount')
      .limit(20);

    // Genre trends
    const genreTrends = await Track.aggregate([
      { $match: { isPublic: true } },
      { $group: { _id: '$genre', totalPlays: { $sum: '$playCount' }, trackCount: { $sum: 1 } } },
      { $sort: { totalPlays: -1 } },
      { $limit: 10 }
    ]);

    // New artists (last 30d)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const newArtists = await User.find({ role: 'artist', createdAt: { $gte: thirtyDaysAgo } })
      .select('name avatar bio createdAt')
      .sort('-createdAt')
      .limit(10);

    res.json({ topArtists, trendingTracks, genreTrends, newArtists });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
