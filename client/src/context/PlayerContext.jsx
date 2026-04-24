import { createContext, useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from './AuthContext';
import api from '../api/axios';

export const PlayerContext = createContext();

export const PlayerProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [showUpgradePopup, setShowUpgradePopup] = useState(false);
  
  const audioRef = useRef(new Audio());

  // Determine user's plan
  const userPlan = user?.subscription?.plan || 'free';
  const isFreeUser = userPlan === 'free';
  const PREVIEW_LIMIT = 30; // seconds

  useEffect(() => {
    const audio = audioRef.current;
    audio.volume = volume;

    const updateProgress = () => {
      const currentTime = audio.currentTime;
      setProgress(currentTime);

      // Free user limitation: stop at 30 seconds
      if (isFreeUser && currentTime >= PREVIEW_LIMIT && !audio.paused) {
        audio.pause();
        audio.currentTime = PREVIEW_LIMIT;
        setIsPlaying(false);
        setShowUpgradePopup(true);
      }
    };
    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => playNext();

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [queue, currentTrack, isFreeUser]);

  useEffect(() => {
    if (currentTrack) {
      audioRef.current.src = currentTrack.audioUrl;
      audioRef.current.play().then(() => {
        setIsPlaying(true);
        setShowUpgradePopup(false);
        // Record play on server only for real tracks
        if (currentTrack.artist && currentTrack.artist._id) {
          api.post(`/tracks/${currentTrack._id}/play`).catch(() => {});
        }
      }).catch(err => console.error("Audio playback error:", err));
    }
  }, [currentTrack]);

  const togglePlay = () => {
    // Block resume past preview limit for free users
    if (!isPlaying && isFreeUser && progress >= PREVIEW_LIMIT) {
      setShowUpgradePopup(true);
      return;
    }
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const playTrack = (track, newQueue = []) => {
    if (newQueue.length > 0) {
      setQueue(newQueue);
    } else if (!queue.find(t => t._id === track._id)) {
      setQueue(prev => [...prev, track]);
    }
    setCurrentTrack(track);
  };

  const addToQueue = (track) => {
    setQueue(prev => {
      if (prev.find(t => t._id === track._id)) return prev;
      return [...prev, track];
    });
  };

  const removeFromQueue = (trackId) => {
    setQueue(prev => prev.filter(t => t._id !== trackId));
  };

  const clearQueue = () => {
    setQueue([]);
  };

  const playNext = () => {
    if (queue.length === 0) return;
    const currentIndex = queue.findIndex(t => t._id === currentTrack?._id);
    if (currentIndex < queue.length - 1) {
      setCurrentTrack(queue[currentIndex + 1]);
    } else {
      setIsPlaying(false);
      setProgress(0);
    }
  };

  const playPrevious = () => {
    if (progress > 3) {
      seek(0);
      return;
    }
    const currentIndex = queue.findIndex(t => t._id === currentTrack?._id);
    if (currentIndex > 0) {
      setCurrentTrack(queue[currentIndex - 1]);
    }
  };

  const seek = (time) => {
    // Free users can't seek past preview limit
    if (isFreeUser && time >= PREVIEW_LIMIT) {
      setShowUpgradePopup(true);
      return;
    }
    audioRef.current.currentTime = time;
    setProgress(time);
  };

  const changeVolume = (val) => {
    setVolume(val);
    audioRef.current.volume = val;
  };

  return (
    <PlayerContext.Provider value={{
      currentTrack, queue, isPlaying, progress, duration, volume,
      togglePlay, playTrack, playNext, playPrevious, seek, changeVolume,
      addToQueue, removeFromQueue, clearQueue,
      analyser: null,
      // Subscription-related
      userPlan, isFreeUser, showUpgradePopup, setShowUpgradePopup,
      PREVIEW_LIMIT
    }}>
      {children}
    </PlayerContext.Provider>
  );
};
