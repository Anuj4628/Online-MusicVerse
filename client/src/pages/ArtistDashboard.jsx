import { useState, useEffect } from 'react';
import api from '../api/axios';
import { BarChart3, Users, PlayCircle, Heart } from 'lucide-react';

const ArtistDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard/artist');
        setStats(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="p-8 text-primary">Loading Analytics...</div>;
  if (!stats) return <div className="p-8">Error loading data.</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-4xl font-black mb-10 flex items-center gap-4 text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
        <BarChart3 className="text-primary drop-shadow-[0_0_8px_rgba(176,38,255,0.8)]" size={40} /> Artist Analytics
      </h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {[
          { label: 'Total Streams', value: stats.totalPlays, icon: PlayCircle, color: 'text-secondary', shadow: 'shadow-neon-cyan', bg: 'bg-secondary/10 border-secondary/20' },
          { label: 'Total Listeners', value: stats.totalFollowers, icon: Users, color: 'text-green-400', shadow: 'shadow-[0_0_10px_rgba(74,222,128,0.5)]', bg: 'bg-green-500/10 border-green-500/20' },
          { label: 'Total Likes', value: stats.totalLikes, icon: Heart, color: 'text-accent', shadow: 'shadow-[0_0_10px_rgba(255,0,60,0.5)]', bg: 'bg-accent/10 border-accent/20' },
          { label: 'Total Tracks', value: stats.totalTracks, icon: BarChart3, color: 'text-primary', shadow: 'shadow-neon', bg: 'bg-primary/10 border-primary/20' }
        ].map((card, i) => (
          <div key={i} className="bg-dark-200/80 p-6 rounded-2xl border border-white/5 flex items-center gap-5 hover:border-white/20 transition-all duration-300 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${card.bg} ${card.color} ${card.shadow} group-hover:scale-110 transition-transform duration-300 relative z-10`}>
              <card.icon size={28} />
            </div>
            <div className="relative z-10">
              <p className="text-light-200 text-xs font-bold uppercase tracking-wider mb-1">{card.label}</p>
              <h3 className={`text-4xl font-black ${card.color}`}>{card.value.toLocaleString()}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top Tracks */}
        <div className="lg:col-span-2 bg-dark-200/80 p-8 rounded-3xl border border-white/5 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
          
          <h2 className="text-2xl font-black mb-6 text-white tracking-wide relative z-10">Top Performing Signals</h2>
          <div className="space-y-4 relative z-10">
            {stats.topTracks?.length > 0 ? stats.topTracks.map((track, idx) => (
              <div key={track._id} className="flex items-center justify-between p-4 bg-dark-300/50 hover:bg-dark-300 rounded-xl border border-transparent hover:border-white/10 transition-all duration-300 group">
                <div className="flex items-center gap-5">
                  <span className="text-primary font-black text-xl w-6 drop-shadow-md">{idx + 1}</span>
                  <span className="font-bold text-white text-lg group-hover:text-secondary transition-colors truncate max-w-[200px] sm:max-w-xs">{track.title}</span>
                </div>
                <div className="flex items-center gap-8 text-sm font-bold tracking-wider">
                  <span className="text-secondary flex items-center gap-2 drop-shadow-[0_0_5px_rgba(0,240,255,0.5)]"><PlayCircle size={18} /> {track.playCount.toLocaleString()}</span>
                  <span className="text-accent flex items-center gap-2 drop-shadow-[0_0_5px_rgba(255,0,60,0.5)]"><Heart size={18} /> {track.likes}</span>
                </div>
              </div>
            )) : <div className="text-light-200 py-8 text-center bg-dark-300/30 rounded-xl border border-dashed border-white/10">No signals broadcasted yet.</div>}
          </div>
        </div>

        {/* Demographics / Genres */}
        <div className="bg-dark-200/80 p-8 rounded-3xl border border-white/5 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
          
          <h2 className="text-2xl font-black mb-8 text-white tracking-wide relative z-10">Audience by Genre</h2>
          <div className="space-y-6 relative z-10">
            {Object.entries(stats.genreDistribution || {}).map(([genre, count]) => {
              const max = Math.max(...Object.values(stats.genreDistribution));
              const percentage = Math.round((count / max) * 100);
              return (
                <div key={genre} className="group">
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-white font-bold group-hover:text-primary transition-colors tracking-wide">{genre}</span>
                    <span className="text-light-100 font-bold">{count} <span className="text-light-200 font-normal">listens</span></span>
                  </div>
                  <div className="h-3 w-full bg-dark-400/80 rounded-full overflow-hidden border border-white/5 relative">
                    <div className="absolute inset-0 bg-dark-300 z-0"></div>
                    <div className="h-full bg-gradient-to-r from-primary to-secondary rounded-full relative z-10 transition-all duration-1000 group-hover:shadow-[0_0_10px_rgba(176,38,255,0.8)]" style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
            {Object.keys(stats.genreDistribution || {}).length === 0 && (
               <div className="text-light-200 py-8 text-center bg-dark-300/30 rounded-xl border border-dashed border-white/10">No audience data available.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArtistDashboard;
