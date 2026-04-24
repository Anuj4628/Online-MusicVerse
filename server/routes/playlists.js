const router = require('express').Router();
const Playlist = require('../models/Playlist');
const { auth } = require('../middleware/auth');

// Create playlist
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, isPublic, isCollaborative } = req.body;
    const playlist = await Playlist.create({
      name, description, isPublic, isCollaborative, owner: req.user._id
    });
    res.status(201).json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user's playlists
router.get('/my', auth, async (req, res) => {
  try {
    const playlists = await Playlist.find({
      $or: [{ owner: req.user._id }, { collaborators: req.user._id }]
    }).populate('owner', 'name avatar').populate('tracks').sort('-updatedAt');
    res.json(playlists);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get public playlists
router.get('/', async (req, res) => {
  try {
    const playlists = await Playlist.find({ isPublic: true })
      .populate('owner', 'name avatar')
      .sort('-updatedAt')
      .limit(30);
    res.json(playlists);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single playlist
router.get('/:id', async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id)
      .populate('owner', 'name avatar')
      .populate({ path: 'tracks', populate: { path: 'artist', select: 'name avatar' } })
      .populate('collaborators', 'name avatar');
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update playlist
router.put('/:id', auth, async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    const canEdit = playlist.owner.toString() === req.user._id.toString() ||
      playlist.collaborators.some(c => c.toString() === req.user._id.toString());
    if (!canEdit) return res.status(403).json({ message: 'Not authorized' });

    const { name, description, isPublic, isCollaborative } = req.body;
    if (name) playlist.name = name;
    if (description !== undefined) playlist.description = description;
    if (isPublic !== undefined) playlist.isPublic = isPublic;
    if (isCollaborative !== undefined) playlist.isCollaborative = isCollaborative;
    await playlist.save();
    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add track to playlist
router.post('/:id/tracks', auth, async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    const canEdit = playlist.owner.toString() === req.user._id.toString() ||
      (playlist.isCollaborative && playlist.collaborators.some(c => c.toString() === req.user._id.toString()));
    if (!canEdit) return res.status(403).json({ message: 'Not authorized' });

    if (!playlist.tracks.includes(req.body.trackId)) {
      playlist.tracks.push(req.body.trackId);
      await playlist.save();
    }
    await playlist.populate({ path: 'tracks', populate: { path: 'artist', select: 'name avatar' } });
    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Remove track from playlist
router.delete('/:id/tracks/:trackId', auth, async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    playlist.tracks.pull(req.params.trackId);
    await playlist.save();
    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reorder tracks in playlist
router.put('/:id/reorder', auth, async (req, res) => {
  try {
    const { tracks } = req.body; // Array of track IDs in new order
    const playlist = await Playlist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    playlist.tracks = tracks;
    await playlist.save();
    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add collaborator
router.post('/:id/collaborators', auth, async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    if (playlist.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only owner can add collaborators' });
    }
    if (!playlist.collaborators.includes(req.body.userId)) {
      playlist.collaborators.push(req.body.userId);
      playlist.isCollaborative = true;
      await playlist.save();
    }
    res.json(playlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete playlist
router.delete('/:id', auth, async (req, res) => {
  try {
    const playlist = await Playlist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found' });
    if (playlist.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await playlist.deleteOne();
    res.json({ message: 'Playlist removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
