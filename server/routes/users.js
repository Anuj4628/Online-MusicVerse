const router = require('express').Router();
const User = require('../models/User');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, bio, location, musicInterests, avatar } = req.body;
    const user = await User.findById(req.user._id);
    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (location !== undefined) user.location = location;
    if (musicInterests) user.musicInterests = musicInterests;
    if (avatar) user.avatar = avatar;
    await user.save();
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload avatar
router.post('/avatar', auth, uploadImage.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const user = await User.findByIdAndUpdate(req.user._id, { avatar: req.file.path }, { new: true });
    res.json({ avatar: user.avatar });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user profile
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers', 'name avatar')
      .populate('following', 'name avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Follow / Unfollow
router.post('/:id/follow', auth, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ message: 'User not found' });

    const isFollowing = targetUser.followers.includes(req.user._id);
    if (isFollowing) {
      targetUser.followers.pull(req.user._id);
      await User.findByIdAndUpdate(req.user._id, { $pull: { following: req.params.id } });
    } else {
      targetUser.followers.push(req.user._id);
      await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: req.params.id } });
      // Create notification
      await Notification.create({
        recipient: req.params.id, sender: req.user._id,
        type: 'follow', message: `${req.user.name} started following you`,
        reference: req.user._id, referenceModel: 'User'
      });
      // Emit socket event
      const io = req.app.get('io');
      if (io) io.to(req.params.id).emit('notification', { type: 'follow', from: req.user.name });
    }
    await targetUser.save();
    res.json({ following: !isFollowing });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users (for discovery)
router.get('/', auth, async (req, res) => {
  try {
    const { role, search, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;
    if (search) query.name = { $regex: search, $options: 'i' };
    const users = await User.find(query).select('-password').limit(parseInt(limit)).sort('-createdAt');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
