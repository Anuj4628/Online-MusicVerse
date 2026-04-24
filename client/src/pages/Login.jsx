import { useState, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data, res.data.token);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await api.post('/auth/google', { credential: credentialResponse.credential });
      login(res.data, res.data.token);
      navigate(from, { replace: true });
    } catch (err) {
      setError('Google login failed');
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
          <div className="absolute inset-0 bg-primary/30 rounded-full blur-xl scale-150 opacity-50 group-hover:opacity-100 transition-opacity duration-500"></div>
          <div className="w-16 h-16 rounded-full bg-dark-200 border-2 border-primary shadow-neon flex items-center justify-center text-primary font-black text-3xl relative z-10">M</div>
        </div>
        <h2 className="text-center text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary drop-shadow-md">Log in to MusicVerse</h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-dark-200/80 backdrop-blur-md py-10 px-6 shadow-2xl sm:rounded-3xl sm:px-12 border border-white/10 relative overflow-hidden">
          {/* Internal Glow */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-secondary to-accent"></div>

          <div className="mb-8 flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google login failed')}
              theme="filled_black"
              shape="pill"
            />
          </div>

          <div className="relative mb-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-dark-200 text-light-200 font-bold uppercase tracking-wider text-xs">Or continue with</span>
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && <div className="bg-accent/10 border border-accent/50 text-accent text-sm rounded-lg p-4 font-bold shadow-[0_0_10px_rgba(255,0,60,0.2)]">{error}</div>}
            
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-100 mb-2">Email address</label>
              <input
                type="email"
                required
                className="input-field shadow-inner focus:shadow-neon"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-light-100 mb-2">Password</label>
              <input
                type="password"
                required
                className="input-field shadow-inner focus:shadow-neon"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-3.5 px-4 rounded-full text-sm font-black tracking-wider uppercase text-white transition-all duration-300 ${loading ? 'bg-dark-300 text-light-200 cursor-not-allowed' : 'btn-primary shadow-neon hover:shadow-[0_0_20px_rgba(176,38,255,0.6)]'}`}
            >
              {loading ? 'Authenticating...' : 'Initialize Session'}
            </button>
          </form>

          <div className="mt-8 text-center text-sm border-t border-white/5 pt-6">
            <span className="text-light-200 font-medium">New to the network? </span>
            <Link to="/register" className="font-bold text-white hover:text-secondary transition-colors drop-shadow-[0_0_5px_rgba(0,240,255,0.5)]">
              Register Node
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
