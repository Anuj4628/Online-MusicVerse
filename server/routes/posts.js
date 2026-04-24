const router = require('express').Router();
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');
const { uploadAudio } = require('../middleware/upload');

// Create post
router.post('/', auth, async (req, res) => {
  try {
    const { content, community, trackRef, imageUrl } = req.body;
    const post = await Post.create({
      content, community, trackRef, imageUrl, author: req.user._id
    });
    await post.populate('author', 'name avatar');
    if (trackRef) await post.populate('trackRef');
    
    // Broadcast real-time feed update
    const io = req.app.get('io');
    if (io && !community) {
      io.to('global_feed').emit('new_post', post);
    }
    
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create Voice Post
router.post('/voice', auth, uploadAudio.single('audio'), async (req, res) => {
  try {
    const { content, community, isVoicePost } = req.body;
    if (!req.file && isVoicePost) {
      return res.status(400).json({ message: 'No audio file uploaded for voice post' });
    }
    
    const post = await Post.create({
      content: content || 'Shared a voice note',
      community,
      audioUrl: req.file ? req.file.path : '',
      isVoicePost: Boolean(isVoicePost),
      author: req.user._id
    });
    
    await post.populate('author', 'name avatar');
    
    // Broadcast real-time feed update
    const io = req.app.get('io');
    if (io && !community) {
      io.to('global_feed').emit('new_post', post);
    }
    
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get posts (feed or community)
router.get('/', async (req, res) => {
  try {
    const { community, limit = 10, page = 1 } = req.query; // Default limit down to 10 for pagination
    const query = community ? { community } : {};
    
    const limitInt = Math.min(parseInt(limit) || 10, 50);
    const pageInt = Math.max(parseInt(page) || 1, 1);

    const posts = await Post.find(query)
      .populate('author', 'name avatar')
      .populate({ path: 'trackRef', populate: { path: 'artist', select: 'name avatar' } })
      .sort('-createdAt')
      .limit(limitInt)
      .skip((pageInt - 1) * limitInt);
      
    const total = await Post.countDocuments(query);
    
    res.json({ 
      posts, 
      total,
      page: pageInt,
      pages: Math.ceil(total / limitInt)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Like / Unlike post
router.post('/:id/like', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const isLiked = post.likes.includes(req.user._id);
    if (isLiked) {
      post.likes.pull(req.user._id);
    } else {
      post.likes.push(req.user._id);
      if (post.author.toString() !== req.user._id.toString()) {
        await Notification.create({
          recipient: post.author, sender: req.user._id,
          type: 'like', message: `${req.user.name} liked your post`,
          reference: post._id, referenceModel: 'Post'
        });
        const io = req.app.get('io');
        if (io) io.to(post.author.toString()).emit('notification', { type: 'like', from: req.user.name });
      }
    }
    await post.save();
    
    // Broadcast real-time feed update for counts
    const io = req.app.get('io');
    if (io && !post.community) {
      io.to('global_feed').emit('post_liked', { postId: post._id, likesCount: post.likes.length });
    }

    res.json({ liked: !isLiked, likesCount: post.likes.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Share post
router.post('/:id/share', auth, async (req, res) => {
  try {
    const post = await Post.findByIdAndUpdate(req.params.id, { $inc: { shares: 1 } }, { new: true });
    
    const io = req.app.get('io');
    if (io && !post.community) {
      io.to('global_feed').emit('post_shared', { postId: post._id, sharesCount: post.shares });
    }

    res.json({ shares: post.shares });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add comment
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = await Comment.create({
      content: req.body.content, post: req.params.id, author: req.user._id
    });
    await comment.populate('author', 'name avatar');

    if (post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author, sender: req.user._id,
        type: 'comment', message: `${req.user.name} commented on your post`,
        reference: post._id, referenceModel: 'Post'
      });
      const io = req.app.get('io');
      if (io) io.to(post.author.toString()).emit('notification', { type: 'comment', from: req.user.name });
    }
    
    // Broadcast real-time comment update
    const io = req.app.get('io');
    if (io && !post.community) {
      io.to('global_feed').emit('new_comment', { postId: post._id, comment });
    }

    res.status(201).json(comment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get comments for a post
router.get('/:id/comments', async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .populate('author', 'name avatar')
      .sort('-createdAt');
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete post
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await Comment.deleteMany({ post: post._id });
    await post.deleteOne();
    
    // Broadcast delete event
    const io = req.app.get('io');
    if (io && !post.community) {
      io.to('global_feed').emit('post_deleted', { postId: post._id });
    }

    res.json({ message: 'Post removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
