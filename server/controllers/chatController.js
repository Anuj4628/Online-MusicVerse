const MusicGroup = require('../models/MusicGroup');
const Message = require('../models/Message');

/**
 * @desc    Create a new group
 * @route   POST /api/groups
 */
exports.createGroup = async (req, res) => {
  try {
    const { name, description, coverImage, isPublic } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Group name is required' });

    const exists = await MusicGroup.findOne({ name: name.trim() });
    if (exists) return res.status(400).json({ message: 'Group name already taken' });

    const group = await MusicGroup.create({
      name: name.trim(),
      description: description || '',
      coverImage: coverImage || '',
      creator: req.user._id,
      admins: [req.user._id],
      members: [req.user._id],
      isPublic: isPublic !== false
    });

    const populated = await MusicGroup.findById(group._id)
      .populate('creator', 'name avatar')
      .populate('members', 'name avatar')
      .populate('admins', 'name avatar');

    // System message
    await Message.create({
      group: group._id,
      sender: req.user._id,
      content: 'created this group',
      type: 'system',
      isSystem: true
    });

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get all groups (public + user's) with last message & unread count
 * @route   GET /api/groups
 */
exports.getGroups = async (req, res) => {
  try {
    const groups = await MusicGroup.find({
      $or: [
        { isPublic: true },
        { members: req.user._id }
      ]
    })
    .populate('creator', 'name avatar')
    .populate('members', 'name avatar')
    .populate('admins', 'name avatar')
    .sort('-updatedAt')
    .lean();

    // Attach last message and unread count for each group
    const enriched = await Promise.all(groups.map(async (group) => {
      const lastMessage = await Message.findOne({ 
        group: group._id, 
        deletedForEveryone: { $ne: true } 
      })
      .populate('sender', 'name')
      .sort('-createdAt')
      .lean();

      const unreadCount = await Message.countDocuments({
        group: group._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
        deletedFor: { $ne: req.user._id },
        deletedForEveryone: { $ne: true },
        isSystem: false
      });

      return { ...group, lastMessage, unreadCount };
    }));

    // Sort by last message time
    enriched.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt || a.createdAt;
      const bTime = b.lastMessage?.createdAt || b.createdAt;
      return new Date(bTime) - new Date(aTime);
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get single group details
 * @route   GET /api/groups/:id
 */
exports.getGroupById = async (req, res) => {
  try {
    const group = await MusicGroup.findById(req.params.id)
      .populate('members', 'name avatar')
      .populate('admins', 'name avatar')
      .populate('creator', 'name avatar');

    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!group.isPublic && !group.members.some(m => m._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not a member of this private group' });
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Join group
 * @route   POST /api/groups/:id/join
 */
exports.joinGroup = async (req, res) => {
  try {
    const group = await MusicGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    if (group.members.some(m => m.toString() === req.user._id.toString())) {
      return res.status(400).json({ message: 'Already a member' });
    }

    group.members.push(req.user._id);
    await group.save();

    await Message.create({
      group: group._id,
      sender: req.user._id,
      content: 'joined the group',
      type: 'system',
      isSystem: true
    });

    const io = req.app.get('io');
    if (io) io.to(`group_${group._id}`).emit('member_joined', { groupId: group._id, user: { _id: req.user._id, name: req.user.name, avatar: req.user.avatar } });

    const populated = await MusicGroup.findById(group._id)
      .populate('members', 'name avatar')
      .populate('admins', 'name avatar');

    res.json({ message: 'Joined successfully', group: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Leave group
 * @route   POST /api/groups/:id/leave
 */
exports.leaveGroup = async (req, res) => {
  try {
    const group = await MusicGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    group.members = group.members.filter(m => m.toString() !== req.user._id.toString());
    group.admins = group.admins.filter(a => a.toString() !== req.user._id.toString());
    await group.save();

    await Message.create({
      group: group._id,
      sender: req.user._id,
      content: 'left the group',
      type: 'system',
      isSystem: true
    });

    const io = req.app.get('io');
    if (io) io.to(`group_${group._id}`).emit('member_left', { groupId: group._id, userId: req.user._id });

    res.json({ message: 'Left successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Add member (admin only)
 * @route   POST /api/groups/:id/members
 */
exports.addMember = async (req, res) => {
  try {
    const { userId } = req.body;
    const group = await MusicGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!group.admins.some(a => a.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    if (group.members.some(m => m.toString() === userId)) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    group.members.push(userId);
    await group.save();

    res.json({ message: 'Member added' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Remove member (admin only)
 * @route   DELETE /api/groups/:id/members/:userId
 */
exports.removeMember = async (req, res) => {
  try {
    const group = await MusicGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!group.admins.some(a => a.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    if (req.params.userId === group.creator.toString()) {
      return res.status(400).json({ message: 'Cannot remove the group creator' });
    }

    group.members = group.members.filter(m => m.toString() !== req.params.userId);
    group.admins = group.admins.filter(a => a.toString() !== req.params.userId);
    await group.save();

    res.json({ message: 'Member removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Update group info (admin only)
 * @route   PUT /api/groups/:id
 */
exports.updateGroup = async (req, res) => {
  try {
    const group = await MusicGroup.findById(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    if (!group.admins.some(a => a.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { name, description, coverImage, isPublic } = req.body;
    if (name) group.name = name.trim();
    if (description !== undefined) group.description = description;
    if (coverImage !== undefined) group.coverImage = coverImage;
    if (isPublic !== undefined) group.isPublic = isPublic;
    await group.save();

    const populated = await MusicGroup.findById(group._id)
      .populate('members', 'name avatar')
      .populate('admins', 'name avatar');

    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
