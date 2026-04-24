import { useState, useContext } from 'react';
import { Search, Plus, X, Users as UsersIcon } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import api from '../../api/axios';

const ChatSidebar = ({ groups, activeGroup, onSelectGroup, onGroupCreated }) => {
  const { user } = useContext(AuthContext);
  const { isUserOnline, unreadCounts } = useContext(SocketContext);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '', description: '', isPublic: true });
  const [creating, setCreating] = useState(false);

  const filtered = groups.filter(g =>
    g.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newGroup.name.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/groups', newGroup);
      onGroupCreated(res.data);
      setNewGroup({ name: '', description: '', isPublic: true });
      setShowCreate(false);
    } catch (err) {
      console.error('Error creating group:', err);
    } finally {
      setCreating(false);
    }
  };

  const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getLastMessagePreview = (msg) => {
    if (!msg) return 'No messages yet';
    if (msg.isSystem) return `${msg.sender?.name || 'User'} ${msg.content}`;
    if (msg.deletedForEveryone) return '🚫 Message deleted';
    const prefix = msg.sender?._id === user?._id ? 'You: ' : `${msg.sender?.name || ''}: `;
    if (msg.type === 'audio') return `${prefix}🎤 Voice message`;
    if (msg.type === 'song') return `${prefix}🎵 Shared a track`;
    if (msg.type === 'image') return `${prefix}📷 Image`;
    const text = msg.content || '';
    return `${prefix}${text.length > 35 ? text.slice(0, 35) + '…' : text}`;
  };

  const onlineMemberCount = (group) => {
    return (group.members || []).filter(m => isUserOnline(m._id || m)).length;
  };

  return (
    <div className="w-full md:w-[360px] flex-shrink-0 bg-dark-200 border-r border-white/5 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/5 bg-dark-200">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <UsersIcon size={22} className="text-primary" /> Chats
          </h2>
          <button 
            onClick={() => setShowCreate(!showCreate)}
            className="bg-primary/20 text-primary p-2 rounded-lg hover:bg-primary hover:text-white transition-all"
          >
            {showCreate ? <X size={18} /> : <Plus size={18} />}
          </button>
        </div>
        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-light-200/50" />
          <input
            type="text"
            placeholder="Search groups..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-dark-300 border border-white/5 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50 placeholder:text-light-200/40 transition-colors"
          />
        </div>
      </div>

      {/* Create Group Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="p-4 border-b border-white/5 bg-dark-300/50 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <input
            type="text"
            placeholder="Group name *"
            value={newGroup.name}
            onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
            className="input-field text-sm"
            required
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newGroup.description}
            onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
            className="input-field text-sm"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-light-200 cursor-pointer">
              <input
                type="checkbox"
                checked={newGroup.isPublic}
                onChange={(e) => setNewGroup({ ...newGroup, isPublic: e.target.checked })}
                className="accent-primary"
              />
              Public group
            </label>
            <button 
              type="submit" 
              disabled={creating} 
              className="btn-primary text-sm py-2 px-4 disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      )}

      {/* Group List */}
      <div className="flex-1 overflow-y-auto">
        {filtered.map(group => {
          const isActive = activeGroup?._id === group._id;
          const unread = unreadCounts[group._id] || group.unreadCount || 0;
          const online = onlineMemberCount(group);
          const isMember = (group.members || []).some(m => (m._id || m) === user?._id);

          return (
            <div
              key={group._id}
              onClick={() => onSelectGroup(group)}
              className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-all duration-200 border-l-[3px] ${
                isActive
                  ? 'bg-primary/10 border-l-primary'
                  : 'border-l-transparent hover:bg-dark-300/60'
              }`}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <img
                  src={group.coverImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name)}&background=b026ff&color=fff&size=48`}
                  alt={group.name}
                  className="w-12 h-12 rounded-full object-cover border border-white/10"
                />
                {online > 0 && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-dark-200"></div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className={`font-bold text-sm truncate ${isActive ? 'text-white' : 'text-light-100'}`}>
                    {group.name}
                  </h3>
                  <span className="text-[10px] text-light-200/50 flex-shrink-0 ml-2">
                    {formatTime(group.lastMessage?.createdAt || group.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="text-xs text-light-200/60 truncate pr-2">
                    {getLastMessagePreview(group.lastMessage)}
                  </p>
                  {unread > 0 && (
                    <span className="flex-shrink-0 bg-primary text-white text-[10px] font-black min-w-[20px] h-5 flex items-center justify-center rounded-full px-1.5 shadow-neon">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </div>
                {!isMember && (
                  <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Not joined</span>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="p-8 text-center text-light-200/50 text-sm">
            {searchTerm ? 'No groups match your search' : 'No groups yet. Create one!'}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatSidebar;
