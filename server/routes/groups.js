const router = require('express').Router();
const { auth } = require('../middleware/auth');
const {
  createGroup, getGroups, getGroupById,
  joinGroup, leaveGroup, addMember, removeMember, updateGroup
} = require('../controllers/chatController');
const {
  getMessages, sendMessage, deleteMessage,
  togglePinMessage, getPinnedMessages, searchMessages, markAsRead
} = require('../controllers/messageController');

// ─── Group routes ───
router.post('/', auth, createGroup);
router.get('/', auth, getGroups);
router.get('/:id', auth, getGroupById);
router.put('/:id', auth, updateGroup);
router.post('/:id/join', auth, joinGroup);
router.post('/:id/leave', auth, leaveGroup);
router.post('/:id/members', auth, addMember);
router.delete('/:id/members/:userId', auth, removeMember);

// ─── Message routes ───
// Note: pinned and search routes must come BEFORE /:msgId routes
router.get('/:id/messages/pinned', auth, getPinnedMessages);
router.get('/:id/messages/search', auth, searchMessages);
router.post('/:id/messages/read', auth, markAsRead);
router.get('/:id/messages', auth, getMessages);
router.post('/:id/messages', auth, sendMessage);
router.delete('/:id/messages/:msgId', auth, deleteMessage);
router.put('/:id/messages/:msgId/pin', auth, togglePinMessage);

module.exports = router;
