const router = require('express').Router();
const Track = require('../models/Track');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { auth, artistAuth } = require('../middleware/auth');
const { checkSubscription } = require('../middleware/checkSubscription');
const { uploadAudio, uploadImage } = require('../middleware/upload');

// Upload track
router.post('/', auth, uploadAudio.single('audio'), async (req, res) => {
  try {
    const { title, genre, mood, tags, description, isPublic } = req.body;
    const track = await Track.create({
      title, genre, mood, description,
      tags: tags ? tags.split(',').map(t => t.trim()) : [],
      artist: req.user._id,
      audioUrl: req.file ? req.file.path : req.body.audioUrl || '',
      coverUrl: req.body.coverUrl || '',
      isPublic: isPublic !== 'false'
    });
    await track.populate('artist', 'name avatar');
    res.status(201).json(track);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all tracks (with filters)
router.get('/', async (req, res) => {
  try {
    const { genre, mood, sort = '-createdAt', limit = 30, page = 1 } = req.query;
    const query = { isPublic: true };
    if (genre) {
      // Map UI genre names to flexible regex patterns for broader matching
      const genreMap = {
        'Bollywood': 'bollywood|indian|hindi',
        'Hollywood': 'hollywood|english|pop|rock',
        'South Indian': 'south indian|tamil|telugu|kannada|malayalam',
        'Lo-Fi': 'lo-fi|lofi|chill',
        'Hip Hop': 'hip hop|hip-hop|rap',
        'Electronic': 'electronic|edm|dance',
        'Pop': 'pop',
        'Rock': 'rock',
      };
      const pattern = genreMap[genre] || genre;
      query.$or = [
        { genre: { $regex: pattern, $options: 'i' } },
        { mood: { $regex: pattern, $options: 'i' } },
        { tags: { $elemMatch: { $regex: pattern, $options: 'i' } } }
      ];
      delete query.genre; // remove if set
    }
    if (mood) query.mood = { $regex: mood, $options: 'i' };

    const tracks = await Track.find(query)
      .populate('artist', 'name avatar')
      .sort(sort)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Track.countDocuments(query);
    res.json({ tracks, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get trending tracks
router.get('/trending', async (req, res) => {
  try {
    const tracks = await Track.find({ isPublic: true })
      .populate('artist', 'name avatar')
      .sort('-playCount')
      .limit(20);
    res.json(tracks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get recommended tracks
router.get('/recommended', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    // Simple recommendation: tracks from genres in user's interests + liked genres
    const likedTracks = await Track.find({ _id: { $in: user.likedTracks } });
    const likedGenres = [...new Set(likedTracks.map(t => t.genre))];
    const genres = [...new Set([...user.musicInterests, ...likedGenres])];

    let recommended;
    if (genres.length > 0) {
      recommended = await Track.find({
        isPublic: true,
        genre: { $in: genres },
        _id: { $nin: user.likedTracks },
        artist: { $ne: user._id }
      }).populate('artist', 'name avatar').sort('-playCount').limit(20);
    }
    if (!recommended || recommended.length < 5) {
      // Fallback to popular tracks
      recommended = await Track.find({ isPublic: true, artist: { $ne: user._id } })
        .populate('artist', 'name avatar').sort('-playCount').limit(20);
    }
    res.json(recommended);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single track
router.get('/:id', async (req, res) => {
  try {
    const track = await Track.findById(req.params.id).populate('artist', 'name avatar bio');
    if (!track) return res.status(404).json({ message: 'Track not found' });
    res.json(track);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Like / Unlike track
router.put('/:id/like', auth, async (req, res) => {
  try {
    const track = await Track.findById(req.params.id);
    if (!track) return res.status(404).json({ message: 'Track not found' });

    const isLiked = track.likes.includes(req.user._id);
    if (isLiked) {
      track.likes.pull(req.user._id);
      await User.findByIdAndUpdate(req.user._id, { $pull: { likedTracks: track._id } });
    } else {
      track.likes.push(req.user._id);
      await User.findByIdAndUpdate(req.user._id, { $addToSet: { likedTracks: track._id } });
      if (track.artist.toString() !== req.user._id.toString()) {
        await Notification.create({
          recipient: track.artist, sender: req.user._id,
          type: 'like', message: `${req.user.name} liked your track "${track.title}"`,
          reference: track._id, referenceModel: 'Track'
        });
        const io = req.app.get('io');
        if (io) io.to(track.artist.toString()).emit('notification', { type: 'like', from: req.user.name, track: track.title });
      }
    }
    await track.save();
    res.json({ liked: !isLiked, likesCount: track.likes.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Play track (increment count + add to history + subscription check)
router.post('/:id/play', auth, checkSubscription, async (req, res) => {
  try {
    await Track.findByIdAndUpdate(req.params.id, { $inc: { playCount: 1 } });
    await User.findByIdAndUpdate(req.user._id, {
      $push: { listeningHistory: { $each: [{ track: req.params.id }], $slice: -200 } }
    });
    res.json({ 
      success: true,
      previewOnly: req.userPlan === 'free',
      maxDuration: req.userPlan === 'free' ? 30 : null,
      plan: req.userPlan
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete track
router.delete('/:id', auth, async (req, res) => {
  try {
    const track = await Track.findById(req.params.id);
    if (!track) return res.status(404).json({ message: 'Track not found' });
    if (track.artist.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await track.deleteOne();
    res.json({ message: 'Track removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get tracks by artist
router.get('/artist/:artistId', async (req, res) => {
  try {
    const tracks = await Track.find({ artist: req.params.artistId, isPublic: true })
      .populate('artist', 'name avatar')
      .sort('-createdAt');
    res.json(tracks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
