import { useContext, useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { SocketContext } from '../../context/SocketContext';
import api from '../../api/axios';

const NotificationBell = () => {
  const { notifications: liveNotifications, clearNotifications } = useContext(SocketContext);
  const [isOpen, setIsOpen] = useState(false);
  const [storedNotifications, setStoredNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    // Merge live notifications with stored ones
    if (liveNotifications.length > 0) {
      setUnreadCount(prev => prev + liveNotifications.length);
      setStoredNotifications(prev => [...liveNotifications, ...prev].slice(0, 20)); // Keep max 20
      clearNotifications(); // clear from context so we don't duplicate
    }
  }, [liveNotifications, clearNotifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setStoredNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpen = async () => {
    setIsOpen(!isOpen);
    if (!isOpen && unreadCount > 0) {
      try {
        await api.put('/notifications/read-all');
        setUnreadCount(0);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const getIconColor = (type) => {
    const colors = {
      like: 'text-red-500',
      comment: 'text-blue-500',
      follow: 'text-green-500',
      collab_request: 'text-purple-500',
      collab_accepted: 'text-yellow-500'
    };
    return colors[type] || 'text-primary';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={handleOpen}
        className={`text-light-200 hover:text-white relative p-2 rounded-full transition ${isOpen ? 'bg-dark-300 text-white' : ''}`}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-primary rounded-full animate-pulse border-2 border-dark-200"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-dark-200 rounded-lg shadow-xl border border-white/5 py-2 z-50">
          <div className="px-4 py-2 border-b border-light-200/10 flex justify-between items-center">
            <h3 className="font-bold text-white">Notifications</h3>
          </div>
          
          <div className="max-h-96 overflow-y-auto custom-scrollbar">
            {storedNotifications.length === 0 ? (
              <div className="p-4 text-center text-light-200 text-sm">No new notifications</div>
            ) : (
              storedNotifications.map((n, idx) => (
                <div key={n._id || idx} className={`p-4 hover:bg-dark-300 transition border-b border-white/5 last:border-0 ${!n.read ? 'bg-primary/5' : ''}`}>
                  <p className="text-sm text-white">
                    <span className={`mr-2 ${getIconColor(n.type)}`}>•</span>
                    {n.message}
                  </p>
                  <span className="text-xs text-light-200 mt-1 block">
                    {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : 'Just now'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
