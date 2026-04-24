import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, Library, Users, Radio, UserPlus, Crown } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();

  const navItems = [
    { name: 'Explore', path: '/', icon: Home },
    { name: 'Discover', path: '/discover', icon: Compass },
    { name: 'Playlists', path: '/playlists', icon: Library },
    { name: 'Communities', path: '/communities', icon: Users },
    { name: 'Chat Groups', path: '/groups', icon: Users },
    { name: 'Podcasts', path: '/podcasts', icon: Radio },
    { name: 'Collaborations', path: '/collaborations', icon: UserPlus },
    { name: 'Subscription', path: '/subscription', icon: Crown },
  ];

  return (
    <div className="w-64 h-full bg-dark-100 border-r border-white/5 flex flex-col pt-6 px-4">
      <Link to="/" className="flex items-center gap-3 px-4 mb-8 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-neon group-hover:shadow-neon-cyan transition-all duration-300">
          <span className="font-black text-white text-xl">M</span>
        </div>
        <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-light-200 tracking-wider">MusicVerse</span>
      </Link>

      <nav className="flex-1 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
          
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-300 relative overflow-hidden ${
                isActive 
                  ? 'bg-gradient-to-r from-primary/20 to-transparent text-white font-bold border-l-2 border-primary' 
                  : 'text-light-200 hover:text-white hover:bg-dark-200 hover:translate-x-1'
              }`}
            >
              <Icon size={20} className={isActive ? 'text-primary' : 'text-light-200 group-hover:text-white'} />
              <span className="tracking-wide">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;
