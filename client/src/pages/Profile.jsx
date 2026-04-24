import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import TrackCard from '../components/tracks/TrackCard';
import { Pencil, Upload, Settings, Music, Crown, Shield, Zap, Calendar, ArrowRight } from 'lucide-react';

const Profile = () => {
  const { user } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);

  const currentPlan = user?.subscription?.plan || 'free';
  const expiryDate = user?.subscription?.expiryDate;

  const planConfig = {
    free: { label: 'Free', icon: Shield, gradient: 'from-gray-500 to-gray-600', bg: 'bg-gray-500/15', text: 'text-gray-300', border: 'border-gray-500/30' },
    premium: { label: 'Premium', icon: Crown, gradient: 'from-primary to-purple-600', bg: 'bg-primary/15', text: 'text-primary', border: 'border-primary/30' },
    pro: { label: 'Pro', icon: Zap, gradient: 'from-secondary to-cyan-600', bg: 'bg-secondary/15', text: 'text-secondary', border: 'border-secondary/30' },
  };

  const plan = planConfig[currentPlan] || planConfig.free;
  const PlanIcon = plan.icon;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get(`/users/${user._id}`);
        setProfile(res.data);
        if (['artist', 'podcaster'].includes(res.data.role)) {
          const trackRes = await api.get(`/tracks/artist/${user._id}`);
          setTracks(trackRes.data);
        }
      } catch (error) {
        console.error('Failed to fetch profile', error);
      } finally {
        setLoading(false);
      }
    };
    if (user) fetchProfile();
  }, [user]);

  if (loading) return (
    <div className="flex justify-center py-40">
      <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary shadow-neon"></div>
    </div>
  );
  if (!profile) return null;

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Profile Header */}
      <div className="h-80 bg-gradient-to-br from-primary/20 via-dark-200 to-dark-100 flex items-end p-8 gap-8 relative border-b border-white/5">
        {/* Ambient Grid overlay */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay pointer-events-none"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-dark-100 via-transparent to-transparent"></div>
        
        <div className="relative group z-10">
          <div className="absolute inset-0 rounded-full bg-primary/30 blur-xl scale-110 group-hover:scale-125 transition-transform duration-500"></div>
          <img 
            src={profile.avatar || `https://ui-avatars.com/api/?name=${profile.name}&background=b026ff&color=fff&size=200`} 
            alt={profile.name} 
            className="w-48 h-48 rounded-full shadow-neon object-cover border-4 border-dark-100 relative z-10"
          />
          <div className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300 cursor-pointer z-20 backdrop-blur-sm border-2 border-primary/50">
            <Pencil size={32} className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
          </div>
        </div>
        <div className="flex flex-col gap-3 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black uppercase tracking-[0.3em] text-secondary drop-shadow-[0_0_5px_rgba(0,240,255,0.8)]">Profile • {profile.role}</span>
            {/* Subscription Badge */}
            <span className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider ${plan.bg} ${plan.text} px-3 py-1 rounded-full border ${plan.border}`}>
              <PlanIcon size={11} />
              {plan.label}
            </span>
          </div>
          <h1 className="text-6xl lg:text-8xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-light-100 to-primary/80 mb-2 py-2 drop-shadow-lg">{profile.name}</h1>
          <div className="flex items-center gap-4 text-sm font-bold text-light-100">
            <span className="bg-dark-300/80 px-4 py-1.5 rounded-full border border-white/10 shadow-sm">{profile.followers?.length || 0} Followers</span>
            <span className="bg-dark-300/80 px-4 py-1.5 rounded-full border border-white/10 shadow-sm">{profile.following?.length || 0} Following</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-8 pb-24">
        {/* Subscription Card */}
        <div className={`mb-10 bg-dark-200/60 backdrop-blur-xl border ${plan.border} rounded-2xl p-6 max-w-2xl relative overflow-hidden group hover:border-opacity-50 transition-all duration-300`}>
          <div className={`absolute inset-0 bg-gradient-to-br ${plan.gradient} opacity-[0.03] group-hover:opacity-[0.06] transition-opacity pointer-events-none`}></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${plan.gradient} flex items-center justify-center`}>
                  <PlanIcon size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">
                    {plan.label} Plan
                  </h3>
                  {currentPlan !== 'free' && expiryDate && (
                    <div className="flex items-center gap-1.5 text-xs text-light-200">
                      <Calendar size={11} />
                      <span>
                        Expires {new Date(expiryDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  )}
                  {currentPlan === 'free' && (
                    <p className="text-xs text-light-200">30-second previews only</p>
                  )}
                </div>
              </div>
              <Link 
                to="/subscription"
                className={`flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-xl transition-all duration-300 ${
                  currentPlan === 'free' 
                    ? 'bg-gradient-to-r from-primary to-purple-500 text-white hover:shadow-neon hover:scale-105' 
                    : 'bg-dark-300 text-light-200 border border-white/10 hover:bg-dark-400 hover:text-white'
                }`}
              >
                {currentPlan === 'free' ? (
                  <>Upgrade <ArrowRight size={14} /></>
                ) : (
                  <>Manage Plan</>
                )}
              </Link>
            </div>
            {currentPlan === 'free' && (
              <div className="flex items-center gap-2 text-xs text-amber-400/80 bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/20">
                <Crown size={13} />
                <span>Upgrade to Premium for unlimited full-length streaming</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-4 mb-10">
          <button className="btn-secondary flex items-center gap-2 hover:border-primary/50 hover:shadow-neon transition-all duration-300"><Settings size={18} /> Configure Node</button>
        </div>

        {profile.bio && (
          <div className="mb-12 max-w-3xl bg-dark-200/50 p-6 rounded-2xl border border-white/5 backdrop-blur-sm">
            <h2 className="text-xl font-black mb-4 text-white uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-6 bg-primary rounded-full drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]"></span> About
            </h2>
            <p className="text-light-100 leading-relaxed text-lg">{profile.bio}</p>
          </div>
        )}

        {/* Artist Tracks */}
        {['artist', 'podcaster'].includes(profile.role) && (
          <div>
            <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-4">
              <h2 className="text-2xl font-black tracking-wide text-white flex items-center gap-3">
                <span className="w-3 h-3 bg-secondary rounded-full shadow-[0_0_8px_rgba(0,240,255,0.8)] animate-pulse"></span>
                Transmitted Signals
              </h2>
              <a href="/upload" className="btn-primary flex items-center gap-2 text-sm shadow-neon hover:shadow-[0_0_20px_rgba(176,38,255,0.6)]">
                <Upload size={16} /> Broadcast New
              </a>
            </div>
            {tracks.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8">
                {tracks.map(track => (
                  <TrackCard key={track._id} track={track} tracksList={tracks} />
                ))}
              </div>
            ) : (
              <div className="bg-dark-200/30 p-12 rounded-3xl text-center border border-dashed border-white/10">
                <div className="w-20 h-20 bg-dark-300 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                  <Music size={40} className="text-light-200 opacity-50" />
                </div>
                <h3 className="text-2xl font-bold mb-2 text-white">No signals transmitted</h3>
                <p className="text-light-200 text-sm mb-6 max-w-sm mx-auto">Share your frequencies with the network.</p>
                <a href="/upload" className="btn-primary inline-flex items-center gap-2">
                  <Upload size={18} /> Upload Now
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
