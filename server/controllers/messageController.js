const Message = require('../models/Message');
const MusicGroup = require('../models/MusicGroup');

/**
 * @desc    Get messages with cursor-based pagination
 * @route   GET /api/groups/:id/messages?before=<timestamp>&limit=50
 */
exports.getMessages = async (req, res) => {
  try {
    const { before, limit = 50 } = req.query;
    const groupId = req.params.id;

    const group = await MusicGroup.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.members.some(m => m.toString() === req.user._id.toString()) && !group.isPublic) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const query = { 
      group: groupId,
      deletedFor: { $ne: req.user._id }
    };
    if (before) query.createdAt = { $lt: new Date(before) };

    const messages = await Message.find(query)
      .populate('sender', 'name avatar')
      .populate({
        path: 'sharedTrack',
        populate: { path: 'artist', select: 'name avatar' }
      })
      .populate({
        path: 'replyTo',
        populate: { path: 'sender', select: 'name' }
      })
      .sort('-createdAt')
      .limit(parseInt(limit))
      .lean();

    // Replace content for deleted-for-everyone messages
    const processed = messages.map(msg => {
      if (msg.deletedForEveryone) {
        return { ...msg, content: '🚫 This message was deleted', type: 'system', audioUrl: '', imageUrl: '' };
      }
      return msg;
    });

    // Return in chronological order (oldest first)
    res.json({
      messages: processed.reverse(),
      hasMore: messages.length === parseInt(limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Send a message (REST fallback — socket is primary)
 * @route   POST /api/groups/:id/messages
 */
exports.sendMessage = async (req, res) => {
  try {
    const { content, type = 'text', audioUrl, audioDuration, sharedTrack, imageUrl, replyTo } = req.body;
    const groupId = req.params.id;

    const group = await MusicGroup.findById(groupId);
    if (!group || !group.members.some(m => m.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Must be a member to send messages' });
    }

    const message = await Message.create({
      group: groupId,
      sender: req.user._id,
      content: content || '',
      type,
      audioUrl: audioUrl || '',
      audioDuration: audioDuration || 0,
      sharedTrack: sharedTrack || undefined,
      imageUrl: imageUrl || '',
      replyTo: replyTo || undefined,
      readBy: [req.user._id],
      status: 'sent'
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name avatar')
      .populate({
        path: 'sharedTrack',
        populate: { path: 'artist', select: 'name avatar' }
      })
      .populate({
        path: 'replyTo',
        populate: { path: 'sender', select: 'name' }
      });

    // Emit via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`group_${groupId}`).emit('new_message', populated);
    }

    // Update group updatedAt to sort by recent activity
    group.updatedAt = new Date();
    await group.save();

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Delete a message
 * @route   DELETE /api/groups/:id/messages/:msgId?mode=forMe|forEveryone
 */
exports.deleteMessage = async (req, res) => {
  try {
    const { mode = 'forMe' } = req.query;
    const message = await Message.findById(req.params.msgId);
    if (!message) return res.status(404).json({ message: 'Message not found' });

    if (mode === 'forEveryone') {
      // Only sender can delete for everyone
      if (message.sender.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Only the sender can delete for everyone' });
      }
      message.deletedForEveryone = true;
      message.content = '';
      message.audioUrl = '';
      message.imageUrl = '';
      await message.save();

      const io = req.app.get('io');
      if (io) {
        io.to(`group_${req.params.id}`).emit('message_deleted', { 
          messageId: message._id, 
          groupId: req.params.id,
          mode: 'forEveryone' 
        });
      }
    } else {
      // Delete for me only
      if (!message.deletedFor.includes(req.user._id)) {
        message.deletedFor.push(req.user._id);
        await message.save();
      }
    }

    res.json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Pin/unpin a message (admin only)
 * @route   PUT /api/groups/:id/messages/:msgId/pin
 */
exports.togglePinMessage = async (req, res) => {
  try {
    const group = await MusicGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (!group.admins.some(a => a.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const message = await Message.findById(req.params.msgId);
    if (!message) return res.status(404).json({ message: 'Message not found' });

    message.isPinned = !message.isPinned;
    message.pinnedBy = message.isPinned ? req.user._id : null;
    message.pinnedAt = message.isPinned ? new Date() : null;
    await message.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`group_${req.params.id}`).emit('message_pinned', {
        messageId: message._id,
        isPinned: message.isPinned,
        groupId: req.params.id
      });
    }

    res.json({ isPinned: message.isPinned });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get pinned messages
 * @route   GET /api/groups/:id/messages/pinned
 */
exports.getPinnedMessages = async (req, res) => {
  try {
    const messages = await Message.find({ group: req.params.id, isPinned: true, deletedForEveryone: { $ne: true } })
      .populate('sender', 'name avatar')
      .populate('pinnedBy', 'name')
      .sort('-pinnedAt');
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Search messages in a group
 * @route   GET /api/groups/:id/messages/search?q=term
 */
exports.searchMessages = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) return res.json([]);

    const messages = await Message.find({
      group: req.params.id,
      content: { $regex: q, $options: 'i' },
      deletedForEveryone: { $ne: true },
      deletedFor: { $ne: req.user._id },
      isSystem: false
    })
    .populate('sender', 'name avatar')
    .sort('-createdAt')
    .limit(50);

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Mark messages as read
 * @route   POST /api/groups/:id/messages/read
 */
exports.markAsRead = async (req, res) => {
  try {
    const result = await Message.updateMany(
      {
        group: req.params.id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id }
      },
      {
        $addToSet: { readBy: req.user._id },
        $set: { status: 'seen' }
      }
    );

    // Notify senders that messages were seen
    const io = req.app.get('io');
    if (io) {
      io.to(`group_${req.params.id}`).emit('messages_read', {
        groupId: req.params.id,
        readBy: req.user._id
      });
    }

    res.json({ marked: result.modifiedCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
