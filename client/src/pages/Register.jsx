import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', formData);
      login(res.data, res.data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay pointer-events-none"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center mb-10 relative z-10">
        <div className="relative group mb-6">
          <div className="absolute inset-0 bg-secondary/30 rounded-full blur-xl scale-150 opacity-50 group-hover:opacity-100 transition-opacity duration-500"></div>
          <div className="w-16 h-16 rounded-full bg-dark-200 border-2 border-secondary shadow-neon-cyan flex items-center justify-center text-secondary font-black text-3xl relative z-10">M</div>
        </div>
        <h2 className="text-center text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-secondary to-primary drop-shadow-md">Initialize Connection</h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-dark-200/80 backdrop-blur-md py-10 px-6 shadow-2xl sm:rounded-3xl sm:px-12 border border-white/10 relative overflow-hidden">
          {/* Internal Glow */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-secondary via-primary to-accent"></div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && <div className="bg-accent/10 border border-accent/50 text-accent text-sm rounded-lg p-4 font-bold shadow-[0_0_10px_rgba(255,0,60,0.2)]">{error}</div>}
            
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-100 mb-2">Communication Identity</label>
              <input
                type="email"
                required
                className="input-field shadow-inner focus:shadow-neon"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-100 mb-2">Access Key</label>
              <input
                type="password"
                required
                className="input-field shadow-inner focus:shadow-neon"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                placeholder="Create a password"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-100 mb-2">Display Designation</label>
              <input
                type="text"
                required
                className="input-field shadow-inner focus:shadow-neon"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Enter a profile name"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-100 mb-2">Network Protocol</label>
              <select
                className="input-field appearance-none cursor-pointer shadow-inner focus:shadow-neon text-white"
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
              >
                <option value="user">Music Listener</option>
                <option value="artist">Artist / Musician</option>
                <option value="podcaster">Podcaster</option>
                <option value="company">Label / Company</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-3.5 px-4 rounded-full text-sm font-black tracking-wider uppercase text-white transition-all duration-300 ${loading ? 'bg-dark-300 text-light-200 cursor-not-allowed' : 'btn-primary shadow-neon hover:shadow-[0_0_20px_rgba(176,38,255,0.6)]'}`}
            >
              {loading ? 'Processing...' : 'Establish Node'}
            </button>
          </form>

          <div className="mt-8 text-center text-sm border-t border-white/5 pt-6">
            <span className="text-light-200 font-medium">Already connected? </span>
            <Link to="/login" className="font-bold text-white hover:text-primary transition-colors drop-shadow-[0_0_5px_rgba(176,38,255,0.5)]">
              Authenticate
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
