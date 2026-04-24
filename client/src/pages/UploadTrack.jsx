import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Music, Image as ImageIcon } from 'lucide-react';
import api from '../api/axios';

const UploadTrack = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [audioFile, setAudioFile] = useState(null);
  
  const [formData, setFormData] = useState({
    title: '',
    genre: 'Pop',
    mood: '',
    tags: '',
    description: '',
    isPublic: true
  });

  const genres = ['Pop', 'Hip Hop', 'R&B', 'Rock', 'Bollywood', 'Hollywood', 'South Indian', 'Electronic', 'Jazz', 'Classical', 'Country', 'Lo-Fi', 'Other'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!audioFile) {
      setError('Please select an audio file');
      return;
    }

    setLoading(true);
    setError('');

    const data = new FormData();
    data.append('audio', audioFile);
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });

    try {
      await api.post('/songs', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      navigate('/profile');
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Upload New Track</h1>

      <form onSubmit={handleSubmit} className="bg-dark-200 p-8 rounded-xl border border-white/5 space-y-6">
        {error && <div className="bg-red-500/10 text-red-500 p-3 rounded-md">{error}</div>}

        {/* File Upload Zone */}
        <div className="border-2 border-dashed border-dark-400 rounded-xl p-8 flex flex-col items-center justify-center bg-dark-300/50 hover:bg-dark-300 transition relative">
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setAudioFile(e.target.files[0])}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <Upload size={48} className="text-light-200 mb-4" />
          <p className="text-white font-medium text-lg mb-1">
            {audioFile ? audioFile.name : 'Drag and drop your audio file'}
          </p>
          <p className="text-light-200 text-sm">MP3, WAV, FLAC, AAC up to 50MB</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-light-200 mb-2">Track Title *</label>
              <input
                type="text"
                required
                className="input-field"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="Name your track"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-light-200 mb-2">Genre *</label>
                <select
                  className="input-field appearance-none"
                  value={formData.genre}
                  onChange={(e) => setFormData({...formData, genre: e.target.value})}
                >
                  {genres.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-light-200 mb-2">Mood</label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.mood}
                  onChange={(e) => setFormData({...formData, mood: e.target.value})}
                  placeholder="e.g. Chill, Energetic"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-light-200 mb-2">Tags</label>
              <input
                type="text"
                className="input-field"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                placeholder="Comma separated tags"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-light-200 mb-2">Description</label>
              <textarea
                className="input-field h-32 resize-none"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Describe your track..."
              />
            </div>

            <div className="flex items-center mt-4">
              <input
                type="checkbox"
                id="isPublic"
                checked={formData.isPublic}
                onChange={(e) => setFormData({...formData, isPublic: e.target.checked})}
                className="w-4 h-4 text-primary bg-dark-300 border-dark-400 rounded focus:ring-primary focus:ring-2"
              />
              <label htmlFor="isPublic" className="ml-2 text-sm text-light-200 cursor-pointer">
                Make this track public
              </label>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-white/5 flex justify-end gap-4">
          <button type="button" onClick={() => navigate(-1)} className="px-6 py-2 text-white font-medium hover:underline">
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !audioFile}
            className={`btn-primary ${loading || !audioFile ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? 'Uploading...' : 'Upload Track'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UploadTrack;
