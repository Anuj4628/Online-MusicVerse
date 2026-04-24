import { useContext, useState } from 'react';
import { Play, Pause, Heart, MoreHorizontal, PlusSquare } from 'lucide-react';
import { PlayerContext } from '../../context/PlayerContext';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';
import AddToPlaylistModal from './AddToPlaylistModal';

const TrackCard = ({ track, tracksList = [] }) => {
  const { currentTrack, isPlaying, playTrack, togglePlay } = useContext(PlayerContext);
  const { user } = useContext(AuthContext);
  const [isLiked, setIsLiked] = useState(user?.likedTracks?.includes(track._id));
  const [showDropdown, setShowDropdown] = useState(false);
  const [showModal, setShowModal] = useState(false);
  
  const isCurrent = currentTrack?._id === track._id;

  const handlePlay = (e) => {
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, tracksList);
    }
  };

  const handleLike = async (e) => {
    e.stopPropagation();
    try {
      const res = await api.put(`/tracks/${track._id}/like`);
      setIsLiked(res.data.liked);
    } catch (error) {
      console.error('Error liking track:', error);
    }
  };

  const handleOpenModal = (e) => {
    e.stopPropagation();
    setShowDropdown(false);
    setShowModal(true);
  };

  return (
    <>
    <div className="group relative bg-dark-200 p-4 rounded-xl border border-white/5 hover:border-primary/50 hover:shadow-neon hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden pb-12">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>

      <div className="relative aspect-square mb-4 drop-shadow-2xl">
        <img 
          src={track.coverImage || track.coverUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=300&auto=format&fit=crop'} 
          alt={track.title} 
          className="w-full h-full object-cover rounded-lg shadow-lg group-hover:shadow-neon-cyan transition-shadow duration-300"
        />
        
        {/* Play Button Overlay */}
        <button 
          onClick={handlePlay}
          className={`absolute bottom-3 right-3 w-12 h-12 rounded-full bg-secondary text-dark-100 flex items-center justify-center shadow-lg transition-all duration-300 ${isCurrent ? 'opacity-100 translate-y-0 shadow-neon-cyan' : 'opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 hover:scale-110 hover:shadow-neon-cyan'}`}
        >
          {isCurrent && isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
        </button>
      </div>

      <div className="flex justify-between items-start relative z-10 w-full pr-1">
        <div className="flex-1 truncate pr-2">
          <h3 className={`font-bold truncate text-base ${isCurrent ? 'text-secondary drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]' : 'text-white group-hover:text-primary transition-colors'}`}>
            {track.title}
          </h3>
          <p className="text-xs font-medium text-light-200 truncate mt-1 hover:text-white transition-colors">
            {track.artist?.name || 'Unknown Artist'}
          </p>
        </div>
      </div>
      
      {/* Actions row floating absolute at bottom */}
      <div className="absolute bottom-3 left-4 right-4 flex justify-between items-center z-20">
        <button onClick={handleLike} className={`${isLiked ? 'text-accent drop-shadow-[0_0_8px_rgba(255,0,60,0.8)]' : 'text-light-200 hover:text-accent'} transition-all duration-300 hover:scale-110`}>
          <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
        </button>

        <div className="relative">
          <button 
            onClick={(e) => { e.stopPropagation(); setShowDropdown(!showDropdown); }} 
            className="text-light-200 hover:text-white transition-colors p-1"
          >
           <MoreHorizontal size={20} />
          </button>

          {showDropdown && (
            <>
              <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setShowDropdown(false); }}></div>
              <div className="absolute bottom-full right-0 mb-2 w-48 bg-dark-300 border border-white/10 rounded-lg shadow-2xl overflow-hidden z-20 animate-in fade-in slide-in-from-bottom-2">
                <button 
                  onClick={handleOpenModal}
                  className="w-full text-left px-4 py-3 flex items-center gap-3 text-sm text-light-100 hover:bg-primary/20 hover:text-primary transition-colors cursor-pointer"
                >
                  <PlusSquare size={16} /> Save to Playlist
                </button>
              </div>
            </>
          )}
        </div>
      </div>

    </div>
    
    {showModal && <AddToPlaylistModal trackId={track._id} onClose={() => setShowModal(false)} />}
    </>
  );
};

export default TrackCard;
