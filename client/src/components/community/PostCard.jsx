import { useState, useContext, useEffect, useRef } from 'react';
import { Heart, MessageCircle, Share2, Play, Send, Trash2, Mic } from 'lucide-react';
import { PlayerContext } from '../../context/PlayerContext';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import api from '../../api/axios';

const formatTimeAgo = (date) => {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const PostCard = ({ post }) => {
  const { playTrack } = useContext(PlayerContext);
  const { user } = useContext(AuthContext);
  const { socket, isConnected } = useContext(SocketContext) || {};
  
  const [isLiked, setIsLiked] = useState(post.likes.includes(user?._id));
  const [likesCount, setLikesCount] = useState(post.likes.length);
  const [sharesCount, setSharesCount] = useState(post.shares || 0);
  
  // Comment states
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);

  // Audio Playback
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef(null);

  // Socket sync
  useEffect(() => {
    if (socket && isConnected) {
      
      const handlePostLiked = (data) => {
        if (data.postId === post._id) setLikesCount(data.likesCount);
      };

      const handlePostShared = (data) => {
        if (data.postId === post._id) setSharesCount(data.sharesCount);
      };

      const handleNewComment = (data) => {
        if (data.postId === post._id) {
          // If comments are loaded, update local state
          if (commentsLoaded) {
             setComments(prev => [data.comment, ...prev]);
          } else {
             // Let the button know there's a new comment
             post.comments = [...(post.comments || []), data.comment._id];
          }
        }
      };

      socket.on('post_liked', handlePostLiked);
      socket.on('post_shared', handlePostShared);
      socket.on('new_comment', handleNewComment);

      return () => {
        socket.off('post_liked', handlePostLiked);
        socket.off('post_shared', handlePostShared);
        socket.off('new_comment', handleNewComment);
      };
    }
  }, [socket, isConnected, post._id, commentsLoaded, post]);

  const handleLike = async () => {
    try {
      // Optimistic update
      setIsLiked(!isLiked);
      setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
      
      const res = await api.post(`/posts/${post._id}/like`);
      setIsLiked(res.data.liked);
      setLikesCount(res.data.likesCount);
    } catch (err) {
      console.error('Like failed', err);
      // Revert on fail
      setIsLiked(!isLiked);
      setLikesCount(prev => isLiked ? prev + 1 : prev - 1);
    }
  };

  const toggleComments = async () => {
    setShowComments(!showComments);
    if (!showComments && !commentsLoaded) {
      setLoadingComments(true);
      try {
        const res = await api.get(`/posts/${post._id}/comments`);
        setComments(res.data);
        setCommentsLoaded(true);
      } catch (err) {
        console.error('Failed to load comments', err);
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleShare = async () => {
    try {
      const res = await api.post(`/posts/${post._id}/share`);
      setSharesCount(res.data.shares);
      alert('Post shared successfully!');
    } catch (err) {
      console.error('Share failed', err);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await api.post(`/posts/${post._id}/comments`, { content: newComment });
      if (!isConnected) setComments([res.data, ...comments]); // If sockets are down
      setNewComment('');
    } catch (err) {
      console.error('Failed to post comment', err);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await api.delete(`/posts/${post._id}`);
      // UI drops it when socket emits post_deleted if connected.
    } catch (err) {
       console.error('Failed to delete', err);
    }
  };

  return (
    <div className="bg-dark-200/80 p-6 rounded-2xl border border-white/5 mb-8 shadow-lg hover:shadow-neon hover:border-primary/30 transition-all duration-300 relative overflow-hidden group">
      {/* Subtle Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
      
      {/* Author Info & Delete */}
      <div className="flex items-start justify-between mb-5 relative z-10">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-md scale-110 group-hover:scale-125 transition-transform duration-500"></div>
            <img 
              src={post.author?.avatar || `https://ui-avatars.com/api/?name=${post.author?.name}&background=b026ff&color=fff`} 
              alt={post.author?.name} 
              className="w-12 h-12 rounded-full object-cover border-2 border-primary/50 relative z-10"
            />
          </div>
          <div>
            <h4 className="font-bold text-white tracking-wide text-lg group-hover:text-primary transition-colors">{post.author?.name}</h4>
            <span className="text-xs text-secondary font-medium tracking-wider uppercase">{formatTimeAgo(post.createdAt)}</span>
          </div>
        </div>

        {/* Delete Post Button (Owner only) */}
        {(user?._id === post.author?._id || user?.role === 'admin') && (
           <button onClick={handleDelete} className="text-light-200 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-500/10">
              <Trash2 size={18} />
           </button>
        )}
      </div>

      {/* Content */}
      <p className="text-light-100 mb-6 whitespace-pre-wrap text-base leading-relaxed relative z-10">{post.content}</p>

      {/* Voice Audio Embedded */}
      {post.isVoicePost && post.audioUrl && (
         <div className="mb-6 relative z-10 bg-dark-300 p-4 rounded-xl border border-white/10 flex items-center gap-4 group/voice">
           <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-neon ${isPlayingAudio ? 'bg-accent shadow-[0_0_15px_rgba(255,0,60,0.5)] animate-pulse' : 'bg-primary'}`}>
             <Mic className="text-white" size={20} />
           </div>
           <audio 
             ref={audioRef}
             src={post.audioUrl} 
             controls 
             className="w-full h-10 appearance-none"
             onPlay={() => setIsPlayingAudio(true)}
             onPause={() => setIsPlayingAudio(false)}
             onEnded={() => setIsPlayingAudio(false)}
           />
         </div>
      )}

      {/* Embedded Track if present */}
      {post.trackRef && (
        <div className="bg-dark-300/80 rounded-xl p-3 flex items-center gap-4 mb-6 hover:bg-dark-400 border border-white/5 hover:border-secondary/30 cursor-pointer transition-all duration-300 relative z-10 group/track"
             onClick={() => playTrack(post.trackRef)}>
          <div className="relative overflow-hidden rounded-lg shrink-0">
            <img 
              src={post.trackRef.coverUrl || 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=150'} 
              className="w-20 h-20 object-cover group-hover/track:scale-110 transition-transform duration-500" 
              alt="Track Cover"
            />
            <div className="absolute inset-0 bg-black/40 group-hover/track:bg-black/20 transition-colors flex items-center justify-center">
               <button className="w-10 h-10 rounded-full bg-secondary/90 text-dark-100 flex items-center justify-center pl-1 scale-0 group-hover/track:scale-100 transition-transform duration-300 shadow-neon-cyan">
                <Play size={20} fill="currentColor" />
               </button>
            </div>
          </div>
          <div className="flex-1 overflow-hidden">
            <h5 className="font-bold text-lg text-white group-hover/track:text-secondary truncate transition-colors drop-shadow-md">{post.trackRef.title}</h5>
            <span className="text-sm text-light-200 truncate block mt-0.5">{post.trackRef.artist?.name || 'Unknown Artist'}</span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between text-light-200 border-t border-white/10 pt-5 mt-2 relative z-10">
        <button onClick={handleLike} className={`flex items-center justify-center gap-2 hover:text-accent transition-all duration-300 py-1.5 px-4 rounded-lg hover:bg-accent/10 ${isLiked ? 'text-accent drop-shadow-[0_0_8px_rgba(255,0,60,0.8)]' : ''}`}>
          <Heart size={22} fill={isLiked ? 'currentColor' : 'none'} className={isLiked ? 'scale-110' : ''} />
          <span className="text-sm font-bold">{likesCount}</span>
        </button>
        <button onClick={toggleComments} className={`flex items-center justify-center gap-2 hover:text-secondary hover:bg-secondary/10 transition-all duration-300 py-1.5 px-4 rounded-lg ${showComments ? 'text-secondary bg-secondary/10' : ''}`}>
          <MessageCircle size={22} />
          <span className="text-sm font-bold">Comments {commentsLoaded ? (comments.length > 0 ? `(${comments.length})` : '') : (post.comments?.length > 0 ? `(${post.comments.length})` : '')}</span>
        </button>
        <button onClick={handleShare} className="flex items-center justify-center gap-2 hover:text-primary hover:bg-primary/10 transition-all duration-300 py-1.5 px-4 rounded-lg">
          <Share2 size={22} />
          <span className="text-sm font-bold truncate hidden sm:inline">Share {sharesCount > 0 ? `(${sharesCount})` : ''}</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="mt-6 pt-6 border-t border-white/5 relative z-10 animate-in fade-in duration-300">
          {/* Add Comment */}
          <form onSubmit={submitComment} className="flex gap-3 mb-6">
            <img src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=1DB954&color=fff`} alt="User" className="w-10 h-10 rounded-full border border-white/10" />
            <div className="flex-1 relative">
              <input 
                type="text" 
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Broadcast your thoughts..." 
                className="w-full bg-dark-300/50 text-white text-sm rounded-full py-2.5 pl-4 pr-12 outline-none border border-white/10 focus:border-secondary focus:ring-1 focus:ring-secondary transition-all shadow-inner"
              />
              <button type="submit" disabled={!newComment.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 text-secondary hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed p-1">
                <Send size={18} />
              </button>
            </div>
          </form>

          {/* Comments List */}
          {loadingComments ? (
            <div className="text-center py-4 text-secondary text-sm animate-pulse">Scanning frequencies for comments...</div>
          ) : comments.length > 0 ? (
            <div className="space-y-5 max-h-64 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
              {comments.map(comment => (
                <div key={comment._id} className="flex gap-3 group/comment animate-in slide-in-from-top-2">
                  <img src={comment.author?.avatar || `https://ui-avatars.com/api/?name=${comment.author?.name}&background=1DB954&color=fff`} alt={comment.author?.name} className="w-8 h-8 rounded-full border border-white/10 mt-1" />
                  <div className="flex-1 bg-dark-300/30 rounded-2xl rounded-tl-none p-3 border border-transparent group-hover/comment:border-white/5 transition-colors">
                    <div className="flex items-baseline justify-between mb-1">
                      <span className="font-bold text-sm text-white group-hover/comment:text-secondary transition-colors">{comment.author?.name}</span>
                      <span className="text-[10px] text-light-200 font-medium uppercase tracking-wider">{formatTimeAgo(comment.createdAt)}</span>
                    </div>
                    <p className="text-sm text-light-100 leading-relaxed">{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
             <div className="text-center py-4 text-light-200 text-sm border border-dashed border-white/10 rounded-xl bg-dark-300/20">No signals detected yet. Be the first to broadcast.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default PostCard;
