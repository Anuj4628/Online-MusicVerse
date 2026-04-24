import { useState, useEffect, useContext } from 'react';
import api from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { UserPlus, Briefcase, Music, PlusCircle, X, Send } from 'lucide-react';

const CollaborationPage = () => {
  const { user } = useContext(AuthContext);
  const [collabs, setCollabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [applyingTo, setApplyingTo] = useState(null);
  const [applyMessage, setApplyMessage] = useState('');

  // Create form state
  const [form, setForm] = useState({ title: '', description: '', genre: '', skillsNeeded: '' });

  useEffect(() => {
    fetchCollabs();
  }, []);

  const fetchCollabs = async () => {
    try {
      const res = await api.get('/collaborations?status=open');
      setCollabs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: form.title,
        description: form.description,
        genre: form.genre,
        skillsNeeded: form.skillsNeeded.split(',').map(s => s.trim()).filter(Boolean)
      };
      const res = await api.post('/collaborations', payload);
      setCollabs([res.data, ...collabs]);
      setShowCreateModal(false);
      setForm({ title: '', description: '', genre: '', skillsNeeded: '' });
    } catch (err) {
      console.error('Failed to create collaboration', err);
      alert(err.response?.data?.message || 'Failed to create');
    }
  };

  const handleApply = async (collabId) => {
    try {
      await api.post(`/collaborations/${collabId}/apply`, { message: applyMessage });
      alert('Application submitted successfully!');
      setApplyingTo(null);
      setApplyMessage('');
      fetchCollabs(); // Refresh to update applicant count
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to apply');
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-4xl font-black flex items-center gap-4 mb-3 text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            <UserPlus className="text-primary drop-shadow-[0_0_8px_rgba(176,38,255,0.8)]" size={36} /> Collaborations
          </h1>
          <p className="text-light-200 text-lg">Connect with other architects of sound in the network.</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary flex items-center gap-2 shadow-neon hover:shadow-[0_0_20px_rgba(176,38,255,0.6)]">
          <PlusCircle size={20} /> Transmit Request
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
          {collabs.map(collab => {
            const isOwnCollab = user && collab.creator?._id === user._id;
            const alreadyApplied = collab.applicants?.some(a => (a.user?._id || a.user) === user?._id);

            return (
              <div key={collab._id} className="bg-dark-200/80 p-8 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-primary/50 hover:shadow-neon transition-all duration-300 flex flex-col h-full">
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-primary/10 to-transparent blur-3xl -mr-10 -mt-10 transition-colors duration-500 group-hover:from-primary/20 pointer-events-none"></div>
                
                <div className="flex items-center justify-between mb-6 relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute inset-0 rounded-full bg-secondary/20 blur-md scale-110 group-hover:scale-125 transition-transform duration-500"></div>
                      <img 
                        src={collab.creator?.avatar || `https://ui-avatars.com/api/?name=${collab.creator?.name}&background=00f0ff&color=fff`} 
                        alt="Creator" 
                        className="w-12 h-12 rounded-full border border-secondary/50 relative z-10"
                      />
                    </div>
                    <div>
                      <h4 className="font-bold text-white group-hover:text-secondary transition-colors text-lg tracking-wide">{collab.creator?.name}</h4>
                      <span className="text-xs font-bold uppercase tracking-widest text-primary">{collab.creator?.role || 'Creator'}</span>
                    </div>
                  </div>
                  <span className="bg-dark-300/80 border border-white/5 text-xs font-bold px-3 py-1.5 rounded-full text-light-200 shadow-sm">
                    {new Date(collab.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-2xl font-black mb-3 text-white drop-shadow-md">{collab.title}</h3>
                <p className="text-light-100 text-sm mb-6 flex-1 relative z-10 leading-relaxed">{collab.description}</p>

                <div className="flex flex-wrap gap-2 mb-8 relative z-10">
                  {collab.genre && (
                    <span className="flex items-center gap-1.5 text-xs font-bold bg-dark-300/80 border border-white/10 px-3 py-1.5 rounded-lg text-secondary shadow-[0_0_10px_rgba(0,240,255,0.1)]">
                      <Music size={14} /> {collab.genre}
                    </span>
                  )}
                  {collab.skillsNeeded?.map(skill => (
                    <span key={skill} className="flex items-center gap-1.5 text-xs font-bold bg-dark-300/50 border border-dark-400 px-3 py-1.5 rounded-lg text-primary shadow-[0_0_10px_rgba(176,38,255,0.1)]">
                      <Briefcase size={14} /> {skill}
                    </span>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-5 flex justify-between items-center mt-auto relative z-10">
                  <span className="text-sm font-bold text-light-200 bg-white/5 px-4 py-1.5 rounded-full">{collab.applicants?.length || 0} Nodes Linked</span>
                  {isOwnCollab ? (
                    <span className="text-xs font-bold text-secondary uppercase tracking-wider">Your Request</span>
                  ) : alreadyApplied ? (
                    <span className="text-xs font-bold text-accent uppercase tracking-wider">Applied ✓</span>
                  ) : applyingTo === collab._id ? (
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        placeholder="Message..."
                        value={applyMessage}
                        onChange={(e) => setApplyMessage(e.target.value)}
                        className="bg-dark-300/50 text-white text-xs rounded-full px-3 py-1.5 border border-white/10 focus:border-primary outline-none w-32"
                      />
                      <button onClick={() => handleApply(collab._id)} className="text-primary hover:text-white transition-colors">
                        <Send size={16} />
                      </button>
                      <button onClick={() => setApplyingTo(null)} className="text-light-200 hover:text-accent transition-colors">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => setApplyingTo(collab._id)} className="text-white hover:text-accent font-black tracking-widest text-sm transition-all duration-300 flex items-center gap-2 group/btn">
                      APPLY <span className="group-hover/btn:translate-x-1 transition-transform">→</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          
          {collabs.length === 0 && (
            <div className="col-span-full bg-dark-200/30 p-16 text-center rounded-3xl border border-dashed border-white/10 flex flex-col items-center">
              <UserPlus size={48} className="text-light-200 mb-4 opacity-50" />
              <h3 className="text-2xl font-bold mb-2 text-white">No active signals</h3>
              <p className="text-light-200 max-w-md mx-auto">The network is quiet. Be the first to broadcast a collaboration request and find your crew.</p>
            </div>
          )}
        </div>
      )}

      {/* Create Collaboration Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowCreateModal(false)}>
          <div className="bg-dark-200 border border-white/10 rounded-2xl p-8 w-full max-w-lg shadow-neon relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowCreateModal(false)} className="absolute top-4 right-4 text-light-200 hover:text-white transition-colors">
              <X size={24} />
            </button>
            <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary mb-6">
              Transmit Collaboration Request
            </h2>
            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-light-200 mb-2">Title</label>
                <input type="text" required value={form.title} onChange={(e) => setForm({...form, title: e.target.value})}
                  className="input-field" placeholder="e.g., Looking for a vocalist" />
              </div>
              <div>
                <label className="block text-sm font-bold text-light-200 mb-2">Description</label>
                <textarea required value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
                  className="input-field h-24 resize-none" placeholder="Describe what you're looking for..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-light-200 mb-2">Genre</label>
                  <input type="text" value={form.genre} onChange={(e) => setForm({...form, genre: e.target.value})}
                    className="input-field" placeholder="e.g., Hip Hop" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-light-200 mb-2">Skills Needed</label>
                  <input type="text" value={form.skillsNeeded} onChange={(e) => setForm({...form, skillsNeeded: e.target.value})}
                    className="input-field" placeholder="Vocals, Guitar, etc." />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full shadow-neon flex items-center justify-center gap-2">
                <PlusCircle size={20} /> Broadcast Request
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollaborationPage;
