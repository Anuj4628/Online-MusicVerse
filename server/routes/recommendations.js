const router = require('express').Router();
const Track = require('../models/Track');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

// Get personalized recommendations (requires auth)
router.get('/for-you', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('likedTracks');
    
    // Default fallback if no history/likes
    let genres = ['bollywood', 'pop', 'lofi']; 
    
    if (user.topGenres && user.topGenres.length > 0) {
      genres = user.topGenres;
    } else if (user.musicInterests && user.musicInterests.length > 0) {
      genres = user.musicInterests;
    }

    const recommendations = await Track.find({
      isPublic: true,
      $or: [
        { genre: { $in: genres.map(g => new RegExp(g, 'i')) } },
        { tags: { $in: genres.map(g => new RegExp(g, 'i')) } },
        { mood: { $in: genres.map(g => new RegExp(g, 'i')) } }
      ]
    })
    .populate('artist', 'name avatar')
    .sort('-playCount') // Prefer popular tracks in these genres
    .limit(20);

    // If still empty, return some random popular tracks
    if (recommendations.length === 0) {
        const fallback = await Track.find({ isPublic: true }).sort('-playCount').limit(15).populate('artist', 'name avatar');
        return res.json(fallback);
    }

    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get trending tracks (doesn't require auth)
router.get('/trending', async (req, res) => {
  try {
    const trending = await Track.find({ isPublic: true })
      .populate('artist', 'name avatar')
      .sort('-playCount')
      .limit(20);
    res.json(trending);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get recently played (requires auth)
router.get('/recent', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'listeningHistory.track',
        populate: { path: 'artist', select: 'name avatar' }
      });

    if (!user || !user.listeningHistory) {
      return res.json([]);
    }

    // Sort by playedAt descending, get last 20 unique tracks
    const history = [...user.listeningHistory].sort((a, b) => b.playedAt - a.playedAt);
    const uniqueTracks = [];
    const seen = new Set();
    
    for (const item of history) {
        if (item.track && !seen.has(item.track._id.toString())) {
            seen.add(item.track._id.toString());
            uniqueTracks.push(item.track);
        }
    }

    res.json(uniqueTracks.slice(0, 20));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
