import { useContext, useState, useRef } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { PlayerContext } from '../../context/PlayerContext';
import { Check, CheckCheck, Play, Pause, CornerUpLeft, Pin, Trash2, MoreVertical } from 'lucide-react';

const MessageBubble = ({ message, isOwn, onReply, onPin, onDelete, isAdmin }) => {
  const { user } = useContext(AuthContext);
  const { currentTrack, isPlaying, playTrack, togglePlay } = useContext(PlayerContext);
  const [showMenu, setShowMenu] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef(null);

  if (message.isSystem || message.type === 'system') {
    return (
      <div className="flex justify-center my-2">
        <span className="text-[11px] bg-dark-300/80 text-light-200/60 px-4 py-1.5 rounded-full border border-white/5">
          {message.sender?.name || 'User'} {message.content}
        </span>
      </div>
    );
  }

  if (message.deletedForEveryone) {
    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} my-1`}>
        <div className="max-w-[70%] rounded-2xl px-4 py-2.5 bg-dark-300/30 border border-white/5 italic text-light-200/40 text-sm">
          🚫 This message was deleted
        </div>
      </div>
    );
  }

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const toggleAudioPlay = () => {
    if (!audioRef.current) return;
    if (audioPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setAudioPlaying(!audioPlaying);
  };

  const handleTrackPlay = () => {
    if (!message.sharedTrack) return;
    const track = message.sharedTrack;
    if (currentTrack?._id === track._id) {
      togglePlay();
    } else {
      playTrack(track);
    }
  };

  const StatusIcon = () => {
    if (!isOwn) return null;
    if (message.status === 'seen') return <CheckCheck size={14} className="text-secondary" />;
    if (message.status === 'delivered') return <CheckCheck size={14} className="text-light-200/40" />;
    return <Check size={14} className="text-light-200/40" />;
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} my-1 group/msg relative`}>
      <div className={`flex gap-2 max-w-[75%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar (others only) */}
        {!isOwn && (
          <img
            src={message.sender?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(message.sender?.name || 'U')}&background=b026ff&color=fff&size=32`}
            alt=""
            className="w-8 h-8 rounded-full object-cover flex-shrink-0 mt-auto border border-white/10"
          />
        )}

        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
          {/* Sender name */}
          {!isOwn && (
            <span className="text-[11px] font-bold text-primary/80 ml-1 mb-0.5">{message.sender?.name}</span>
          )}

          {/* Pin indicator */}
          {message.isPinned && (
            <span className="text-[10px] text-amber-400 flex items-center gap-1 mb-0.5 ml-1">
              <Pin size={10} /> Pinned
            </span>
          )}

          {/* Reply preview */}
          {message.replyTo && (
            <div className={`text-[11px] px-3 py-1.5 rounded-lg mb-1 border-l-2 border-primary/50 max-w-full truncate ${
              isOwn ? 'bg-white/10 text-white/70' : 'bg-dark-400/50 text-light-200/60'
            }`}>
              <span className="font-bold text-primary/70">{message.replyTo.sender?.name}</span>
              <span className="ml-1">{message.replyTo.content?.slice(0, 50) || '🎤 Voice'}</span>
            </div>
          )}

          {/* Bubble */}
          <div className={`relative rounded-2xl shadow-md ${
            isOwn
              ? 'bg-gradient-to-br from-primary/90 to-purple-600/90 text-white rounded-br-md'
              : 'bg-dark-300 text-light-100 rounded-bl-md border border-white/5'
          }`}>
            {/* Voice message */}
            {message.type === 'audio' && message.audioUrl && (
              <div className="flex items-center gap-3 px-4 py-3 min-w-[200px]">
                <button onClick={toggleAudioPlay} className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isOwn ? 'bg-white/20 hover:bg-white/30' : 'bg-primary/20 hover:bg-primary/30'
                } transition-colors`}>
                  {audioPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                </button>
                {/* Waveform placeholder */}
                <div className="flex-1 flex items-center gap-[2px] h-8">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-1 rounded-full ${isOwn ? 'bg-white/40' : 'bg-primary/40'}`}
                      style={{ height: `${Math.random() * 24 + 8}px` }}
                    ></div>
                  ))}
                </div>
                <span className="text-[10px] opacity-60 flex-shrink-0">
                  {message.audioDuration ? `${Math.floor(message.audioDuration / 60)}:${String(Math.floor(message.audioDuration % 60)).padStart(2, '0')}` : '0:00'}
                </span>
                <audio ref={audioRef} src={message.audioUrl} onEnded={() => setAudioPlaying(false)} className="hidden" />
              </div>
            )}

            {/* Shared track */}
            {message.type === 'song' && message.sharedTrack && (
              <div className={`flex items-center gap-3 p-3 min-w-[240px] ${message.content ? 'border-b border-white/10' : ''}`}>
                <img
                  src={message.sharedTrack.coverUrl || message.sharedTrack.coverImage || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=60'}
                  alt=""
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">{message.sharedTrack.title}</p>
                  <p className="text-[11px] opacity-60 truncate">{message.sharedTrack.artist?.name || 'Unknown'}</p>
                </div>
                <button onClick={handleTrackPlay} className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isOwn ? 'bg-white/20 hover:bg-white/30' : 'bg-secondary/20 hover:bg-secondary/30'
                } transition-colors`}>
                  {currentTrack?._id === message.sharedTrack._id && isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                </button>
              </div>
            )}

            {/* Text content */}
            {message.content && message.type !== 'system' && (
              <p className="px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
            )}

            {/* Time & status */}
            <div className={`flex items-center gap-1.5 px-3 pb-1.5 -mt-1 ${isOwn ? 'justify-end' : 'justify-end'}`}>
              <span className="text-[10px] opacity-40">{formatTime(message.createdAt)}</span>
              <StatusIcon />
            </div>
          </div>
        </div>

        {/* Context menu trigger */}
        <div className={`opacity-0 group-hover/msg:opacity-100 transition-opacity flex items-center ${isOwn ? 'mr-1' : 'ml-1'}`}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 rounded-md hover:bg-dark-400 text-light-200/40 hover:text-white transition-colors"
          >
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      {/* Context menu */}
      {showMenu && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)}></div>
          <div className={`absolute ${isOwn ? 'right-0' : 'left-12'} top-0 z-40 bg-dark-300 border border-white/10 rounded-xl shadow-2xl overflow-hidden min-w-[160px] animate-in fade-in zoom-in-95 duration-150`}>
            <button onClick={() => { onReply(message); setShowMenu(false); }} className="w-full px-4 py-2.5 text-left text-sm text-light-100 hover:bg-primary/10 hover:text-primary flex items-center gap-2 transition-colors">
              <CornerUpLeft size={14} /> Reply
            </button>
            {isAdmin && (
              <button onClick={() => { onPin(message); setShowMenu(false); }} className="w-full px-4 py-2.5 text-left text-sm text-light-100 hover:bg-amber-500/10 hover:text-amber-400 flex items-center gap-2 transition-colors">
                <Pin size={14} /> {message.isPinned ? 'Unpin' : 'Pin'}
              </button>
            )}
            <button onClick={() => { onDelete(message._id, 'forMe'); setShowMenu(false); }} className="w-full px-4 py-2.5 text-left text-sm text-light-100 hover:bg-red-500/10 hover:text-red-400 flex items-center gap-2 transition-colors">
              <Trash2 size={14} /> Delete for me
            </button>
            {isOwn && (
              <button onClick={() => { onDelete(message._id, 'forEveryone'); setShowMenu(false); }} className="w-full px-4 py-2.5 text-left text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition-colors">
                <Trash2 size={14} /> Delete for everyone
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default MessageBubble;
