import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import { Crown, Check, Zap, Star, Shield, Sparkles, ArrowRight, Loader2 } from 'lucide-react';

// INR pricing override (backend returns USD, we display INR)
const INR_PRICES = { free: 0, premium: 199, pro: 399 };

const SubscriptionPage = () => {
  const navigate = useNavigate();
  const { user, updateSubscription, refreshUser } = useContext(AuthContext);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(null);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  const currentPlan = user?.subscription?.plan || 'free';

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await api.get('/subscription/plans');
        setPlans(res.data);
      } catch (err) {
        console.error('Failed to fetch plans:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, []);

  const handleUpgrade = async (planId) => {
    if (planId === currentPlan) return;
    
    // Paid plans → navigate to full payment page
    if (planId !== 'free') {
      navigate(`/payment?plan=${planId}`);
      return;
    }
    
    // Free (downgrade/cancel) → handle inline
    try {
      setUpgrading('free');
      setError(null);
      await new Promise(r => setTimeout(r, 1500));
      const res = await api.post('/subscription/cancel');
      updateSubscription({ plan: 'free', expiryDate: null });
      await refreshUser();
      setSuccess('Downgraded to Free plan.');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel subscription');
    } finally {
      setUpgrading(null);
    }
  };

  const planIcons = {
    free: Shield,
    premium: Crown,
    pro: Zap
  };

  const planColors = {
    free: { gradient: 'from-gray-500 to-gray-600', border: 'border-white/10', glow: '', badge: 'bg-gray-500/20 text-gray-300' },
    premium: { gradient: 'from-primary to-purple-600', border: 'border-primary/30', glow: 'shadow-neon', badge: 'bg-primary/20 text-primary' },
    pro: { gradient: 'from-secondary to-cyan-600', border: 'border-secondary/30', glow: 'shadow-neon-cyan', badge: 'bg-secondary/20 text-secondary' }
  };

  if (loading) return (
    <div className="flex justify-center py-40">
      <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-primary shadow-neon"></div>
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto pb-28">
      {/* Hero Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-dark-100 to-secondary/10"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay pointer-events-none"></div>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/15 rounded-full blur-[100px] pointer-events-none"></div>
        
        <div className="relative z-10 text-center py-16 px-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 mb-6">
            <Sparkles size={14} className="text-primary" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Choose Your Experience</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-light-100 to-primary/80 mb-4 py-2">
            Subscription Plans
          </h1>
          <p className="text-light-200 text-lg max-w-xl mx-auto leading-relaxed">
            Unlock the full MusicVerse experience. Stream without limits, discover exclusive content, and elevate your music journey.
          </p>
        </div>
      </div>

      {/* Toast messages */}
      {success && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-3 fade-in duration-300">
          <div className="bg-green-500/20 border border-green-500/30 text-green-400 px-6 py-4 rounded-xl backdrop-blur-xl shadow-2xl flex items-center gap-3">
            <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
              <Check size={18} />
            </div>
            <span className="font-bold">{success}</span>
          </div>
        </div>
      )}
      {error && (
        <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-top-3 fade-in duration-300">
          <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-6 py-4 rounded-xl backdrop-blur-xl shadow-2xl">
            <span className="font-bold">{error}</span>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <div className="max-w-6xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => {
            const Icon = planIcons[plan.id] || Star;
            const colors = planColors[plan.id] || planColors.free;
            const isCurrent = currentPlan === plan.id;
            const isUpgrade = plan.id !== 'free' && !isCurrent;
            const isDowngrade = plan.id === 'free' && currentPlan !== 'free';
            const isProcessing = upgrading === plan.id;
            const isPremiumPlan = plan.id === 'premium';
            const inrPrice = INR_PRICES[plan.id] ?? plan.price;

            return (
              <div 
                key={plan.id}
                className={`relative group rounded-3xl border ${colors.border} bg-dark-200/60 backdrop-blur-xl p-8 transition-all duration-500 hover:-translate-y-2 ${
                  isCurrent ? `ring-2 ring-offset-2 ring-offset-dark-100 ${plan.id === 'pro' ? 'ring-secondary' : 'ring-primary'}` : ''
                } ${isPremiumPlan && !isCurrent ? 'md:scale-105 md:z-10' : ''}`}
              >
                {/* Popular badge */}
                {isPremiumPlan && !isCurrent && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-primary to-purple-500 text-white text-xs font-black uppercase tracking-wider px-5 py-1.5 rounded-full shadow-neon">
                    Most Popular
                  </div>
                )}

                {/* Current badge */}
                {isCurrent && (
                  <div className={`absolute -top-4 left-1/2 -translate-x-1/2 ${colors.badge} border ${colors.border} text-xs font-black uppercase tracking-wider px-5 py-1.5 rounded-full`}>
                    Current Plan
                  </div>
                )}

                {/* Glow effect */}
                <div className={`absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none bg-gradient-to-br ${colors.gradient} blur-xl -z-10 scale-105`}></div>

                {/* Icon */}
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${colors.gradient} flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                  <Icon size={32} className="text-white" />
                </div>

                {/* Plan Info */}
                <h3 className="text-2xl font-black text-white mb-2">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  {inrPrice === 0 ? (
                    <span className="text-4xl font-black text-white">Free</span>
                  ) : (
                    <>
                      <span className="text-4xl font-black text-white">₹{inrPrice}</span>
                      <span className="text-light-200 text-sm font-medium">/month</span>
                    </>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${colors.gradient} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <Check size={12} className="text-white" />
                      </div>
                      <span className="text-light-100">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* Action Button */}
                <button
                  onClick={() => handleUpgrade(plan.id)}
                  disabled={isCurrent || isProcessing}
                  className={`w-full py-4 rounded-xl font-bold text-base tracking-wide transition-all duration-300 flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-dark-300 text-light-200 cursor-default border border-white/5'
                      : isDowngrade
                        ? 'bg-dark-300 text-light-200 border border-white/10 hover:bg-dark-400 hover:text-white cursor-pointer'
                        : `bg-gradient-to-r ${colors.gradient} text-white hover:shadow-lg hover:scale-[1.02] cursor-pointer ${colors.glow}`
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      Processing...
                    </>
                  ) : isCurrent ? (
                    'Current Plan'
                  ) : isDowngrade ? (
                    'Downgrade to Free'
                  ) : (
                    <>
                      Upgrade to {plan.name}
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Subscription Info */}
        {currentPlan !== 'free' && user?.subscription?.expiryDate && (
          <div className="mt-12 text-center">
            <div className="inline-flex items-center gap-4 bg-dark-200/60 backdrop-blur-xl border border-white/10 rounded-2xl px-8 py-5">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${planColors[currentPlan]?.gradient} flex items-center justify-center`}>
                <Crown size={20} className="text-white" />
              </div>
              <div className="text-left">
                <p className="text-white font-bold text-lg">
                  {currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)} Plan Active
                </p>
                <p className="text-light-200 text-sm">
                  Renews on {new Date(user.subscription.expiryDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* FAQ / Fine print */}
        <div className="mt-16 text-center border-t border-white/5 pt-12">
          <h2 className="text-2xl font-black text-white mb-2">Frequently Asked Questions</h2>
          <p className="text-light-200 mb-8 text-sm">Everything you need to know about MusicVerse subscriptions</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto text-left">
            {[
              { q: 'Can I cancel anytime?', a: 'Yes! You can cancel your subscription at any time. Your access continues until the end of the billing period.' },
              { q: 'How does the free trial work?', a: 'Free users can preview 30 seconds of any track. Upgrade to Premium or Pro for unlimited full-length streaming.' },
              { q: 'What payment methods do you accept?', a: 'We accept UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, and Net Banking from all major Indian banks.' },
              { q: 'Can I switch between plans?', a: 'Absolutely. You can upgrade or downgrade your plan at any time. Changes take effect immediately.' },
            ].map((faq, i) => (
              <div key={i} className="bg-dark-200/40 border border-white/5 rounded-xl p-6 hover:border-primary/20 transition-colors">
                <h3 className="font-bold text-white mb-2">{faq.q}</h3>
                <p className="text-light-200 text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionPage;
