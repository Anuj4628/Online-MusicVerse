import { useContext, useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, LogIn, ChevronLeft, ChevronRight, X, Mic, MicOff, TrendingUp, Clock, Music, User as UserIcon, ListMusic, Radio } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import NotificationBell from '../notifications/NotificationBell';
import api from '../../api/axios';

// ─── Highlight matched text ───
const Highlight = ({ text, query }) => {
  if (!query || !text) return <span>{text}</span>;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  return (
    <span>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <span key={i} className="text-secondary font-bold">{part}</span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
};

const HISTORY_KEY = 'musicverse_search_history';
const MAX_HISTORY = 8;

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [trending, setTrending] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const debounceRef = useRef(null);
  const recognitionRef = useRef(null);

  // ─── Load search history from localStorage ───
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      setHistory(stored);
    } catch { setHistory([]); }
  }, []);

  // ─── Load trending on focus ───
  const loadTrending = useCallback(async () => {
    if (trending.length > 0) return;
    try {
      const res = await api.get('/search/trending');
      setTrending(res.data);
    } catch (err) {
      console.error('Trending fetch error:', err);
    }
  }, [trending.length]);

  // ─── Debounced search suggestions ───
  const fetchSuggestions = useCallback(async (q) => {
    if (!q || q.trim().length < 2) { setSuggestions([]); return; }
    setLoading(true);
    try {
      const res = await api.get(`/search/suggestions?q=${encodeURIComponent(q)}`);
      setSuggestions(res.data);
    } catch (err) {
      console.error('Suggestions error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setShowDropdown(true);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(val);
    }, 300);
  };

  // ─── Save to history ───
  const saveToHistory = (term) => {
    const newHistory = [term, ...history.filter(h => h !== term)].slice(0, MAX_HISTORY);
    setHistory(newHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  };

  const removeFromHistory = (term, e) => {
    e.stopPropagation();
    const newHistory = history.filter(h => h !== term);
    setHistory(newHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  };

  // ─── Execute search ───
  const executeSearch = (term) => {
    if (!term || !term.trim()) return;
    saveToHistory(term.trim());
    setShowDropdown(false);
    setQuery(term.trim());
    navigate(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      executeSearch(query);
    }
    if (e.key === 'Escape') {
      setShowDropdown(false);
      inputRef.current?.blur();
    }
  };

  const handleFocus = () => {
    setShowDropdown(true);
    loadTrending();
  };

  // ─── Click outside to close ───
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ─── Voice search (Web Speech API) ───
  const toggleVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice search is not supported in this browser');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      setIsListening(false);
      executeSearch(transcript);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'track': return <Music size={14} className="text-primary" />;
      case 'artist': return <UserIcon size={14} className="text-secondary" />;
      case 'playlist': return <ListMusic size={14} className="text-green-400" />;
      case 'podcast': return <Radio size={14} className="text-amber-400" />;
      default: return <Search size={14} className="text-light-200/50" />;
    }
  };

  return (
    <div className="h-20 bg-dark-100/40 backdrop-blur-2xl border-b border-light-100/5 flex items-center justify-between px-8 sticky top-0 z-30 w-full mb-8 shadow-2xl">
      <div className="flex items-center gap-4">
        <button className="w-9 h-9 rounded-full bg-dark-300/50 flex items-center justify-center text-light-200 hover:text-primary hover:shadow-neon transition-all" onClick={() => navigate(-1)}>
          <ChevronLeft size={22} />
        </button>
        <button className="w-9 h-9 rounded-full bg-dark-300/50 flex items-center justify-center text-light-200 hover:text-primary hover:shadow-neon transition-all" onClick={() => navigate(1)}>
          <ChevronRight size={22} />
        </button>

        {/* Search Bar with Dropdown */}
        <div className="relative ml-6" ref={dropdownRef}>
          <div className={`relative flex items-center transition-all duration-300 ${showDropdown ? 'z-40' : ''}`}>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-light-200 transition-colors" size={18} style={{ color: showDropdown ? '#00f0ff' : undefined }} />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search songs, artists, playlists..."
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onFocus={handleFocus}
              className={`bg-dark-200/50 border text-white rounded-full py-2.5 pl-12 pr-20 w-[420px] text-sm focus:outline-none transition-all placeholder:text-light-200/50 ${
                showDropdown
                  ? 'border-secondary ring-1 ring-secondary shadow-neon-cyan bg-dark-200/80'
                  : 'border-white/5 focus:border-secondary focus:ring-1 focus:ring-secondary focus:shadow-neon-cyan'
              }`}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {query && (
                <button
                  onClick={() => { setQuery(''); setSuggestions([]); inputRef.current?.focus(); }}
                  className="p-1.5 rounded-full text-light-200/40 hover:text-white hover:bg-dark-400 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
              <button
                onClick={toggleVoiceSearch}
                className={`p-1.5 rounded-full transition-colors ${isListening ? 'text-red-400 bg-red-500/10 animate-pulse' : 'text-light-200/40 hover:text-white hover:bg-dark-400'}`}
                title="Voice search"
              >
                {isListening ? <MicOff size={14} /> : <Mic size={14} />}
              </button>
            </div>
          </div>

          {/* Dropdown */}
          {showDropdown && (
            <div className="absolute top-full mt-2 left-0 w-[420px] bg-dark-200/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Loading indicator */}
              {loading && (
                <div className="px-5 py-3 flex items-center gap-2 text-xs text-light-200/50">
                  <div className="w-3 h-3 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div>
                  Searching...
                </div>
              )}

              {/* Voice listening */}
              {isListening && (
                <div className="px-5 py-4 flex items-center gap-3 border-b border-white/5">
                  <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  </div>
                  <span className="text-sm text-white font-medium">Listening... speak now</span>
                </div>
              )}

              {/* Suggestions (when typing) */}
              {query.trim().length >= 2 && suggestions.length > 0 && (
                <div>
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => executeSearch(s.text)}
                      className="w-full px-5 py-3 flex items-center gap-3 hover:bg-dark-300/60 transition-colors text-left"
                    >
                      {getTypeIcon(s.type)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate">
                          <Highlight text={s.text} query={query} />
                        </p>
                        <p className="text-[11px] text-light-200/40 capitalize">{s.subtext}</p>
                      </div>
                    </button>
                  ))}
                  {/* View all results link */}
                  <button
                    onClick={() => executeSearch(query)}
                    className="w-full px-5 py-3 text-sm text-secondary font-bold hover:bg-dark-300/40 transition-colors border-t border-white/5 flex items-center gap-2"
                  >
                    <Search size={14} /> View all results for "{query}"
                  </button>
                </div>
              )}

              {/* No results */}
              {query.trim().length >= 2 && !loading && suggestions.length === 0 && (
                <div className="px-5 py-6 text-center">
                  <p className="text-sm text-light-200/50">No results for "<span className="text-white">{query}</span>"</p>
                  <p className="text-xs text-light-200/30 mt-1">Try a different spelling or keyword</p>
                </div>
              )}

              {/* When empty: History + Trending */}
              {query.trim().length < 2 && !isListening && (
                <div>
                  {/* Recent searches */}
                  {history.length > 0 && (
                    <div className="border-b border-white/5">
                      <div className="px-5 pt-3 pb-1 flex items-center justify-between">
                        <span className="text-[11px] font-bold text-light-200/40 uppercase tracking-wider flex items-center gap-1.5">
                          <Clock size={11} /> Recent
                        </span>
                        <button
                          onClick={() => { setHistory([]); localStorage.removeItem(HISTORY_KEY); }}
                          className="text-[11px] text-light-200/30 hover:text-white transition-colors"
                        >
                          Clear
                        </button>
                      </div>
                      {history.map((term, i) => (
                        <button
                          key={i}
                          onClick={() => executeSearch(term)}
                          className="w-full px-5 py-2.5 flex items-center gap-3 hover:bg-dark-300/60 transition-colors text-left group"
                        >
                          <Clock size={14} className="text-light-200/30 flex-shrink-0" />
                          <span className="text-sm text-light-100 flex-1 truncate">{term}</span>
                          <button
                            onClick={(e) => removeFromHistory(term, e)}
                            className="opacity-0 group-hover:opacity-100 text-light-200/30 hover:text-white transition-all p-0.5"
                          >
                            <X size={12} />
                          </button>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Trending */}
                  {trending.length > 0 && (
                    <div>
                      <div className="px-5 pt-3 pb-1">
                        <span className="text-[11px] font-bold text-light-200/40 uppercase tracking-wider flex items-center gap-1.5">
                          <TrendingUp size={11} /> Trending
                        </span>
                      </div>
                      {trending.slice(0, 6).map((item, i) => (
                        <button
                          key={i}
                          onClick={() => executeSearch(item.term)}
                          className="w-full px-5 py-2.5 flex items-center gap-3 hover:bg-dark-300/60 transition-colors text-left"
                        >
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[11px] font-black flex items-center justify-center flex-shrink-0">{i + 1}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-white truncate">{item.term}</p>
                            <p className="text-[10px] text-light-200/30">{item.artist} • {item.genre}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6">
        {user ? (
          <>
            <NotificationBell />
            <Link to="/profile" className="flex items-center gap-3 ml-2 bg-dark-200/50 border border-white/5 rounded-full pr-5 p-1 hover:border-primary/50 cursor-pointer transition-all duration-300">
              <img 
                src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=b026ff&color=fff`} 
                alt={user.name} 
                className="w-9 h-9 rounded-full object-cover border border-primary/30"
              />
              <span className="text-sm font-bold tracking-wide">{user.name}</span>
            </Link>
            <button onClick={handleLogout} className="text-sm font-semibold text-light-200 hover:text-accent transition-colors ml-2">
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/register" className="text-light-200 hover:text-white font-bold tracking-wide text-sm mr-2 transition-colors">
              Sign up
            </Link>
            <Link to="/login" className="btn-primary flex items-center gap-2">
              <LogIn size={18} /> Log in
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default Navbar;
