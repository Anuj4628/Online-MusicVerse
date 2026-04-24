import { useState, useEffect, useContext } from 'react';
import { PlayerContext } from '../context/PlayerContext';
import api from '../api/axios';

const Explore = () => {
  const [recommended, setRecommended] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const { playTrack, currentTrack, isPlaying, togglePlay } = useContext(PlayerContext);

  useEffect(() => {
    const fetchExploreData = async () => {
      try {
        const [recRes, trendRes, recentRes] = await Promise.all([
          api.get('/recommendations/for-you'),
          api.get('/recommendations/trending'),
          api.get('/recommendations/recent')
        ]);
        
        setRecommended(recRes.data);
        setTrending(trendRes.data);
        setRecentlyPlayed(recentRes.data);
      } catch (error) {
        console.error("Error fetching explore data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchExploreData();
  }, []);

  const TrackCard = ({ track, list }) => {
    const isCurrentTrack = currentTrack?._id === track._id;

    return (
      <div 
        className="group relative bg-dark-200 p-4 rounded-xl hover:bg-dark-300 transition-all duration-300 w-48 flex-shrink-0 cursor-pointer text-left"
        onClick={() => playTrack(track, list)}
      >
        <div className="relative w-full aspect-square mb-4 rounded-md overflow-hidden shadow-lg group-hover:shadow-neon transition-shadow">
          <img src={track.coverImage || track.coverUrl || `https://ui-avatars.com/api/?name=${track.title}&background=random`} alt={track.title} className="w-full h-full object-cover" />
          
          <div className={`absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity ${isCurrentTrack ? 'opacity-100' : ''}`}>
            <button 
              className="bg-primary text-white p-3 rounded-full hover:scale-105 transition-transform shadow-neon"
              onClick={(e) => {
                e.stopPropagation();
                if (isCurrentTrack) {
                  togglePlay();
                } else {
                  playTrack(track, list);
                }
              }}
            >
              {isCurrentTrack && isPlaying ? (
                <svg xmlns="http://www.w3.org/w0000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/w0000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </button>
          </div>
        </div>
        
        <h3 className="font-bold text-white truncate text-sm">{track.title}</h3>
        <p className="text-light-200 text-xs truncate mt-1">{track.artist?.name || 'Unknown Artist'}</p>
      </div>
    );
  };

  const Section = ({ title, tracks }) => {
    if (!tracks || tracks.length === 0) return null;
    
    return (
      <div className="mb-10">
        <h2 className="text-2xl font-black mb-4 flex items-center">
          {title}
          <span className="ml-4 h-[1px] flex-1 bg-gradient-to-r from-white/10 to-transparent"></span>
        </h2>
        <div className="flex overflow-x-auto gap-6 pb-4 scrollbar-hide">
          {tracks.map(track => (
            <TrackCard key={track._id} track={track} list={tracks} />
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-neon"></div>
      </div>
    );
  }

  return (
    <div className="p-8 pb-24 h-full relative overflow-y-auto">
      {/* Hero Header */}
      <div className="mb-12 relative rounded-3xl overflow-hidden bg-gradient-to-br from-dark-200 to-dark-100 border border-white/5 p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] pointer-events-none"></div>
        
        <div className="relative z-10">
          <h1 className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-light-200 mb-4 tracking-tight">
            Explore MusicVerse
          </h1>
          <p className="text-lg text-light-200 max-w-2xl">
            Dive into endless streams of new music handpicked for your frequency. Discover Bollywood hits, Lofi chillers, and everything in between.
          </p>
        </div>
      </div>

      <Section title="Recommended for You" tracks={recommended} />
      <Section title="Trending Globally" tracks={trending} />
      <Section title="Recently Played" tracks={recentlyPlayed} />
      
      {(!recommended.length && !trending.length && !recentlyPlayed.length) && (
        <div className="text-center py-20 text-light-200">
          <p>Not enough data yet. Run the seeder and play some tracks!</p>
        </div>
      )}
    </div>
  );
};

export default Explore;
