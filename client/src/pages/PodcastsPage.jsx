import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { PlayerContext } from '../context/PlayerContext';
import { AuthContext } from '../context/AuthContext';
import { Mic2, Play, Pause, ArrowLeft, Users, Clock, Headphones } from 'lucide-react';

const formatDuration = (secs) => {
  if (!secs) return '0:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  return h > 0 ? `${h}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}` : `${m}:${s.toString().padStart(2,'0')}`;
};

const PodcastsPage = () => {
  const { playTrack, currentTrack, isPlaying, togglePlay } = useContext(PlayerContext);
  const { user } = useContext(AuthContext);

  const [podcasts, setPodcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPodcast, setSelectedPodcast] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetchPodcasts();
  }, []);

  const fetchPodcasts = async () => {
    try {
      const res = await api.get('/podcasts');
      setPodcasts(res.data);
    } catch (err) {
      console.error('Failed to fetch podcasts', err);
    } finally {
      setLoading(false);
    }
  };

  const openPodcast = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/podcasts/${id}`);
      setSelectedPodcast(res.data);
    } catch (err) {
      console.error('Failed to fetch podcast details', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleFollow = async (podcastId) => {
    try {
      const res = await api.post(`/podcasts/${podcastId}/follow`);
      // Update local state
      if (selectedPodcast && selectedPodcast._id === podcastId) {
        setSelectedPodcast(p => ({ ...p, followers: res.data.following ? [...(p.followers || []), user._id] : (p.followers || []).filter(f => f !== user._id) }));
      }
      setPodcasts(prev => prev.map(p => p._id === podcastId ? { ...p, followers: res.data.following ? [...(p.followers || []), user._id] : (p.followers || []).filter(f => f !== user._id) } : p));
    } catch (err) {
      console.error('Follow failed', err);
    }
  };

  const playEpisode = (episode) => {
    const trackObj = {
      _id: episode._id,
      title: episode.title,
      artist: { name: selectedPodcast?.host?.name || 'Podcast Host' },
      audioUrl: episode.audioUrl,
      coverUrl: selectedPodcast?.coverUrl || '',
      duration: episode.duration
    };
    playTrack(trackObj);
  };

  // ---- DETAIL VIEW ----
  if (selectedPodcast) {
    return (
      <div className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="h-72 bg-gradient-to-br from-secondary/20 via-primary/10 to-dark-100 flex items-end p-8 gap-8 relative border-b border-white/5">
          <div className="absolute inset-0 bg-dark-100/50 backdrop-blur-[2px] pointer-events-none"></div>
          <button onClick={() => setSelectedPodcast(null)} className="absolute top-6 left-6 z-20 text-light-200 hover:text-white bg-dark-300/50 backdrop-blur-md p-2 rounded-full border border-white/10 hover:border-primary/50 transition-all">
            <ArrowLeft size={20} />
          </button>
          <div className="w-48 h-48 rounded-2xl overflow-hidden shrink-0 relative z-10 border border-white/10 shadow-neon-cyan">
            <img src={selectedPodcast.coverUrl || 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?q=80&w=400'} className="w-full h-full object-cover" alt="Podcast Cover" />
          </div>
          <div className="relative z-10 flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-secondary drop-shadow-[0_0_5px_rgba(0,240,255,0.8)]">Podcast</span>
            <h1 className="text-4xl lg:text-5xl font-black text-white drop-shadow-lg">{selectedPodcast.title}</h1>
            <p className="text-light-200 text-sm max-w-xl">{selectedPodcast.description}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-light-200">
              <span className="font-bold text-white">{selectedPodcast.host?.name}</span>
              <span className="text-secondary">•</span>
              <span className="flex items-center gap-1"><Users size={14} /> {selectedPodcast.followers?.length || 0} followers</span>
              <span className="text-secondary">•</span>
              <span>{selectedPodcast.episodes?.length || 0} episodes</span>
            </div>
          </div>
        </div>

        {/* Actions + Episodes */}
        <div className="p-8 bg-dark-100/90 min-h-[50vh]">
          <div className="flex items-center gap-4 mb-8">
            <button onClick={() => handleFollow(selectedPodcast._id)} className={`btn-secondary py-2 px-6 text-sm ${selectedPodcast.followers?.includes(user?._id) ? 'bg-secondary/20 text-secondary' : ''}`}>
              {selectedPodcast.followers?.includes(user?._id) ? 'Following' : 'Follow'}
            </button>
          </div>

          <h2 className="text-xl font-bold text-white mb-6">All Episodes</h2>
          <div className="flex flex-col gap-3">
            {selectedPodcast.episodes?.map((ep, idx) => {
              const isActive = currentTrack?._id === ep._id;
              return (
                <div key={ep._id} className={`flex items-center gap-6 p-4 rounded-xl hover:bg-dark-300/50 group cursor-pointer transition-all border border-transparent hover:border-white/5 ${isActive ? 'bg-primary/10 border-primary/30' : ''}`}
                     onClick={() => playEpisode(ep)}>
                  <div className="w-10 h-10 rounded-full bg-dark-300 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                    {isActive && isPlaying ? <Pause size={18} className="text-primary" /> : <Play size={18} fill="currentColor" className={`ml-0.5 ${isActive ? 'text-primary' : 'text-white'}`} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-bold text-base mb-0.5 truncate ${isActive ? 'text-primary drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]' : 'text-white group-hover:text-primary transition-colors'}`}>
                      Ep. {ep.episodeNumber} — {ep.title}
                    </div>
                    <div className="text-light-200 text-sm truncate">{ep.description}</div>
                  </div>
                  <div className="flex items-center gap-2 text-light-200 text-sm font-medium shrink-0">
                    <Clock size={14} />
                    {formatDuration(ep.duration)}
                  </div>
                </div>
              );
            })}
            {(!selectedPodcast.episodes || selectedPodcast.episodes.length === 0) && (
              <div className="text-center py-16 text-light-200 bg-dark-300/30 rounded-2xl border border-dashed border-white/10">
                No episodes available yet.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---- LIST VIEW ----
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-4xl font-black flex items-center gap-4 text-transparent bg-clip-text bg-gradient-to-r from-secondary to-primary mb-2">
            <Mic2 className="text-secondary drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]" size={36} /> Podcasts
          </h1>
          <p className="text-light-200 text-lg">Tune into conversations from the network.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-secondary shadow-neon-cyan"></div>
        </div>
      ) : podcasts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {podcasts.map(podcast => (
            <div key={podcast._id} onClick={() => openPodcast(podcast._id)}
                 className="bg-dark-200/80 rounded-2xl border border-white/5 overflow-hidden hover:border-secondary/50 hover:shadow-neon-cyan cursor-pointer transition-all duration-300 group relative">
              <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
              <div className="relative h-48 overflow-hidden">
                <img src={podcast.coverUrl || 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?q=80&w=400'} 
                     className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={podcast.title} />
                <div className="absolute inset-0 bg-gradient-to-t from-dark-100 to-transparent"></div>
                <div className="absolute bottom-3 left-3 bg-dark-100/80 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-secondary border border-secondary/30">
                  {podcast.category || 'General'}
                </div>
              </div>
              <div className="p-5 relative z-10">
                <h3 className="text-xl font-black text-white mb-1 group-hover:text-secondary transition-colors truncate">{podcast.title}</h3>
                <p className="text-light-200 text-sm mb-4 line-clamp-2">{podcast.description}</p>
                <div className="flex items-center justify-between text-sm text-light-200">
                  <span className="flex items-center gap-1.5 font-bold">
                    <Headphones size={14} className="text-secondary" /> {podcast.host?.name || 'Unknown Host'}
                  </span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Users size={14} /> {podcast.followers?.length || 0}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-light-200 bg-dark-200/30 rounded-2xl border border-dashed border-white/10">
          <Mic2 size={48} className="mx-auto mb-4 opacity-50" />
          <h3 className="text-2xl font-bold mb-2 text-white">No podcasts in this sector</h3>
          <p>Check back later for new shows.</p>
        </div>
      )}
    </div>
  );
};

export default PodcastsPage;
