import { useState, useEffect, useContext, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { PlayerContext } from '../context/PlayerContext';
import api from '../api/axios';
import TrackCard from '../components/tracks/TrackCard';
import { Search, Music, User as UserIcon, ListMusic, Radio, Filter, Play, Pause, Loader2, Frown } from 'lucide-react';

const TABS = [
  { id: 'all', label: 'All', icon: Search },
  { id: 'tracks', label: 'Songs', icon: Music },
  { id: 'artists', label: 'Artists', icon: UserIcon },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'podcasts', label: 'Podcasts', icon: Radio },
];

const GENRES = ['All Genres', 'Bollywood', 'Hollywood', 'Pop', 'Rock', 'Hip Hop', 'Electronic', 'Lo-Fi', 'South Indian'];

const Highlight = ({ text, query }) => {
  if (!query || !text) return <span>{text}</span>;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  return (
    <span>
      {parts.map((part, i) =>
        regex.test(part) ? <span key={i} className="text-secondary font-bold bg-secondary/10 rounded px-0.5">{part}</span> : <span key={i}>{part}</span>
      )}
    </span>
  );
};

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useContext(AuthContext);
  const playerCtx = useContext(PlayerContext);

  const q = searchParams.get('q') || '';
  const [activeTab, setActiveTab] = useState('all');
  const [genre, setGenre] = useState('');
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  // ─── Search API call ───
  const doSearch = useCallback(async (searchQuery, tab, genreFilter, pageNum) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        type: tab === 'all' ? '' : tab,
        limit: '20',
        page: pageNum.toString()
      });
      if (genreFilter) params.append('genre', genreFilter);

      const res = await api.get(`/search?${params.toString()}`);
      setResults(res.data);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (q) {
      doSearch(q, activeTab, genre, page);
    }
  }, [q, activeTab, genre, page, doSearch]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleGenreChange = (g) => {
    setGenre(g === 'All Genres' ? '' : g);
    setPage(1);
  };

  const totalResults = Object.values(results).reduce((sum, val) => {
    if (val?.total) return sum + val.total;
    if (val?.items) return sum + val.items.length;
    return sum;
  }, 0);

  const tracks = results.tracks?.items || [];
  const artists = results.artists?.items || [];
  const playlists = results.playlists?.items || [];
  const podcasts = results.podcasts?.items || [];
  const topResult = results.topResult;

  return (
    <div className="flex-1 overflow-y-auto pb-28">
      {/* Header */}
      <div className="px-8 pt-6 pb-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-black text-white mb-1">
              {q ? <>Search results for "<span className="text-secondary">{q}</span>"</> : 'Search'}
            </h1>
            {q && !loading && (
              <p className="text-sm text-light-200/50">{totalResults} results found</p>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              showFilters ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-dark-300 text-light-200 border border-white/10 hover:bg-dark-400'
            }`}
          >
            <Filter size={16} /> Filters
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-none">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-dark-100'
                    : 'bg-dark-300/60 text-light-200 hover:bg-dark-300 hover:text-white'
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Genre filter chips */}
        {showFilters && (
          <div className="flex gap-2 flex-wrap mb-4 animate-in fade-in slide-in-from-top-2 duration-200">
            {GENRES.map(g => (
              <button
                key={g}
                onClick={() => handleGenreChange(g)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  (g === 'All Genres' && !genre) || genre === g
                    ? 'bg-primary text-white shadow-neon'
                    : 'bg-dark-300/50 text-light-200/60 hover:bg-dark-300 hover:text-white border border-white/5'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-20">
          <Loader2 size={32} className="animate-spin text-primary" />
        </div>
      )}

      {/* No results */}
      {!loading && q && totalResults === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center px-8">
          <div className="w-20 h-20 rounded-full bg-dark-300/50 flex items-center justify-center mb-6">
            <Frown size={40} className="text-light-200/30" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">No results found</h2>
          <p className="text-light-200/50 max-w-md mb-4">
            We couldn't find anything for "<span className="text-white">{q}</span>". Try different keywords or check the spelling.
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {['Bollywood', 'Lo-Fi', 'Hip Hop', 'Pop'].map(suggestion => (
              <button
                key={suggestion}
                onClick={() => setSearchParams({ q: suggestion })}
                className="px-4 py-2 rounded-full bg-dark-300 text-light-200 text-sm hover:bg-primary hover:text-white transition-all border border-white/5"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && q && totalResults > 0 && (
        <div className="px-8 space-y-10">
          {/* Top Result + Songs (side by side on 'all' tab) */}
          {activeTab === 'all' && (topResult || tracks.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              {/* Top Result */}
              {topResult && (
                <div className="lg:col-span-2">
                  <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-primary rounded-full"></span> Top Result
                  </h2>
                  <div className="bg-dark-200/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:bg-dark-200 transition-all group cursor-pointer relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                    <div className="relative z-10">
                      <img
                        src={topResult.coverUrl || topResult.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(topResult.title || topResult.name)}&background=b026ff&color=fff&size=96`}
                        alt=""
                        className={`w-24 h-24 object-cover shadow-lg mb-4 ${topResult._type === 'artist' ? 'rounded-full' : 'rounded-xl'}`}
                      />
                      <h3 className="text-2xl font-black text-white mb-1">
                        <Highlight text={topResult.title || topResult.name} query={q} />
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          topResult._type === 'track' ? 'bg-primary/20 text-primary' : 'bg-secondary/20 text-secondary'
                        }`}>
                          {topResult._type === 'track' ? 'Song' : 'Artist'}
                        </span>
                        {topResult.artist?.name && (
                          <span className="text-sm text-light-200/60">{topResult.artist.name}</span>
                        )}
                        {topResult.followersCount !== undefined && (
                          <span className="text-sm text-light-200/60">{topResult.followersCount} followers</span>
                        )}
                      </div>
                    </div>
                    {/* Play button */}
                    {topResult._type === 'track' && (
                      <button
                        onClick={() => playerCtx?.playTrack?.(topResult)}
                        className="absolute bottom-6 right-6 w-12 h-12 bg-primary rounded-full flex items-center justify-center shadow-neon opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300"
                      >
                        <Play size={20} className="text-white ml-0.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Songs (compact list) */}
              {tracks.length > 0 && (
                <div className={topResult ? 'lg:col-span-3' : 'lg:col-span-5'}>
                  <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-secondary rounded-full"></span> Songs
                  </h2>
                  <div className="space-y-1">
                    {tracks.slice(0, 5).map((track, i) => (
                      <button
                        key={track._id}
                        onClick={() => playerCtx?.playTrack?.(track, tracks)}
                        className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-dark-200/60 transition-colors group/tr text-left"
                      >
                        <span className="w-5 text-sm text-light-200/30 text-right font-mono group-hover/tr:hidden">{i + 1}</span>
                        <Play size={14} className="text-white hidden group-hover/tr:block w-5" />
                        <img
                          src={track.coverUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=40'}
                          alt="" className="w-10 h-10 rounded-md object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            <Highlight text={track.title} query={q} />
                          </p>
                          <p className="text-[11px] text-light-200/50 truncate">{track.artist?.name || 'Unknown'}</p>
                        </div>
                        <span className="text-xs text-light-200/30">{track.genre}</span>
                        <span className="text-xs text-light-200/20">{track.playCount || 0} plays</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Songs (dedicated tab or full 'all' view) */}
          {activeTab === 'tracks' && tracks.length > 0 && (
            <div>
              <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-primary rounded-full"></span> Songs
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {tracks.map(track => (
                  <TrackCard key={track._id} track={track} tracksList={tracks} />
                ))}
              </div>
            </div>
          )}

          {/* Artists */}
          {(activeTab === 'all' || activeTab === 'artists') && artists.length > 0 && (
            <div>
              <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-secondary rounded-full"></span> Artists
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                {artists.map(artist => (
                  <a
                    key={artist._id}
                    href={`/profile/${artist._id}`}
                    className="flex flex-col items-center p-4 rounded-2xl bg-dark-200/40 hover:bg-dark-200 transition-all group text-center"
                  >
                    <img
                      src={artist.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(artist.name)}&background=b026ff&color=fff&size=96`}
                      alt={artist.name}
                      className="w-28 h-28 rounded-full object-cover shadow-lg mb-3 group-hover:shadow-neon transition-all"
                    />
                    <h3 className="text-sm font-bold text-white truncate w-full">
                      <Highlight text={artist.name} query={q} />
                    </h3>
                    <p className="text-[11px] text-light-200/40 capitalize">{artist.role}</p>
                    {artist.followersCount !== undefined && (
                      <p className="text-[10px] text-light-200/30 mt-0.5">{artist.followersCount} followers</p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Playlists */}
          {(activeTab === 'all' || activeTab === 'playlists') && playlists.length > 0 && (
            <div>
              <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-green-400 rounded-full"></span> Playlists
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {playlists.map(pl => (
                  <a
                    key={pl._id}
                    href={`/playlists/${pl._id}`}
                    className="bg-dark-200/40 rounded-2xl p-4 hover:bg-dark-200 transition-all group"
                  >
                    <div className="w-full aspect-square rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-3 overflow-hidden">
                      {pl.coverUrl ? (
                        <img src={pl.coverUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ListMusic size={48} className="text-light-200/20" />
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-white truncate">
                      <Highlight text={pl.name} query={q} />
                    </h3>
                    <p className="text-[11px] text-light-200/40">by {pl.owner?.name || 'Unknown'} • {pl.trackCount || 0} tracks</p>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Podcasts */}
          {(activeTab === 'all' || activeTab === 'podcasts') && podcasts.length > 0 && (
            <div>
              <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
                <span className="w-1.5 h-6 bg-amber-400 rounded-full"></span> Podcasts
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {podcasts.map(pod => (
                  <a
                    key={pod._id}
                    href={`/podcasts/${pod._id}`}
                    className="bg-dark-200/40 rounded-2xl p-4 hover:bg-dark-200 transition-all"
                  >
                    <div className="w-full aspect-square rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center mb-3 overflow-hidden">
                      {pod.coverImage ? (
                        <img src={pod.coverImage} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Radio size={48} className="text-light-200/20" />
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-white truncate">
                      <Highlight text={pod.title} query={q} />
                    </h3>
                    <p className="text-[11px] text-light-200/40">by {pod.host?.name || 'Unknown'}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchResults;
