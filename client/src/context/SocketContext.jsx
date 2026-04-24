import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({}); // { groupId: [{ userId, userName }] }
  const [unreadCounts, setUnreadCounts] = useState({}); // { groupId: count }

  useEffect(() => {
    if (user) {
      const newSocket = io('http://localhost:5000');
      
      newSocket.on('connect', () => {
        newSocket.emit('join', user._id);
      });

      newSocket.on('notification', (data) => {
        setNotifications(prev => [data, ...prev]);
      });

      // Online users tracking
      newSocket.on('onlineUsers', (users) => {
        setOnlineUsers(users);
      });

      // Typing indicators
      newSocket.on('user_typing', ({ groupId, userId, userName }) => {
        if (userId === user._id) return; // Don't show own typing
        setTypingUsers(prev => {
          const group = prev[groupId] || [];
          if (group.find(u => u.userId === userId)) return prev;
          return { ...prev, [groupId]: [...group, { userId, userName }] };
        });
      });

      newSocket.on('user_stopped_typing', ({ groupId, userId }) => {
        setTypingUsers(prev => {
          const group = (prev[groupId] || []).filter(u => u.userId !== userId);
          return { ...prev, [groupId]: group };
        });
      });

      setSocket(newSocket);

      return () => {
        newSocket.emit('leave', user._id);
        newSocket.disconnect();
      };
    }
  }, [user]);

  const clearNotifications = () => setNotifications([]);

  const isUserOnline = useCallback((userId) => {
    return onlineUsers.some(u => (u.userId || u) === userId);
  }, [onlineUsers]);

  const getLastSeen = useCallback((userId) => {
    const entry = onlineUsers.find(u => u.userId === userId);
    return entry?.lastSeen || null;
  }, [onlineUsers]);

  const emitTyping = useCallback((groupId, userName) => {
    if (socket) socket.emit('typing', { groupId, userName });
  }, [socket]);

  const emitStopTyping = useCallback((groupId) => {
    if (socket) socket.emit('stopTyping', { groupId });
  }, [socket]);

  const getTypingUsers = useCallback((groupId) => {
    return typingUsers[groupId] || [];
  }, [typingUsers]);

  const incrementUnread = useCallback((groupId) => {
    setUnreadCounts(prev => ({ ...prev, [groupId]: (prev[groupId] || 0) + 1 }));
  }, []);

  const clearUnread = useCallback((groupId) => {
    setUnreadCounts(prev => ({ ...prev, [groupId]: 0 }));
  }, []);

  return (
    <SocketContext.Provider value={{ 
      socket, notifications, clearNotifications,
      onlineUsers, isUserOnline, getLastSeen,
      emitTyping, emitStopTyping, getTypingUsers,
      unreadCounts, incrementUnread, clearUnread
    }}>
      {children}
    </SocketContext.Provider>
  );
};
