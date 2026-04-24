const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'User already exists' });

    const user = await User.create({ name, email, password, role: role || 'user' });
    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, avatar: user.avatar,
      subscription: user.subscription || { plan: 'free', expiryDate: null },
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, avatar: user.avatar,
      subscription: user.subscription || { plan: 'free', expiryDate: null },
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Google Login
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const { sub, name, email, picture } = ticket.getPayload();

    let user = await User.findOne({ $or: [{ googleId: sub }, { email }] });
    if (!user) {
      user = await User.create({ name, email, googleId: sub, avatar: picture });
    } else if (!user.googleId) {
      user.googleId = sub;
      if (!user.avatar) user.avatar = picture;
      await user.save();
    }

    res.json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, avatar: user.avatar,
      subscription: user.subscription || { plan: 'free', expiryDate: null },
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: 'Google authentication failed' });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
