import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import api from '../api/axios';
import TrackCard from '../components/tracks/TrackCard';
import { PlayerContext } from '../context/PlayerContext';
import { Loader2, Music, Play, Pause, Disc3, Headphones, Radio, Sparkles, Frown } from 'lucide-react';

// ─── Category configuration ───
const CATEGORIES = [
  { id: 'all', label: 'All', icon: Sparkles, gradient: 'from-primary to-secondary' },
  { id: 'bollywood', label: 'Bollywood', icon: Music, gradient: 'from-orange-500 to-pink-500' },
  { id: 'hollywood', label: 'Hollywood', icon: Disc3, gradient: 'from-blue-500 to-cyan-400' },
  { id: 'south indian', label: 'South Indian', icon: Radio, gradient: 'from-emerald-500 to-teal-400' },
  { id: 'electronic', label: 'Electronic', icon: Headphones, gradient: 'from-violet-500 to-fuchsia-400' },
  { id: 'lo-fi', label: 'Lo-fi', icon: Headphones, gradient: 'from-indigo-400 to-purple-300' },
];

// ─── Category hero images ───
const CATEGORY_BANNERS = {
  all: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1200&auto=format',
  bollywood: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1200&auto=format',
  hollywood: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?q=80&w=1200&auto=format',
  'south indian': 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=1200&auto=format',
  electronic: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1200&auto=format',
  'lo-fi': 'https://images.unsplash.com/photo-1519638399535-1b036603ac77?q=80&w=1200&auto=format',
};

const CATEGORY_DESCRIPTIONS = {
  all: 'Explore the best music from every genre',
  bollywood: 'Top Bollywood & Hindi music tracks',
  hollywood: 'Hits from the biggest Western artists',
  'south indian': 'Tamil, Telugu, Kannada & Malayalam hits',
  electronic: 'EDM, Dance & Electronic beats',
  'lo-fi': 'Chill, Lo-fi & Study music',
};

const Discover = () => {
  const { currentTrack, isPlaying, playTrack, togglePlay } = useContext(PlayerContext);

  const [activeCategory, setActiveCategory] = useState('all');
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('-playCount');
  const cacheRef = useRef({});

  // ─── Fetch songs for active category ───
  const fetchSongs = useCallback(async (category, sort) => {
    const cacheKey = `${category}_${sort}`;
    
    // Use cache if available
    if (cacheRef.current[cacheKey]) {
      setSongs(cacheRef.current[cacheKey]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '35', sort });
      if (category !== 'all') {
        params.append('category', category);
      }

      const res = await api.get(`/songs?${params.toString()}`);
      const data = res.data.songs || res.data;

      // Cache results
      cacheRef.current[cacheKey] = data;
      setSongs(data);
    } catch (err) {
      console.error('Discover fetch error:', err);
      setError('Failed to load songs. Please try again.');
      setSongs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ─── Lazy load: only fetch when tab changes ───
  useEffect(() => {
    fetchSongs(activeCategory, sortBy);
  }, [activeCategory, sortBy, fetchSongs]);

  const handleCategoryChange = (categoryId) => {
    if (categoryId === activeCategory) return;
    setActiveCategory(categoryId);
  };

  const handlePlayAll = () => {
    if (songs.length > 0) {
      playTrack(songs[0], songs);
    }
  };

  const activeCat = CATEGORIES.find(c => c.id === activeCategory) || CATEGORIES[0];

  return (
    <div className="flex-1 overflow-y-auto pb-28">
      {/* Hero banner */}
      <div className="relative h-72 overflow-hidden">
        <img
          src={CATEGORY_BANNERS[activeCategory] || CATEGORY_BANNERS.all}
          alt=""
          className="w-full h-full object-cover transition-opacity duration-500"
          key={activeCategory}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-dark-100/30 via-dark-100/60 to-dark-100"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-dark-100/80 via-transparent to-transparent"></div>
        
        <div className="absolute bottom-8 left-8 right-8">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${activeCat.gradient} flex items-center justify-center`}>
              <activeCat.icon size={16} className="text-white" />
            </div>
            <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Discover</span>
          </div>
          <h1 className="text-5xl font-black text-white mb-2 drop-shadow-lg">
            {activeCat.label === 'All' ? 'Discover Music' : activeCat.label}
          </h1>
          <p className="text-light-200/60 text-sm max-w-lg">
            {CATEGORY_DESCRIPTIONS[activeCategory]}
          </p>
        </div>
      </div>

      {/* Controls bar */}
      <div className="px-8 -mt-4 relative z-10 flex items-center justify-between mb-6">
        {/* Play All button */}
        <button
          onClick={handlePlayAll}
          disabled={songs.length === 0 || loading}
          className="w-14 h-14 bg-primary rounded-full flex items-center justify-center shadow-neon hover:scale-105 hover:shadow-[0_0_25px_rgba(176,38,255,0.5)] transition-all disabled:opacity-40 disabled:shadow-none"
        >
          <Play size={24} className="text-white ml-0.5" />
        </button>

        {/* Sort options */}
        <div className="flex items-center gap-2">
          {[
            { value: '-playCount', label: 'Popular' },
            { value: '-createdAt', label: 'Latest' },
            { value: '-likes', label: 'Most Liked' },
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                sortBy === opt.value
                  ? 'bg-white text-dark-100'
                  : 'bg-dark-300/60 text-light-200/60 hover:text-white hover:bg-dark-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category tabs */}
      <div className="px-8 mb-8">
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`flex items-center gap-2.5 px-6 py-3 rounded-2xl font-bold whitespace-nowrap transition-all duration-300 border ${
                  isActive
                    ? `bg-gradient-to-r ${cat.gradient} border-transparent text-white shadow-lg shadow-primary/20`
                    : 'bg-dark-200/60 border-white/5 text-light-200 hover:text-white hover:border-white/15 hover:bg-dark-200'
                }`}
              >
                <Icon size={16} className={isActive ? 'text-white' : 'text-light-200/50'} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Song count */}
      {!loading && songs.length > 0 && (
        <div className="px-8 mb-6 flex items-center justify-between">
          <h2 className="text-xl font-black text-white flex items-center gap-3">
            <span className={`w-1.5 h-6 rounded-full bg-gradient-to-b ${activeCat.gradient}`}></span>
            {activeCategory === 'all' ? 'Trending Now' : `Top ${activeCat.label}`}
            <span className="text-sm font-normal text-light-200/40 ml-1">
              ({songs.length} songs)
            </span>
          </h2>
        </div>
      )}

      {/* Content */}
      <div className="px-8">
        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-primary mb-4" size={40} />
            <p className="text-light-200/40 text-sm">Loading {activeCat.label} music...</p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
              <Frown size={32} className="text-red-400" />
            </div>
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => fetchSongs(activeCategory, sortBy)}
              className="btn-primary text-sm py-2 px-5"
            >
              Try Again
            </button>
          </div>
        )}

        {/* No songs state */}
        {!loading && !error && songs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-full bg-dark-300/50 flex items-center justify-center mb-6">
              <Music size={40} className="text-light-200/20" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No songs available</h3>
            <p className="text-light-200/50 max-w-md text-sm">
              There are no {activeCategory === 'all' ? '' : activeCat.label + ' '}songs yet. Check back soon or try a different category.
            </p>
            <div className="flex gap-2 mt-6">
              {CATEGORIES.filter(c => c.id !== activeCategory).slice(0, 3).map(cat => (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className="px-4 py-2 rounded-full bg-dark-300 text-light-200 text-sm hover:bg-primary hover:text-white transition-all border border-white/5"
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Song grid */}
        {!loading && !error && songs.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 animate-in fade-in duration-300">
            {songs.map((song, index) => (
              <div
                key={song._id}
                className="animate-in fade-in slide-in-from-bottom-2"
                style={{ animationDelay: `${Math.min(index * 30, 300)}ms`, animationFillMode: 'both' }}
              >
                <TrackCard track={song} tracksList={songs} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Discover;
