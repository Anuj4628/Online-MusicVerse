import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Shield, Users, Music, Activity, Trash2 } from 'lucide-react';

const AdminPanel = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if(!window.confirm('Are you sure you want to delete this user and all their content?')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers(users.filter(u => u._id !== id));
      // Refresh stats
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRoleChange = async (id, newRole) => {
    try {
      await api.put(`/admin/users/${id}/role`, { role: newRole });
      setUsers(users.map(u => u._id === id ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-8 text-primary">Loading Admin Panel...</div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-4xl font-black mb-10 flex items-center gap-4 text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
        <Shield className="text-primary drop-shadow-[0_0_8px_rgba(176,38,255,0.8)]" size={40} /> System Administration
      </h1>

      {/* Platform Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Total Users', value: stats.userCount, icon: Users, color: 'text-secondary', shadow: 'shadow-neon-cyan' },
          { label: 'Uploaded Tracks', value: stats.trackCount, icon: Music, color: 'text-green-400', shadow: 'shadow-[0_0_15px_rgba(74,222,128,0.3)]' },
          { label: 'Active Communities', value: stats.communityCount, icon: Activity, color: 'text-primary', shadow: 'shadow-neon' },
          { label: 'Podcasts', value: stats.podcastCount, icon: Activity, color: 'text-accent', shadow: 'shadow-[0_0_15px_rgba(255,0,60,0.3)]' }
        ].map((card, i) => (
          <div key={i} className={`bg-dark-200/80 p-8 rounded-2xl border border-white/5 relative overflow-hidden group hover:-translate-y-1 hover:border-white/20 transition-all duration-300 ${card.shadow}`}>
             {/* Background ambient glow */}
            <div className={`absolute top-0 right-0 w-32 h-32 opacity-10 rounded-full blur-3xl -mr-10 -mt-10 transition-colors duration-500 group-hover:opacity-20 pointer-events-none ${card.color.replace('text-', 'bg-')}`}></div>
            
            <div className={`flex items-center gap-3 mb-4 ${card.color} relative z-10`}>
              <card.icon size={24} className="drop-shadow-md" />
              <span className="font-bold text-white uppercase tracking-wider text-sm">{card.label}</span>
            </div>
            <h3 className={`text-5xl font-black relative z-10 ${card.color} drop-shadow-md`}>{card.value.toLocaleString()}</h3>
          </div>
        ))}
      </div>

      {/* User Management */}
      <div className="bg-dark-200/80 rounded-3xl border border-white/5 overflow-hidden shadow-2xl relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-secondary to-accent"></div>
        
        <div className="p-8 border-b border-white/5 bg-dark-300/30">
          <h2 className="text-2xl font-black text-white tracking-wide flex items-center gap-3">
            <span className="w-2 h-6 bg-secondary rounded-full drop-shadow-[0_0_5px_rgba(0,240,255,0.8)]"></span>
            User Registry
          </h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-dark-300/80 text-light-200 text-xs font-bold uppercase tracking-widest">
              <tr>
                <th className="px-8 py-5">User</th>
                <th className="px-8 py-5">Email</th>
                <th className="px-8 py-5">Role</th>
                <th className="px-8 py-5">Joined</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map(user => (
                <tr key={user._id} className="hover:bg-dark-300/40 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="absolute inset-0 rounded-full bg-primary/20 blur-md scale-110 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <img src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=b026ff&color=fff`} alt="" className="w-10 h-10 rounded-full border border-white/10 relative z-10" />
                      </div>
                      <span className="font-bold text-white group-hover:text-primary transition-colors text-base tracking-wide">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-light-100 text-sm font-medium">{user.email}</td>
                  <td className="px-8 py-5">
                    <select 
                      value={user.role} 
                      onChange={(e) => handleRoleChange(user._id, e.target.value)}
                      className="bg-dark-400 text-white font-bold text-xs px-4 py-2 rounded-lg border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary outline-none cursor-pointer hover:border-white/20 transition-colors shadow-inner"
                    >
                      <option value="user">User</option>
                      <option value="artist">Artist</option>
                      <option value="podcaster">Podcaster</option>
                      <option value="company">Company</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-8 py-5 text-light-200 text-sm font-medium">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td className="px-8 py-5 text-right">
                    <button 
                      onClick={() => handleDeleteUser(user._id)}
                      className="text-light-200 hover:text-accent transition-colors p-2 rounded-lg hover:bg-accent/10"
                      title="Terminate User"
                    >
                      <Trash2 size={20} className="hover:drop-shadow-[0_0_5px_rgba(255,0,60,0.8)]" />
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-8 py-12 text-center text-light-200 bg-dark-300/10">No users found in the registry.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
