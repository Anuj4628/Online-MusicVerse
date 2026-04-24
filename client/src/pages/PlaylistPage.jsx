import { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { PlayerContext } from '../context/PlayerContext';
import api from '../api/axios';
import { Play, Pause, Library, MoreHorizontal, Clock, Heart, Trash2 } from 'lucide-react';

const PlaylistPage = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const { currentTrack, isPlaying, playTrack, togglePlay } = useContext(PlayerContext);
  
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlaylist = async () => {
      try {
        // Fetch playlist or user's liked tracks
        if (id === 'liked') {
          const res = await api.get(`/users/${user._id}`);
          const trackRefs = res.data.likedTracks;
          // In a real app we'd fetch full tracks, but for demo:
          setPlaylist({ name: 'Liked Songs', coverUrl: '', tracks: [], isLikedCollection: true });
        } else {
          const res = await api.get(`/playlists/${id}`);
          setPlaylist(res.data);
        }
      } catch (error) {
        console.error('Failed to fetch playlist', error);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchPlaylist();
  }, [id, user]);

  if (loading) return (
    <div className="flex justify-center flex-1 items-center">
      <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary shadow-neon"></div>
    </div>
  );
  if (!playlist) return <div className="p-8 text-center text-light-200">Playlist not found.</div>;

  const isPlaylistPlaying = currentTrack && playlist.tracks?.some(t => t._id === currentTrack._id);

  const handlePlayAll = () => {
    if (!playlist.tracks || playlist.tracks.length === 0) return;
    if (isPlaylistPlaying) {
      togglePlay();
    } else {
      playTrack(playlist.tracks[0], playlist.tracks);
    }
  };

  const removeTrack = async (e, trackId) => {
    e.stopPropagation(); // Prevent playing the track when clicking delete
    try {
      const res = await api.delete(`/playlists/${id}/tracks/${trackId}`);
      setPlaylist(res.data);
    } catch (error) {
      console.error('Failed to remove track from playlist', error);
      alert('Failed to remove track');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header Gradient */}
      <div className="h-80 bg-gradient-to-br from-primary/30 to-dark-100 flex items-end p-8 gap-8 relative border-b border-white/5">
        <div className="absolute inset-0 bg-dark-100/40 backdrop-blur-[2px] pointer-events-none"></div>
        <div className="w-52 h-52 bg-gradient-to-br from-dark-300 to-dark-400 shadow-neon flex items-center justify-center rounded-2xl overflow-hidden shrink-0 relative z-10 border border-white/10 group">
          {playlist.coverUrl ? (
            <img src={playlist.coverUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Playlist Cover" />
          ) : playlist.isLikedCollection ? (
            <Heart size={80} fill="url(#neonGradient)" strokeWidth={0} />
          ) : (
            <Library size={80} className="text-primary drop-shadow-[0_0_15px_rgba(176,38,255,0.8)]" />
          )}

          {/* SVG definitions for gradient fill */}
          <svg width="0" height="0">
            <linearGradient id="neonGradient" x1="100%" y1="100%" x2="0%" y2="0%">
              <stop stopColor="#ff003c" offset="0%" />
              <stop stopColor="#b026ff" offset="100%" />
            </linearGradient>
          </svg>
        </div>
        <div className="flex flex-col gap-3 relative z-10">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-secondary drop-shadow-[0_0_5px_rgba(0,240,255,0.8)]">{playlist.isPublic ? 'Public Playlist' : 'Private Playlist'}</span>
          <h1 className="text-5xl lg:text-7xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white to-light-200 mb-2 py-2 drop-shadow-lg">{playlist.name}</h1>
          <div className="flex items-center gap-2 text-sm font-bold text-light-100">
            {playlist.owner && <span>{playlist.owner.name}</span>}
            <span className="text-secondary px-2">•</span>
            <span className="text-light-200">{playlist.tracks?.length || 0} tracks</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-8 bg-dark-100/90 min-h-[calc(100vh-20rem)] relative">
        <div className="flex items-center gap-6 mb-8 mt-2">
          <button 
            onClick={handlePlayAll}
            className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center hover:scale-110 transition-all duration-300 shadow-neon hover:shadow-[0_0_30px_rgba(176,38,255,0.8)]"
            disabled={!playlist.tracks?.length}
          >
            {isPlaylistPlaying && isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
          </button>
          <button className="text-light-200 hover:text-accent hover:drop-shadow-[0_0_8px_rgba(255,0,60,0.8)] hover:scale-110 transition-all duration-300">
            <Heart size={36} strokeWidth={1.5} />
          </button>
          <button className="text-light-200 hover:text-white hover:scale-110 transition-all duration-300">
            <MoreHorizontal size={36} strokeWidth={1.5} />
          </button>
        </div>

        {/* Tracks List */}
        <div className="w-full text-light-200 text-sm mt-10 relative z-10">
          <div className="grid grid-cols-[auto_1fr_auto_auto] gap-6 px-6 py-3 border-b border-white/5 mb-4 sticky top-20 bg-dark-100/95 backdrop-blur-md z-10 text-xs font-bold tracking-wider uppercase">
            <div className="w-8 text-center text-light-200">#</div>
            <div className="text-light-200">Title</div>
            <div className="pr-4"><Clock size={16} className="text-light-200" /></div>
            <div className="w-8"></div>
          </div>
          
          <div className="flex flex-col gap-2 relative">
            {playlist.tracks?.length > 0 ? playlist.tracks.map((track, idx) => {
              const isActive = currentTrack?._id === track._id;
              const isOwner = user && playlist.owner && user._id === (playlist.owner._id || playlist.owner);
              const isCollaborator = user && playlist.collaborators?.some(c => (c._id || c) === user._id);
              const canEdit = isOwner || isCollaborator;

              return (
                <div 
                  key={`${track._id}-${idx}`} 
                  className={`grid grid-cols-[auto_1fr_auto_auto] gap-6 px-6 py-3 rounded-xl hover:bg-dark-300/50 group cursor-pointer transition-colors border border-transparent hover:border-white/5 ${isActive ? 'bg-primary/10 border-primary/30' : ''}`}
                  onClick={() => playTrack(track, playlist.tracks)}
                >
                  <div className="w-8 flex items-center justify-center font-medium">
                    <span className={`group-hover:hidden ${isActive ? 'text-primary drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]' : ''}`}>{idx + 1}</span>
                    <Play size={16} fill="currentColor" className={`hidden group-hover:block ${isActive ? 'text-primary' : 'text-white'}`} />
                  </div>
                  <div className="flex items-center gap-4">
                    <img src={track.coverUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=64&auto=format&fit=crop'} alt="" className="w-12 h-12 object-cover rounded-md shadow-lg" />
                    <div>
                      <div className={`font-bold text-base mb-0.5 ${isActive ? 'text-primary drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]' : 'text-white group-hover:text-primary transition-colors'}`}>{track.title}</div>
                      <div className="text-light-200 text-sm">{track.artist?.name || 'Unknown Artist'}</div>
                    </div>
                  </div>
                  <div className="flex items-center font-medium opacity-70 group-hover:opacity-100 transition-opacity pr-4">
                    {Math.floor((track.duration || 0) / 60)}:{(Math.floor((track.duration || 0) % 60)).toString().padStart(2, '0')}
                  </div>
                  <div className="w-8 flex items-center justify-center">
                    {!playlist.isLikedCollection && canEdit && (
                      <button 
                        onClick={(e) => removeTrack(e, track._id)}
                        className="opacity-0 group-hover:opacity-100 hover:text-accent transition-all p-2 rounded-full hover:bg-accent/10"
                        title="Remove from playlist"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-20 text-light-200 bg-dark-300/30 rounded-2xl border border-dashed border-white/10">
                <div className="text-lg font-medium text-white mb-2">It's a bit quiet here...</div>
                <div className="text-sm">No tracks added to this playlist yet.</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlaylistPage;
