const Message = require('../models/Message');

module.exports = function(io) {
  // Track online users: userId -> { socketId, lastSeen }
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    console.log('Socket connected:', socket.id);

    // ─── User joins (personal room for notifications) ───
    socket.on('join', (userId) => {
      if (!userId) return;
      socket.userId = userId;
      socket.join(userId);
      onlineUsers.set(userId, { socketId: socket.id, lastSeen: new Date() });
      io.emit('onlineUsers', getOnlineUsersList());
      console.log(`User ${userId} online`);
    });

    // ─── User leaves ───
    socket.on('leave', (userId) => {
      if (!userId) return;
      socket.leave(userId);
      onlineUsers.set(userId, { socketId: null, lastSeen: new Date() });
      onlineUsers.delete(userId);
      io.emit('onlineUsers', getOnlineUsersList());
    });

    // ─── Join group room ───
    socket.on('joinGroup', (groupId) => {
      if (groupId) socket.join(`group_${groupId}`);
    });

    // ─── Leave group room ───
    socket.on('leaveGroup', (groupId) => {
      if (groupId) socket.leave(`group_${groupId}`);
    });

    // ─── Join community room ───
    socket.on('joinCommunity', (communityId) => {
      socket.join(`community:${communityId}`);
    });

    socket.on('leaveCommunity', (communityId) => {
      socket.leave(`community:${communityId}`);
    });

    // ─── Global Feed room ───
    socket.on('joinGlobalFeed', () => {
      socket.join('global_feed');
      console.log(`Socket ${socket.id} joined global_feed`);
    });

    socket.on('leaveGlobalFeed', () => {
      socket.leave('global_feed');
    });

    // ─── Typing indicators ───
    socket.on('typing', ({ groupId, userName }) => {
      socket.to(`group_${groupId}`).emit('user_typing', {
        groupId,
        userId: socket.userId,
        userName
      });
    });

    socket.on('stopTyping', ({ groupId }) => {
      socket.to(`group_${groupId}`).emit('user_stopped_typing', {
        groupId,
        userId: socket.userId
      });
    });

    // ─── Real-time message sending via socket ───
    socket.on('sendMessage', async (data) => {
      try {
        const { groupId, content, type = 'text', audioUrl, audioDuration, sharedTrack, imageUrl, replyTo } = data;
        if (!groupId || !socket.userId) return;

        const message = await Message.create({
          group: groupId,
          sender: socket.userId,
          content: content || '',
          type,
          audioUrl: audioUrl || '',
          audioDuration: audioDuration || 0,
          sharedTrack: sharedTrack || undefined,
          imageUrl: imageUrl || '',
          replyTo: replyTo || undefined,
          readBy: [socket.userId],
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

        // Emit to room
        io.to(`group_${groupId}`).emit('new_message', populated);

        // Also emit as legacy event for backward compatibility
        io.to(`group_${groupId}`).emit('new_group_message', populated);

        // Update delivery status for online members
        setTimeout(() => {
          Message.findByIdAndUpdate(message._id, { status: 'delivered' }).catch(() => {});
          io.to(`group_${groupId}`).emit('message_status', { messageId: message._id, status: 'delivered' });
        }, 500);

      } catch (error) {
        console.error('Socket sendMessage error:', error.message);
        socket.emit('message_error', { error: error.message });
      }
    });

    // ─── Mark messages as seen ───
    socket.on('markSeen', async ({ groupId }) => {
      if (!socket.userId || !groupId) return;
      try {
        await Message.updateMany(
          {
            group: groupId,
            sender: { $ne: socket.userId },
            readBy: { $ne: socket.userId }
          },
          {
            $addToSet: { readBy: socket.userId },
            $set: { status: 'seen' }
          }
        );
        io.to(`group_${groupId}`).emit('messages_read', {
          groupId,
          readBy: socket.userId
        });
      } catch (error) {
        console.error('markSeen error:', error.message);
      }
    });

    // ─── Delete message in real-time ───
    socket.on('deleteMessage', async ({ groupId, messageId, mode }) => {
      try {
        const message = await Message.findById(messageId);
        if (!message) return;

        if (mode === 'forEveryone' && message.sender.toString() === socket.userId) {
          message.deletedForEveryone = true;
          message.content = '';
          message.audioUrl = '';
          await message.save();
          io.to(`group_${groupId}`).emit('message_deleted', { messageId, groupId, mode: 'forEveryone' });
        } else {
          if (!message.deletedFor.includes(socket.userId)) {
            message.deletedFor.push(socket.userId);
            await message.save();
          }
          socket.emit('message_deleted', { messageId, groupId, mode: 'forMe' });
        }
      } catch (error) {
        console.error('deleteMessage error:', error.message);
      }
    });

    // ─── Disconnect ───
    socket.on('disconnect', () => {
      if (socket.userId) {
        onlineUsers.set(socket.userId, { socketId: null, lastSeen: new Date() });
        // Remove after keeping lastSeen for a bit
        setTimeout(() => {
          const entry = onlineUsers.get(socket.userId);
          if (entry && entry.socketId === null) {
            onlineUsers.delete(socket.userId);
          }
          io.emit('onlineUsers', getOnlineUsersList());
        }, 2000);
      }
      io.emit('onlineUsers', getOnlineUsersList());
      console.log('Socket disconnected:', socket.id);
    });
  });

  function getOnlineUsersList() {
    const list = [];
    for (const [userId, data] of onlineUsers.entries()) {
      if (data.socketId) {
        list.push({ userId, lastSeen: data.lastSeen });
      }
    }
    return list;
  }

  return io;
};
