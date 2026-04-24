import { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import api from '../../api/axios';
import { Users as UsersIcon, Info, Pin, LogOut, LogIn } from 'lucide-react';

const ChatWindow = ({ group, onOpenInfo, onGroupUpdate }) => {
  const { user } = useContext(AuthContext);
  const { socket, getTypingUsers, isUserOnline, clearUnread, incrementUnread } = useContext(SocketContext);

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [joining, setJoining] = useState(false);

  const isMember = group?.members?.some(m => (m._id || m) === user?._id);
  const isAdmin = group?.admins?.some(a => (a._id || a) === user?._id);
  const typingUsers = getTypingUsers(group?._id);

  // ─── Fetch initial messages ───
  useEffect(() => {
    if (!group) return;
    setLoading(true);
    setMessages([]);
    setHasMore(false);

    api.get(`/groups/${group._id}/messages?limit=50`)
      .then(res => {
        setMessages(res.data.messages || res.data);
        setHasMore(res.data.hasMore || false);
      })
      .catch(console.error)
      .finally(() => setLoading(false));

    // Mark as read
    if (isMember) {
      api.post(`/groups/${group._id}/messages/read`).catch(() => {});
      clearUnread(group._id);
    }
  }, [group?._id]);

  // ─── Socket listeners ───
  useEffect(() => {
    if (!socket || !group) return;

    socket.emit('joinGroup', group._id);

    const handleNewMessage = (msg) => {
      if (msg.group !== group._id && msg.group?._id !== group._id) return;
      setMessages(prev => {
        // Prevent duplicates
        if (prev.some(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      // Mark as read if we're viewing this group
      if (isMember) {
        socket.emit('markSeen', { groupId: group._id });
      }
    };

    const handleMessageDeleted = ({ messageId, mode }) => {
      if (mode === 'forEveryone') {
        setMessages(prev => prev.map(m => 
          m._id === messageId ? { ...m, deletedForEveryone: true, content: '🚫 This message was deleted' } : m
        ));
      } else {
        setMessages(prev => prev.filter(m => m._id !== messageId));
      }
    };

    const handleMessagePinned = ({ messageId, isPinned }) => {
      setMessages(prev => prev.map(m => 
        m._id === messageId ? { ...m, isPinned } : m
      ));
    };

    const handleMessageStatus = ({ messageId, status }) => {
      setMessages(prev => prev.map(m => 
        m._id === messageId ? { ...m, status } : m
      ));
    };

    const handleMessagesRead = ({ groupId, readBy }) => {
      if (groupId !== group._id) return;
      setMessages(prev => prev.map(m => {
        if (m.sender?._id === user?._id && m.status !== 'seen') {
          return { ...m, status: 'seen' };
        }
        return m;
      }));
    };

    socket.on('new_message', handleNewMessage);
    socket.on('new_group_message', handleNewMessage);
    socket.on('message_deleted', handleMessageDeleted);
    socket.on('message_pinned', handleMessagePinned);
    socket.on('message_status', handleMessageStatus);
    socket.on('messages_read', handleMessagesRead);

    return () => {
      socket.emit('leaveGroup', group._id);
      socket.off('new_message', handleNewMessage);
      socket.off('new_group_message', handleNewMessage);
      socket.off('message_deleted', handleMessageDeleted);
      socket.off('message_pinned', handleMessagePinned);
      socket.off('message_status', handleMessageStatus);
      socket.off('messages_read', handleMessagesRead);
    };
  }, [socket, group?._id, isMember]);

  // ─── Load older messages (pagination) ───
  const loadMore = useCallback(async () => {
    if (!hasMore || !messages.length) return;
    const oldest = messages[0];
    try {
      const res = await api.get(`/groups/${group._id}/messages?before=${oldest.createdAt}&limit=50`);
      const older = res.data.messages || res.data;
      setHasMore(res.data.hasMore || false);
      setMessages(prev => [...older, ...prev]);
    } catch (err) {
      console.error(err);
    }
  }, [hasMore, messages, group?._id]);

  // ─── Send message ───
  const handleSend = useCallback((data) => {
    if (!socket || !group) return;
    socket.emit('sendMessage', {
      groupId: group._id,
      ...data
    });
  }, [socket, group?._id]);

  // ─── Delete message ───
  const handleDelete = useCallback((messageId, mode) => {
    if (!socket) return;
    socket.emit('deleteMessage', { groupId: group._id, messageId, mode });
    if (mode === 'forMe') {
      setMessages(prev => prev.filter(m => m._id !== messageId));
    }
  }, [socket, group?._id]);

  // ─── Pin message ───
  const handlePin = useCallback(async (message) => {
    try {
      await api.put(`/groups/${group._id}/messages/${message._id}/pin`);
    } catch (err) {
      console.error('Pin error:', err);
    }
  }, [group?._id]);

  // ─── Join group ───
  const handleJoin = async () => {
    setJoining(true);
    try {
      const res = await api.post(`/groups/${group._id}/join`);
      onGroupUpdate?.(res.data.group);
    } catch (err) {
      console.error('Join error:', err);
    } finally {
      setJoining(false);
    }
  };

  const onlineCount = (group?.members || []).filter(m => isUserOnline(m._id || m)).length;

  if (!group) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-dark-100 text-light-200 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')]">
        <div className="w-24 h-24 rounded-full bg-dark-300/50 flex items-center justify-center mb-6">
          <UsersIcon size={48} className="text-dark-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">MusicVerse Chat</h2>
        <p className="text-light-200/50 text-sm max-w-sm text-center">Select a group from the sidebar to start chatting with fellow music lovers</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-dark-100 relative bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')]">
      {/* Chat Header */}
      <div className="px-5 py-3.5 bg-dark-200/90 backdrop-blur-md border-b border-white/5 flex items-center gap-3 z-10 shadow-lg">
        <div className="relative">
          <img
            src={group.coverImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name)}&background=b026ff&color=fff&size=40`}
            alt={group.name}
            className="w-10 h-10 rounded-full object-cover border border-white/10"
          />
          {onlineCount > 0 && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-dark-200"></div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-white font-bold text-sm truncate">{group.name}</h2>
          {typingUsers.length > 0 ? (
            <p className="text-[11px] text-green-400 animate-pulse">
              {typingUsers.map(u => u.userName).filter(Boolean).join(', ') || 'Someone'} is typing...
            </p>
          ) : (
            <span className="text-[11px] text-light-200/50">
              {group.members?.length || 0} members{onlineCount > 0 ? ` • ${onlineCount} online` : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenInfo}
            className="p-2 rounded-lg text-light-200/50 hover:text-white hover:bg-dark-300 transition-colors"
            title="Group info"
          >
            <Info size={20} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <MessageList
        messages={messages}
        loading={loading}
        hasMore={hasMore}
        onLoadMore={loadMore}
        onReply={(msg) => setReplyTo(msg)}
        onPin={handlePin}
        onDelete={handleDelete}
        isAdmin={isAdmin}
      />

      {/* Join prompt for non-members */}
      {!isMember ? (
        <div className="p-4 bg-dark-200/90 backdrop-blur-md border-t border-white/5 flex items-center justify-center gap-3">
          <p className="text-sm text-light-200/60">Join this group to send messages</p>
          <button
            onClick={handleJoin}
            disabled={joining}
            className="btn-primary text-sm py-2 px-5 flex items-center gap-2 disabled:opacity-50"
          >
            <LogIn size={16} /> {joining ? 'Joining...' : 'Join Group'}
          </button>
        </div>
      ) : (
        <MessageInput
          groupId={group._id}
          onSend={handleSend}
          replyTo={replyTo}
          onClearReply={() => setReplyTo(null)}
        />
      )}
    </div>
  );
};

export default ChatWindow;
