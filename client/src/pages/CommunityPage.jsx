import { useState, useEffect, useContext, useCallback } from 'react';
import api from '../api/axios';
import PostCard from '../components/community/PostCard';
import VoiceRecorder from '../components/community/VoiceRecorder';
import { Users, PlusCircle, Loader2 } from 'lucide-react';
import { SocketContext } from '../context/SocketContext';

const CommunityPage = () => {
  const [activeTab, setActiveTab] = useState('feed'); // 'feed' or 'communities'
  const [posts, setPosts] = useState([]);
  const [communities, setCommunities] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // New Post State
  const [postContent, setPostContent] = useState('');

  // Sockets context
  const { socket, isConnected } = useContext(SocketContext) || {};

  // Fetch Feed
  const fetchFeed = useCallback(async (pageNum = 1) => {
    try {
      const res = await api.get(`/posts?limit=10&page=${pageNum}`);
      const fetchedPosts = res.data.posts || [];
      
      if (pageNum === 1) {
        setPosts(fetchedPosts);
      } else {
        setPosts(prev => [...prev, ...fetchedPosts]);
      }
      
      setHasMore(fetchedPosts.length === 10);
    } catch (err) {
      console.error(err);
    }
  }, []);

  // Fetch Communities
  const fetchCommunities = useCallback(async () => {
    try {
      const res = await api.get('/communities');
      setCommunities(res.data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    if (activeTab === 'feed') {
      await fetchFeed(1);
    } else {
      await fetchCommunities();
    }
    setLoading(false);
  }, [activeTab, fetchFeed, fetchCommunities]);

  useEffect(() => {
    setPage(1);
    fetchData();
  }, [fetchData]);

  // Handle Load More
  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    await fetchFeed(nextPage);
    setPage(nextPage);
    setLoadingMore(false);
  };

  // Socket Setup
  useEffect(() => {
    if (socket && isConnected) {
      socket.emit('joinGlobalFeed');

      const handleNewPost = (newPost) => {
        setPosts(prev => [newPost, ...prev]);
      };

      const handlePostDeleted = ({ postId }) => {
        setPosts(prev => prev.filter(p => p._id !== postId));
      };

      socket.on('new_post', handleNewPost);
      socket.on('post_deleted', handlePostDeleted);

      return () => {
        socket.emit('leaveGlobalFeed');
        socket.off('new_post', handleNewPost);
        socket.off('post_deleted', handlePostDeleted);
      };
    }
  }, [socket, isConnected]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postContent.trim()) return;
    try {
      // The backend emits new_post, which will automatically prepend the post via sockets.
      // So no need to manually update state here unless sockets are down.
      const res = await api.post('/posts', { content: postContent });
      if (!isConnected) {
         setPosts(prev => [res.data, ...prev]);
      }
      setPostContent('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-black flex items-center gap-4 text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary z-10 relative">
          <Users className="text-primary drop-shadow-[0_0_8px_rgba(176,38,255,0.8)]" size={36} /> Community
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/5 mb-8">
        <button
          className={`pb-4 px-8 font-bold text-lg border-b-2 transition-all duration-300 ${
            activeTab === 'feed' ? 'border-primary text-primary drop-shadow-[0_0_5px_rgba(176,38,255,0.8)]' : 'border-transparent text-light-200 hover:text-white hover:border-white/20'
          }`}
          onClick={() => setActiveTab('feed')}
        >
          GLOBAL FEED
        </button>
        <button
          className={`pb-4 px-8 font-bold text-lg border-b-2 transition-all duration-300 ${
            activeTab === 'communities' ? 'border-secondary text-secondary drop-shadow-[0_0_5px_rgba(0,240,255,0.8)]' : 'border-transparent text-light-200 hover:text-white hover:border-white/20'
          }`}
          onClick={() => setActiveTab('communities')}
        >
          DISCOVER COMMUNITIES
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={48} />
        </div>
      ) : activeTab === 'feed' ? (
        <div className="space-y-8 animate-in fade-in duration-500">
          {/* Create Post Input */}
          <div className="bg-dark-200/50 p-6 rounded-2xl border border-white/10 mb-8 shadow-2xl backdrop-blur-sm relative overflow-hidden group focus-within:border-primary/50 transition-colors">
            {/* Ambient Background Glow */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none"></div>
            
            <h3 className="font-bold text-lg mb-4 text-white flex items-center gap-2 relative z-10">
              Share your frequency...
            </h3>
            <div className="flex flex-col md:flex-row gap-6 relative z-10 text-white">
              <form onSubmit={handleCreatePost} className="flex-1">
                <textarea
                  className="w-full bg-dark-300/80 border border-transparent focus:border-white/10 rounded-xl p-4 text-white placeholder:text-light-200/50 focus:ring-1 focus:ring-primary h-28 resize-none mb-4 transition-all"
                  placeholder="What's on your mind? Link a track, start a discussion..."
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                />
                <div className="flex justify-end">
                  <button type="submit" disabled={!postContent.trim()} className={`btn-primary flex items-center gap-2 ${!postContent.trim() ? 'opacity-50 cursor-not-allowed shadow-none' : 'shadow-neon'}`}>
                    <PlusCircle size={20} /> Transmit
                  </button>
                </div>
              </form>
              
              <div className="flex-1">
                <VoiceRecorder onPostCreated={(newPost) => {
                  if (!isConnected) setPosts(prev => [newPost, ...prev]);
                }} />
              </div>
            </div>
          </div>

          {/* Feed */}
          {posts.map((post, index) => (
             <div 
               key={post._id} 
               className="animate-in fade-in slide-in-from-bottom-4" 
               style={{ animationDelay: `${Math.min(index * 50, 400)}ms`, animationFillMode: 'both' }}
             >
               <PostCard post={post} />
             </div>
          ))}
          
          {posts.length === 0 && (
            <div className="text-center text-light-200 py-12 bg-dark-200/30 rounded-2xl border border-dashed border-white/10">
               No signals detected yet. Be the first to broadcast!
            </div>
          )}

          {posts.length > 0 && hasMore && (
            <div className="flex justify-center pt-4 pb-8">
              <button 
                onClick={handleLoadMore} 
                disabled={loadingMore}
                className="btn-secondary py-2 px-8 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingMore ? <Loader2 className="animate-spin" size={18} /> : null}
                {loadingMore ? "Scanning Frequencies..." : "Load Older Transmissions"}
              </button>
            </div>
          )}
          
          {posts.length > 0 && !hasMore && (
            <div className="text-center text-light-200/40 py-8 text-sm">
               You've reached the end of the timeline.
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
          {/* Communities List */}
          {communities.map((community, index) => (
            <div 
              key={community._id} 
              className="bg-dark-200/80 p-6 rounded-2xl border border-white/5 hover:border-secondary/50 hover:shadow-neon-cyan transition-all duration-300 cursor-pointer group flex flex-col h-full relative overflow-hidden animate-in fade-in slide-in-from-bottom-4"
              style={{ animationDelay: `${Math.min(index * 50, 400)}ms`, animationFillMode: 'both' }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              
              <div className="flex items-center gap-4 mb-4 relative z-10">
                <div className="w-16 h-16 bg-dark-300 rounded-xl flex items-center justify-center border border-white/10 group-hover:border-secondary/30 transition-colors">
                  <span className="text-2xl font-black text-white group-hover:text-secondary drop-shadow-md">{community.name[0]}</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white group-hover:text-secondary transition-colors">{community.name}</h3>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">{community.genre || 'General'}</span>
                </div>
              </div>
              <p className="text-light-200 text-sm mb-6 line-clamp-3 flex-1 relative z-10 group-hover:text-light-100 transition-colors">{community.description}</p>
              
              <div className="flex items-center justify-between text-sm mt-auto relative z-10 pt-4 border-t border-white/5">
                <span className="font-semibold text-light-200 flex items-center gap-1">
                  <Users size={14} className="text-secondary" /> 
                  <span className="text-white">{community.members?.length || 0}</span> Citizens
                </span>
                <button className="btn-secondary py-1.5 px-5 text-xs">Join Node</button>
              </div>
            </div>
          ))}
          {communities.length === 0 && <div className="col-span-full text-center text-light-200 py-12 bg-dark-200/30 rounded-2xl border border-dashed border-white/10">No communities discovered in this sector.</div>}
        </div>
      )}
    </div>
  );
};

export default CommunityPage;
