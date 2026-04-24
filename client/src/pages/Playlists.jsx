import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Library, Heart } from 'lucide-react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import AddToPlaylistModal from '../components/tracks/AddToPlaylistModal';

const Playlists = () => {
  const { user } = useContext(AuthContext);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchPlaylists();
  }, []);

  const fetchPlaylists = async () => {
    try {
      const res = await api.get('/playlists/my');
      setPlaylists(res.data);
    } catch (error) {
      console.error('Failed to fetch playlists:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 pb-24">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Your Library</h1>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} /> Create Playlist
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          
          {/* Liked Songs Card - Special Case */}
          <Link 
            to="/playlists/liked" 
            className="group relative bg-gradient-to-br from-indigo-600 to-purple-800 p-6 rounded-xl border border-white/5 hover:border-primary/50 hover:shadow-neon hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-end min-h-[220px]"
          >
            <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors"></div>
            <div className="relative z-10">
              <div className="mb-4">
                <Heart size={48} fill="white" className="drop-shadow-lg" />
              </div>
              <h3 className="font-bold text-2xl text-white drop-shadow-md mb-1">Liked Songs</h3>
              <p className="text-white/80 text-sm">{user?.likedTracks?.length || 0} liked tracks</p>
            </div>
          </Link>

          {/* User's Playlists */}
          {playlists.map(playlist => (
            <Link 
              key={playlist._id} 
              to={`/playlists/${playlist._id}`}
              className="group relative bg-dark-200 p-4 rounded-xl border border-white/5 hover:border-primary/50 hover:shadow-neon hover:-translate-y-1 transition-all duration-300 cursor-pointer"
            >
              <div className="relative aspect-square mb-4 drop-shadow-xl bg-dark-300 rounded-lg flex items-center justify-center overflow-hidden">
                {playlist.coverUrl ? (
                  <img src={playlist.coverUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={playlist.name} />
                ) : (
                  <Library size={48} className="text-dark-400 group-hover:text-primary transition-colors duration-300" />
                )}
                
                {/* SVG definitions for neon border glow */}
                <div className="absolute inset-0 border border-white/10 group-hover:border-primary/50 rounded-lg transition-colors pointer-events-none"></div>
              </div>
              
              <div>
                <h3 className="font-bold text-white group-hover:text-primary transition-colors truncate">{playlist.name}</h3>
                <p className="text-sm text-light-200 mt-1">{playlist.tracks?.length || 0} tracks</p>
              </div>
            </Link>
          ))}
          
        </div>
      )}

      {/* We reuse the AddToPlaylistModal but pass no trackId just to Create a playlist */}
      {showCreateModal && <AddToPlaylistModal trackId={null} onClose={() => { setShowCreateModal(false); fetchPlaylists(); }} />}
    </div>
  );
};

export default Playlists;
