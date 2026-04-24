import { useState, useRef, useCallback, useContext, useEffect } from 'react';
import { Send, Smile, Mic, MicOff, Music, X, CornerUpLeft } from 'lucide-react';
import { SocketContext } from '../../context/SocketContext';

// ─── Lightweight emoji data ───
const EMOJI_CATEGORIES = [
  { name: '😀', emojis: ['😀','😁','😂','🤣','😃','😄','😅','😆','😉','😊','😋','😎','🥰','😍','😘','😗','😙','😚','🙂','🤗','🤔','🤫','🤭','😏','😐','😑','😶','😌','😴','🤤','😷','🤒','🤕','🤢','🤮','🥳','🥺','😭','😤','🤬','😈'] },
  { name: '❤️', emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','❣️','💕','💞','💓','💗','💖','💝','💘','🫶','👏','🙌','🤝','👍','👎','✌️','🤞','🤟','🤘','🫰','💪','🙏','🔥','⭐','🌟','💫','✨','🎉','🎊'] },
  { name: '🎵', emojis: ['🎵','🎶','🎤','🎧','🎹','🎸','🥁','🎺','🎻','🎼','🎙️','📻','🔊','🔉','🔈','🔇','📣','📢','💽','📀','💿','🎬','🎭','🎨','🎯','🏆','🥇','🥈','🥉'] },
  { name: '👋', emojis: ['👋','🤚','🖐️','✋','🖖','👌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','👍','👎','✊','👊','🤛','🤜','👐','🙌','🫶','👏','🤝'] },
];

const MessageInput = ({ groupId, onSend, replyTo, onClearReply }) => {
  const { emitTyping, emitStopTyping } = useContext(SocketContext);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showTrackSearch, setShowTrackSearch] = useState(false);
  const [trackSearch, setTrackSearch] = useState('');
  const [trackResults, setTrackResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const inputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const typingTimeoutRef = useRef(null);
  const recordingIntervalRef = useRef(null);

  useEffect(() => {
    if (replyTo && inputRef.current) {
      inputRef.current.focus();
    }
  }, [replyTo]);

  // ─── Typing indicator logic ───
  const handleTyping = useCallback(() => {
    emitTyping(groupId, '');
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping(groupId);
    }, 2000);
  }, [groupId, emitTyping, emitStopTyping]);

  // ─── Send text message ───
  const handleSend = () => {
    if (!text.trim()) return;
    onSend({ content: text.trim(), type: 'text', replyTo: replyTo?._id });
    setText('');
    onClearReply?.();
    emitStopTyping(groupId);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ─── Emoji ───
  const addEmoji = (emoji) => {
    setText(prev => prev + emoji);
    inputRef.current?.focus();
  };

  // ─── Voice recording ───
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          onSend({
            type: 'audio',
            audioUrl: reader.result,
            audioDuration: recordingTime,
            content: '🎤 Voice message',
            replyTo: replyTo?._id
          });
          onClearReply?.();
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach(t => t.stop());
        setRecordingTime(0);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingTime(0);
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
  };

  // ─── Track search & share ───
  const searchTracks = async (query) => {
    setTrackSearch(query);
    if (!query.trim()) { setTrackResults([]); return; }
    setSearchLoading(true);
    try {
      const res = await fetch(`/api/tracks?search=${encodeURIComponent(query)}&limit=10`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTrackResults(Array.isArray(data) ? data : data.tracks || []);
      }
    } catch (err) {
      console.error('Track search error:', err);
    } finally {
      setSearchLoading(false);
    }
  };

  const shareTrack = (track) => {
    onSend({ type: 'song', sharedTrack: track._id, content: `🎵 ${track.title}`, replyTo: replyTo?._id });
    setShowTrackSearch(false);
    setTrackSearch('');
    setTrackResults([]);
    onClearReply?.();
  };

  const formatRecordTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="border-t border-white/5 bg-dark-200/90 backdrop-blur-md relative z-10">
      {/* Reply preview */}
      {replyTo && (
        <div className="px-4 pt-3 pb-1 flex items-center gap-2 animate-in slide-in-from-bottom-2 duration-200">
          <CornerUpLeft size={14} className="text-primary flex-shrink-0" />
          <div className="flex-1 bg-dark-300/60 border-l-2 border-primary rounded-r-lg px-3 py-1.5 min-w-0">
            <p className="text-[11px] font-bold text-primary">{replyTo.sender?.name}</p>
            <p className="text-[12px] text-light-200/60 truncate">{replyTo.content || '🎤 Voice message'}</p>
          </div>
          <button onClick={onClearReply} className="text-light-200/40 hover:text-white p-1 transition-colors">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <div className="absolute bottom-full left-0 right-0 bg-dark-300 border-t border-white/10 p-3 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-bottom-2 duration-200 shadow-2xl">
          {EMOJI_CATEGORIES.map((cat, ci) => (
            <div key={ci} className="mb-2">
              <div className="flex flex-wrap gap-1">
                {cat.emojis.map((emoji, ei) => (
                  <button
                    key={ei}
                    onClick={() => addEmoji(emoji)}
                    className="w-9 h-9 flex items-center justify-center text-xl hover:bg-dark-400 rounded-lg transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Track search overlay */}
      {showTrackSearch && (
        <div className="absolute bottom-full left-0 right-0 bg-dark-300 border-t border-white/10 p-4 max-h-72 overflow-y-auto animate-in fade-in slide-in-from-bottom-2 duration-200 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2"><Music size={14} className="text-secondary" /> Share a Track</h4>
            <button onClick={() => { setShowTrackSearch(false); setTrackResults([]); }} className="text-light-200/40 hover:text-white"><X size={16} /></button>
          </div>
          <input
            type="text"
            placeholder="Search tracks..."
            value={trackSearch}
            onChange={(e) => searchTracks(e.target.value)}
            className="input-field text-sm mb-2"
            autoFocus
          />
          {searchLoading && <div className="text-center py-2 text-light-200/40 text-xs">Searching...</div>}
          {trackResults.map(track => (
            <button
              key={track._id}
              onClick={() => shareTrack(track)}
              className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-dark-400 transition-colors text-left"
            >
              <img src={track.coverUrl || track.coverImage || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=40'} alt="" className="w-10 h-10 rounded object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white truncate">{track.title}</p>
                <p className="text-[11px] text-light-200/50 truncate">{track.artist?.name || 'Unknown'}</p>
              </div>
            </button>
          ))}
          {trackSearch && !searchLoading && trackResults.length === 0 && (
            <p className="text-xs text-light-200/40 text-center py-2">No tracks found</p>
          )}
        </div>
      )}

      {/* Input bar */}
      <div className="flex items-end gap-2 p-3">
        {isRecording ? (
          /* Recording UI */
          <div className="flex-1 flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-2xl px-4 py-3">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-red-400 font-mono text-sm flex-1">{formatRecordTime(recordingTime)}</span>
            <button onClick={cancelRecording} className="text-light-200/50 hover:text-white transition-colors p-1">
              <X size={18} />
            </button>
            <button onClick={stopRecording} className="bg-red-500 text-white p-2 rounded-full hover:bg-red-400 transition-colors">
              <MicOff size={16} />
            </button>
          </div>
        ) : (
          <>
            {/* Emoji button */}
            <button
              onClick={() => { setShowEmoji(!showEmoji); setShowTrackSearch(false); }}
              className={`p-2.5 rounded-full transition-colors flex-shrink-0 ${showEmoji ? 'bg-primary/20 text-primary' : 'text-light-200/50 hover:text-white hover:bg-dark-300'}`}
            >
              <Smile size={22} />
            </button>

            {/* Track share button */}
            <button
              onClick={() => { setShowTrackSearch(!showTrackSearch); setShowEmoji(false); }}
              className={`p-2.5 rounded-full transition-colors flex-shrink-0 ${showTrackSearch ? 'bg-secondary/20 text-secondary' : 'text-light-200/50 hover:text-white hover:bg-dark-300'}`}
            >
              <Music size={20} />
            </button>

            {/* Text input */}
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={text}
                onChange={(e) => { setText(e.target.value); handleTyping(); }}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                rows={1}
                className="w-full bg-dark-300 border border-white/10 rounded-2xl px-5 py-3 text-white text-sm focus:outline-none focus:border-primary/50 resize-none max-h-32 placeholder:text-light-200/40 transition-colors"
                style={{ minHeight: '44px' }}
              />
            </div>

            {/* Voice or Send button */}
            {text.trim() ? (
              <button
                onClick={handleSend}
                className="bg-primary hover:bg-purple-500 text-white p-3 rounded-full transition-all shadow-neon hover:shadow-[0_0_20px_rgba(176,38,255,0.5)] flex-shrink-0"
              >
                <Send size={18} />
              </button>
            ) : (
              <button
                onClick={startRecording}
                className="text-light-200/50 hover:text-white hover:bg-dark-300 p-3 rounded-full transition-colors flex-shrink-0"
              >
                <Mic size={20} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MessageInput;
