import { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import api from '../../api/axios';
import { X, Crown, Shield, UserMinus, Pin, Search, LogOut, Pencil, Check } from 'lucide-react';

const GroupInfoPanel = ({ group, onClose, onGroupUpdate }) => {
  const { user } = useContext(AuthContext);
  const { isUserOnline } = useContext(SocketContext);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(group?.name || '');
  const [editDesc, setEditDesc] = useState(group?.description || '');
  const [saving, setSaving] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [showPinned, setShowPinned] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const isAdmin = group?.admins?.some(a => (a._id || a) === user?._id);
  const isCreator = (group?.creator?._id || group?.creator) === user?._id;

  // ─── Save group edits ───
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/groups/${group._id}`, { name: editName, description: editDesc });
      onGroupUpdate?.(res.data);
      setEditing(false);
    } catch (err) {
      console.error('Update error:', err);
    } finally {
      setSaving(false);
    }
  };

  // ─── Load pinned messages ───
  const loadPinned = async () => {
    try {
      const res = await api.get(`/groups/${group._id}/messages/pinned`);
      setPinnedMessages(res.data);
      setShowPinned(true);
    } catch (err) {
      console.error(err);
    }
  };

  // ─── Search messages ───
  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (!q.trim()) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const res = await api.get(`/groups/${group._id}/messages/search?q=${encodeURIComponent(q)}`);
      setSearchResults(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  // ─── Remove member ───
  const handleRemoveMember = async (memberId) => {
    try {
      await api.delete(`/groups/${group._id}/members/${memberId}`);
      onGroupUpdate?.({ ...group, members: group.members.filter(m => (m._id || m) !== memberId) });
    } catch (err) {
      console.error(err);
    }
  };

  // ─── Leave group ───
  const handleLeave = async () => {
    setLeaving(true);
    try {
      await api.post(`/groups/${group._id}/leave`);
      onClose();
      onGroupUpdate?.(null);
    } catch (err) {
      console.error(err);
    } finally {
      setLeaving(false);
    }
  };

  if (!group) return null;

  return (
    <div className="w-[340px] flex-shrink-0 bg-dark-200 border-l border-white/5 flex flex-col h-full animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-dark-200">
        <h3 className="text-white font-bold">Group Info</h3>
        <button onClick={onClose} className="text-light-200/50 hover:text-white transition-colors p-1">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Group Avatar & Name */}
        <div className="p-6 flex flex-col items-center text-center border-b border-white/5">
          <img
            src={group.coverImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(group.name)}&background=b026ff&color=fff&size=96`}
            alt={group.name}
            className="w-24 h-24 rounded-full object-cover border-2 border-primary/30 mb-4 shadow-neon"
          />
          {editing ? (
            <div className="w-full space-y-2">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input-field text-sm text-center"
              />
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Description"
                className="input-field text-sm text-center resize-none"
                rows={2}
              />
              <div className="flex gap-2 justify-center">
                <button onClick={handleSave} disabled={saving} className="btn-primary text-xs py-1.5 px-4 flex items-center gap-1">
                  <Check size={12} /> {saving ? 'Saving...' : 'Save'}
                </button>
                <button onClick={() => setEditing(false)} className="text-xs text-light-200/50 hover:text-white transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white">{group.name}</h2>
                {isAdmin && (
                  <button onClick={() => { setEditing(true); setEditName(group.name); setEditDesc(group.description || ''); }} className="text-light-200/30 hover:text-primary transition-colors">
                    <Pencil size={14} />
                  </button>
                )}
              </div>
              {group.description && (
                <p className="text-sm text-light-200/50 mt-1 max-w-[240px]">{group.description}</p>
              )}
              <span className="text-xs text-light-200/30 mt-2">
                Created by {group.creator?.name || 'Unknown'} • {group.isPublic ? 'Public' : 'Private'}
              </span>
            </>
          )}
        </div>

        {/* Quick Actions */}
        <div className="p-3 border-b border-white/5 flex gap-2">
          <button
            onClick={loadPinned}
            className="flex-1 flex items-center justify-center gap-2 text-xs font-bold text-light-200/60 hover:text-amber-400 bg-dark-300/50 hover:bg-dark-300 py-2.5 rounded-lg transition-colors"
          >
            <Pin size={13} /> Pinned
          </button>
        </div>

        {/* Search messages */}
        <div className="p-3 border-b border-white/5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-light-200/40" />
            <input
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-dark-300 border border-white/5 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-primary/50 placeholder:text-light-200/30 transition-colors"
            />
          </div>
          {searchResults.length > 0 && (
            <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
              {searchResults.map(msg => (
                <div key={msg._id} className="bg-dark-300/50 rounded-lg p-2.5 border border-white/5">
                  <p className="text-[11px] font-bold text-primary/70">{msg.sender?.name}</p>
                  <p className="text-xs text-light-200/60 truncate">{msg.content}</p>
                  <p className="text-[10px] text-light-200/30 mt-0.5">{new Date(msg.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
          {searchQuery && !searching && searchResults.length === 0 && (
            <p className="text-[11px] text-light-200/30 text-center mt-2">No messages found</p>
          )}
        </div>

        {/* Pinned messages overlay */}
        {showPinned && (
          <div className="p-3 border-b border-white/5">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1"><Pin size={12} /> Pinned Messages</h4>
              <button onClick={() => setShowPinned(false)} className="text-light-200/30 hover:text-white"><X size={14} /></button>
            </div>
            {pinnedMessages.length === 0 ? (
              <p className="text-[11px] text-light-200/30 text-center py-2">No pinned messages</p>
            ) : (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {pinnedMessages.map(msg => (
                  <div key={msg._id} className="bg-dark-300/50 rounded-lg p-2.5 border border-amber-500/10">
                    <p className="text-[11px] font-bold text-primary/70">{msg.sender?.name}</p>
                    <p className="text-xs text-light-200/60">{msg.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Members list */}
        <div className="p-3">
          <h4 className="text-xs font-bold text-light-200/40 uppercase tracking-wider mb-3 px-1">
            Members ({group.members?.length || 0})
          </h4>
          <div className="space-y-1">
            {(group.members || []).map(member => {
              const memberId = member._id || member;
              const memberName = member.name || 'Unknown';
              const memberAvatar = member.avatar;
              const isMemberAdmin = group.admins?.some(a => (a._id || a) === memberId);
              const isMemberCreator = (group.creator?._id || group.creator) === memberId;
              const online = isUserOnline(memberId);

              return (
                <div key={memberId} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-dark-300/50 transition-colors group">
                  <div className="relative">
                    <img
                      src={memberAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(memberName)}&background=b026ff&color=fff&size=32`}
                      alt={memberName}
                      className="w-8 h-8 rounded-full object-cover border border-white/10"
                    />
                    {online && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-dark-200"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">
                        {memberName}{memberId === user?._id ? ' (You)' : ''}
                      </span>
                      {isMemberCreator && <Crown size={12} className="text-amber-400 flex-shrink-0" />}
                      {isMemberAdmin && !isMemberCreator && <Shield size={12} className="text-primary flex-shrink-0" />}
                    </div>
                    <span className={`text-[10px] ${online ? 'text-green-400' : 'text-light-200/30'}`}>
                      {online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  {/* Remove button (admin only, can't remove self or creator) */}
                  {isAdmin && memberId !== user?._id && !isMemberCreator && (
                    <button
                      onClick={() => handleRemoveMember(memberId)}
                      className="opacity-0 group-hover:opacity-100 text-red-400/50 hover:text-red-400 transition-all p-1"
                      title="Remove member"
                    >
                      <UserMinus size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Leave Group */}
      <div className="p-3 border-t border-white/5">
        <button
          onClick={handleLeave}
          disabled={leaving}
          className="w-full flex items-center justify-center gap-2 text-red-400 hover:bg-red-500/10 py-2.5 rounded-lg transition-colors text-sm font-bold disabled:opacity-50"
        >
          <LogOut size={16} /> {leaving ? 'Leaving...' : 'Leave Group'}
        </button>
      </div>
    </div>
  );
};

export default GroupInfoPanel;
