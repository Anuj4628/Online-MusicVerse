const router = require('express').Router();
const Community = require('../models/Community');
const { auth } = require('../middleware/auth');

// Create community
router.post('/', auth, async (req, res) => {
  try {
    const { name, description, genre, isPublic } = req.body;
    const community = await Community.create({
      name, description, genre, isPublic,
      creator: req.user._id,
      members: [req.user._id],
      admins: [req.user._id]
    });
    res.status(201).json(community);
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Community name already exists' });
    res.status(500).json({ message: error.message });
  }
});

// Get all communities
router.get('/', async (req, res) => {
  try {
    const { genre, search, limit = 20 } = req.query;
    const query = {};
    if (genre) query.genre = genre;
    if (search) query.name = { $regex: search, $options: 'i' };
    const communities = await Community.find(query)
      .populate('creator', 'name avatar')
      .sort('-createdAt')
      .limit(parseInt(limit));
    res.json(communities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single community
router.get('/:id', async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('creator', 'name avatar')
      .populate('members', 'name avatar')
      .populate('admins', 'name avatar');
    if (!community) return res.status(404).json({ message: 'Community not found' });
    res.json(community);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Join / Leave community
router.post('/:id/join', auth, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });

    const isMember = community.members.includes(req.user._id);
    if (isMember) {
      community.members.pull(req.user._id);
      community.admins.pull(req.user._id);
    } else {
      community.members.push(req.user._id);
    }
    await community.save();
    res.json({ joined: !isMember, membersCount: community.members.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update community
router.put('/:id', auth, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });
    if (!community.admins.includes(req.user._id)) {
      return res.status(403).json({ message: 'Admin access required' });
    }
    const { name, description, genre, coverImage } = req.body;
    if (name) community.name = name;
    if (description !== undefined) community.description = description;
    if (genre) community.genre = genre;
    if (coverImage) community.coverImage = coverImage;
    await community.save();
    res.json(community);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete community
router.delete('/:id', auth, async (req, res) => {
  try {
    const community = await Community.findById(req.params.id);
    if (!community) return res.status(404).json({ message: 'Community not found' });
    if (community.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await community.deleteOne();
    res.json({ message: 'Community removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
