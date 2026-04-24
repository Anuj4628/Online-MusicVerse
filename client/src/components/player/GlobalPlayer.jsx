import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlayerContext } from '../../context/PlayerContext';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Lock, Crown } from 'lucide-react';
import Waveform from './Waveform';

const formatTime = (time) => {
  if (isNaN(time)) return '0:00';
  const mins = Math.floor(time / 60);
  const secs = Math.floor(time % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const GlobalPlayer = () => {
  const { 
    currentTrack, 
    isPlaying, 
    playNext, 
    playPrevious, 
    togglePlay, 
    progress, 
    duration, 
    seek, 
    analyser, 
    volume, 
    changeVolume,
    isFreeUser,
    showUpgradePopup,
    setShowUpgradePopup,
    PREVIEW_LIMIT
  } = useContext(PlayerContext);

  const navigate = useNavigate();

  if (!currentTrack) return null;

  const displayDuration = currentTrack.duration || duration;
  const effectiveMax = isFreeUser ? Math.min(duration, PREVIEW_LIMIT) : duration;

  const visualProgress = duration > 0 && displayDuration > 0 
    ? (progress / duration) * displayDuration 
    : progress;

  return (
    <>
      <div className="fixed bottom-0 left-0 w-full h-[90px] bg-dark-100/90 backdrop-blur-xl border-t border-white/10 px-6 flex items-center justify-between z-50 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        {/* Background Glow */}
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>

        {/* Track Info */}
        <div className="flex items-center gap-4 w-1/4 min-w-[200px]">
          <div className="relative group">
            <div className="absolute inset-0 bg-primary/20 blur-md scale-110 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <img 
              src={currentTrack.coverImage || currentTrack.coverUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=150&auto=format&fit=crop'} 
              alt={currentTrack.title} 
              className="w-16 h-16 rounded-lg shadow-neon object-cover relative z-10 border border-white/10"
            />
          </div>
          <div className="flex flex-col truncate">
            <span className="text-white text-base font-bold truncate hover:text-primary transition-colors cursor-pointer drop-shadow-md">{currentTrack.title}</span>
            <div className="flex items-center gap-2">
              <span className="text-light-200 text-sm truncate hover:text-secondary transition-colors cursor-pointer">{currentTrack.artist?.name}</span>
              {isFreeUser && (
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30 whitespace-nowrap">
                  <Lock size={9} />
                  Preview
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Controls & Scrubber */}
        <div className="flex flex-col items-center flex-1 max-w-2xl px-8">
          <div className="flex items-center gap-8 mb-2">
            <button onClick={playPrevious} className="text-light-200 hover:text-secondary hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.8)] transition-all">
              <SkipBack size={22} fill="currentColor" />
            </button>
            <button 
              onClick={togglePlay} 
              className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center hover:scale-110 transition-all duration-300 shadow-neon hover:shadow-[0_0_20px_rgba(176,38,255,0.8)] border border-primary/50"
            >
              {isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" className="ml-1" />}
            </button>
            <button onClick={playNext} className="text-light-200 hover:text-secondary hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.8)] transition-all">
              <SkipForward size={22} fill="currentColor" />
            </button>
          </div>
          
          <div className="flex items-center gap-3 w-full text-xs font-bold font-mono tracking-wider text-light-200">
            <span className="w-10 text-right">{formatTime(visualProgress)}</span>
            <div className="flex-1 relative group flex items-center h-4">
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={progress}
                onChange={(e) => seek(Number(e.target.value))}
                className="w-full h-1.5 bg-dark-400/50 rounded-full appearance-none outline-none cursor-pointer z-10 bg-transparent
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                  [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full 
                  hover:[&::-webkit-slider-thumb]:bg-primary hover:[&::-webkit-slider-thumb]:shadow-neon
                  hover:[&::-webkit-slider-thumb]:scale-125 transition-all"
              />
              {/* Custom Track Background */}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 w-full bg-dark-400 rounded-full overflow-hidden pointer-events-none border border-white/5">
                <div 
                  className="h-full bg-gradient-to-r from-secondary to-primary relative" 
                  style={{ width: `${duration > 0 ? (progress / duration) * 100 : 0}%` }}
                >
                  <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-white/30 to-transparent"></div>
                </div>
              </div>
              {/* Preview limit marker for free users */}
              {isFreeUser && duration > 0 && (
                <div 
                  className="absolute top-1/2 -translate-y-1/2 w-0.5 h-4 bg-amber-400 z-20 pointer-events-none rounded-full shadow-[0_0_6px_rgba(245,158,11,0.8)]"
                  style={{ left: `${(PREVIEW_LIMIT / duration) * 100}%` }}
                  title="Free plan preview limit"
                ></div>
              )}
            </div>
            <span className="w-10">{formatTime(displayDuration)}</span>
          </div>
        </div>

        {/* Waveform & Volume */}
        <div className="flex items-center justify-end gap-6 w-1/4 min-w-[200px]">
          <div className="hidden lg:block opacity-70 hover:opacity-100 transition-opacity">
            <Waveform analyser={analyser} isPlaying={isPlaying} />
          </div>
          
          <div className="flex items-center gap-3 w-32 group">
            <button onClick={() => changeVolume(volume === 0 ? 0.8 : 0)} className="text-light-200 hover:text-secondary transition-colors">
              {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <div className="flex-1 relative flex items-center h-4">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                className="w-full h-1.5 bg-transparent rounded-full appearance-none outline-none cursor-pointer z-10
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 
                  [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full 
                  group-hover:[&::-webkit-slider-thumb]:bg-secondary group-hover:[&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,240,255,0.8)]
                  transition-all"
              />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 w-full bg-dark-400 rounded-full overflow-hidden pointer-events-none border border-white/5">
                <div 
                  className="h-full bg-secondary" 
                  style={{ width: `${volume * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade Popup Overlay */}
      {showUpgradePopup && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="relative bg-dark-200 border border-white/10 rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl overflow-hidden">
            {/* Decorative glow */}
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-secondary/20 rounded-full blur-3xl pointer-events-none"></div>
            
            <div className="relative z-10 text-center">
              {/* Icon */}
              <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center shadow-neon rotate-12 hover:rotate-0 transition-transform duration-500">
                <Crown size={40} className="text-white -rotate-12" />
              </div>

              <h2 className="text-3xl font-black text-white mb-3 tracking-tight">
                Unlock Full Tracks
              </h2>
              <p className="text-light-200 mb-8 leading-relaxed">
                You've reached the <span className="text-amber-400 font-bold">30-second preview limit</span> on the Free plan. 
                Upgrade to <span className="text-primary font-bold">Premium</span> or <span className="text-secondary font-bold">Pro</span> for unlimited, 
                full-length streaming.
              </p>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => { setShowUpgradePopup(false); navigate('/subscription'); }}
                  className="w-full py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.02] transition-all duration-300 text-lg tracking-wide"
                >
                  Upgrade Now — From $9.99/mo
                </button>
                <button 
                  onClick={() => setShowUpgradePopup(false)}
                  className="w-full py-3 bg-dark-300 text-light-200 font-medium rounded-xl hover:bg-dark-400 hover:text-white transition-all duration-300 border border-white/5"
                >
                  Continue with Preview
                </button>
              </div>

              <p className="text-xs text-light-200/50 mt-4">
                No credit card required • Cancel anytime
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GlobalPlayer;
