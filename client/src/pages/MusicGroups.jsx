import { useState, useEffect, useContext, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import ChatSidebar from '../components/chat/ChatSidebar';
import ChatWindow from '../components/chat/ChatWindow';
import GroupInfoPanel from '../components/chat/GroupInfoPanel';
import api from '../api/axios';

const MusicGroups = () => {
  const { user } = useContext(AuthContext);
  const { socket, incrementUnread } = useContext(SocketContext);

  const [groups, setGroups] = useState([]);
  const [activeGroup, setActiveGroup] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const [loading, setLoading] = useState(true);

  // ─── Fetch groups ───
  const fetchGroups = useCallback(async () => {
    try {
      const res = await api.get('/groups');
      setGroups(res.data);
    } catch (err) {
      console.error('Error fetching groups:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // ─── Listen for new messages to update sidebar (unread + last message) ───
  useEffect(() => {
    if (!socket) return;

    // Join all groups the user is a member of for notifications
    groups.forEach(g => {
      const isMember = (g.members || []).some(m => (m._id || m) === user?._id);
      if (isMember) socket.emit('joinGroup', g._id);
    });

    const handleNewMessage = (msg) => {
      const msgGroupId = msg.group?._id || msg.group;
      
      // Update last message in sidebar
      setGroups(prev => prev.map(g => {
        if (g._id === msgGroupId) {
          return { ...g, lastMessage: msg };
        }
        return g;
      }).sort((a, b) => {
        const at = a.lastMessage?.createdAt || a.createdAt;
        const bt = b.lastMessage?.createdAt || b.createdAt;
        return new Date(bt) - new Date(at);
      }));

      // Increment unread if not the active group and not sent by current user
      if (msgGroupId !== activeGroup?._id && msg.sender?._id !== user?._id) {
        incrementUnread(msgGroupId);
      }
    };

    socket.on('new_message', handleNewMessage);
    socket.on('new_group_message', handleNewMessage);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('new_group_message', handleNewMessage);
    };
  }, [socket, groups.length, activeGroup?._id, user?._id, incrementUnread]);

  // ─── Select group ───
  const handleSelectGroup = useCallback((group) => {
    setActiveGroup(group);
    setShowInfo(false);
  }, []);

  // ─── Group created callback ───
  const handleGroupCreated = useCallback((group) => {
    setGroups(prev => [group, ...prev]);
    setActiveGroup(group);
  }, []);

  // ─── Group update callback ───
  const handleGroupUpdate = useCallback((updatedGroup) => {
    if (!updatedGroup) {
      // User left — deselect and refresh
      setActiveGroup(null);
      setShowInfo(false);
      fetchGroups();
      return;
    }
    setGroups(prev => prev.map(g => g._id === updatedGroup._id ? { ...g, ...updatedGroup } : g));
    setActiveGroup(prev => prev?._id === updatedGroup._id ? { ...prev, ...updatedGroup } : prev);
  }, [fetchGroups]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] w-full bg-dark-100 rounded-xl overflow-hidden shadow-2xl border border-white/5">
      {/* Sidebar */}
      <ChatSidebar 
        groups={groups}
        activeGroup={activeGroup}
        onSelectGroup={handleSelectGroup}
        onGroupCreated={handleGroupCreated}
      />
      
      {/* Chat Window */}
      <ChatWindow
        group={activeGroup}
        onOpenInfo={() => setShowInfo(!showInfo)}
        onGroupUpdate={handleGroupUpdate}
      />
      
      {/* Group Info Panel */}
      {showInfo && activeGroup && (
        <GroupInfoPanel
          group={activeGroup}
          onClose={() => setShowInfo(false)}
          onGroupUpdate={handleGroupUpdate}
        />
      )}
    </div>
  );
};

export default MusicGroups;
