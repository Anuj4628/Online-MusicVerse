import { useState, useEffect } from 'react';
import { X, Plus, Check } from 'lucide-react';
import api from '../../api/axios';

const AddToPlaylistModal = ({ trackId, onClose }) => {
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [creating, setCreating] = useState(false);
  const [addedPlaylists, setAddedPlaylists] = useState(new Set());

  useEffect(() => {
    fetchPlaylists();
  }, []);

  const fetchPlaylists = async () => {
    try {
      const res = await api.get('/playlists/my');
      setPlaylists(res.data);
      
      // Determine which playlists already have this track
      const alreadyAdded = new Set();
      res.data.forEach(playlist => {
        if (playlist.tracks.some(t => t._id === trackId || t === trackId)) {
          alreadyAdded.add(playlist._id);
        }
      });
      setAddedPlaylists(alreadyAdded);
    } catch (err) {
      console.error('Error fetching playlists:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    
    setCreating(true);
    try {
      const res = await api.post('/playlists', { name: newPlaylistName, isPublic: true });
      setPlaylists([res.data, ...playlists]);
      setShowCreate(false);
      setNewPlaylistName('');
      
      // Automatically add track to the new playlist
      await handleAddToPlaylist(res.data._id);
    } catch (err) {
      console.error('Error creating playlist:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleAddToPlaylist = async (playlistId) => {
    if (addedPlaylists.has(playlistId)) return; // Already added
    
    try {
      await api.post(`/playlists/${playlistId}/tracks`, { trackId });
      setAddedPlaylists(prev => new Set([...prev, playlistId]));
    } catch (err) {
      console.error('Error adding track to playlist:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-dark-200 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl shadow-primary/20 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
            Save to Playlist
          </h2>
          <button onClick={onClose} className="text-light-200 hover:text-white transition-colors hover:bg-white/10 p-2 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-96 overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="text-center text-primary py-8">Loading playlists...</div>
          ) : (
            <div className="space-y-3">
              {showCreate ? (
                <form onSubmit={handleCreatePlaylist} className="mb-4 bg-dark-300/50 p-4 rounded-xl border border-primary/30">
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="New Playlist Name"
                    className="w-full bg-dark-400 text-white rounded-lg px-4 py-3 mb-3 border border-transparent focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-light-200/50"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-light-200 hover:text-white">
                      Cancel
                    </button>
                    <button type="submit" disabled={creating} className="btn-primary text-sm py-2 px-5 shadow-neon">
                      {creating ? 'Creating...' : 'Create'}
                    </button>
                  </div>
                </form>
              ) : (
                <button 
                  onClick={() => setShowCreate(true)}
                  className="w-full flex items-center gap-3 p-4 rounded-xl border border-dashed border-light-200/30 text-light-200 hover:text-white hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <div className="w-10 h-10 rounded-lg bg-dark-300 flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                    <Plus size={20} />
                  </div>
                  <span className="font-medium">Create New Playlist</span>
                </button>
              )}

              <div className="w-full h-px bg-white/5 my-4"></div>

              {playlists.length > 0 ? playlists.map(playlist => {
                const isAdded = addedPlaylists.has(playlist._id);
                return (
                  <div 
                    key={playlist._id}
                    onClick={() => handleAddToPlaylist(playlist._id)}
                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                      isAdded ? 'bg-primary/10 border border-primary/30' : 'hover:bg-dark-300 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-md bg-dark-400 flex items-center justify-center overflow-hidden shrink-0">
                        {playlist.coverUrl ? (
                          <img src={playlist.coverUrl} alt={playlist.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-bold text-light-200">{playlist.name[0]}</span>
                        )}
                      </div>
                      <div className="truncate">
                        <div className={`font-semibold text-base truncate ${isAdded ? 'text-primary' : 'text-white'}`}>{playlist.name}</div>
                        <div className="text-xs text-light-200">{playlist.tracks?.length || 0} tracks</div>
                      </div>
                    </div>
                    
                    {isAdded && (
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-black mr-2 shadow-neon">
                        <Check size={16} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                );
              }) : (
                <div className="text-center text-light-200 py-6">You don't have any playlists yet.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddToPlaylistModal;
