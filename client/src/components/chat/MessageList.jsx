import { useRef, useEffect, useCallback, useContext, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import MessageBubble from './MessageBubble';
import { Loader2, ArrowDown } from 'lucide-react';

const MessageList = ({ messages, loading, hasMore, onLoadMore, onReply, onPin, onDelete, isAdmin }) => {
  const { user } = useContext(AuthContext);
  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const prevScrollHeight = useRef(0);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (bottomRef.current && !loadingMore) {
      const container = containerRef.current;
      const isNearBottom = container && (container.scrollHeight - container.scrollTop - container.clientHeight < 150);
      if (isNearBottom || messages.length <= 50) {
        bottomRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [messages.length]);

  // Scroll-to-top for pagination
  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    
    // Show scroll-to-bottom button
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 300);

    // Load more when near top
    if (el.scrollTop < 80 && hasMore && !loadingMore) {
      setLoadingMore(true);
      prevScrollHeight.current = el.scrollHeight;
      onLoadMore().finally(() => {
        // Maintain scroll position after prepending
        requestAnimationFrame(() => {
          if (containerRef.current) {
            containerRef.current.scrollTop = containerRef.current.scrollHeight - prevScrollHeight.current;
          }
          setLoadingMore(false);
        });
      });
    }
  }, [hasMore, loadingMore, onLoadMore]);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Date separators
  const getDateLabel = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) return 'Today';
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  };

  let lastDateLabel = '';

  return (
    <div 
      ref={containerRef} 
      onScroll={handleScroll} 
      className="flex-1 overflow-y-auto px-4 py-3 relative"
      style={{ scrollBehavior: 'auto' }}
    >
      {/* Loading more indicator */}
      {loadingMore && (
        <div className="flex justify-center py-3">
          <Loader2 size={20} className="animate-spin text-primary" />
        </div>
      )}

      {!hasMore && messages.length > 0 && (
        <div className="text-center py-4 mb-2">
          <span className="text-[11px] bg-dark-300/60 text-light-200/40 px-4 py-1.5 rounded-full border border-white/5">
            Beginning of conversation
          </span>
        </div>
      )}

      {loading && messages.length === 0 ? (
        <div className="flex justify-center py-20">
          <Loader2 size={32} className="animate-spin text-primary" />
        </div>
      ) : (
        messages.map((msg, idx) => {
          const dateLabel = getDateLabel(msg.createdAt);
          const showDate = dateLabel !== lastDateLabel;
          lastDateLabel = dateLabel;

          return (
            <div key={msg._id || idx}>
              {showDate && (
                <div className="flex justify-center my-4">
                  <span className="text-[11px] bg-dark-300/80 text-light-200/50 px-4 py-1.5 rounded-full border border-white/5 font-medium">
                    {dateLabel}
                  </span>
                </div>
              )}
              <MessageBubble
                message={msg}
                isOwn={msg.sender?._id === user?._id}
                onReply={onReply}
                onPin={onPin}
                onDelete={onDelete}
                isAdmin={isAdmin}
              />
            </div>
          );
        })
      )}
      <div ref={bottomRef} />

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-dark-300 border border-white/10 flex items-center justify-center text-light-200 hover:text-white hover:bg-primary/20 transition-all shadow-lg z-10"
        >
          <ArrowDown size={18} />
        </button>
      )}
    </div>
  );
};

export default MessageList;
