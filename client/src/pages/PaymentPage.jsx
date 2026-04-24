import { useState, useEffect, useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';
import PaymentStepper from '../components/payment/PaymentStepper';
import PaymentForm from '../components/payment/PaymentForm';
import { 
  Crown, Zap, ArrowLeft, CreditCard, Smartphone, Building2, 
  CheckCircle2, XCircle, Loader2, Shield, ArrowRight, RotateCcw,
  Sparkles, Lock
} from 'lucide-react';

const PLANS = {
  premium: {
    id: 'premium',
    name: 'Premium',
    price: 199,
    priceFormatted: '₹199',
    interval: 'month',
    icon: Crown,
    gradient: 'from-primary to-purple-600',
    features: ['Unlimited full-length streaming', 'High quality audio', 'No ads', 'Offline downloads']
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 399,
    priceFormatted: '₹399',
    interval: 'month',
    icon: Zap,
    gradient: 'from-secondary to-cyan-600',
    features: ['Everything in Premium', 'Ultra HD audio (FLAC)', 'Exclusive content', 'Artist analytics']
  }
};

const PAYMENT_METHODS = [
  { id: 'upi', name: 'UPI', icon: Smartphone, desc: 'Google Pay, PhonePe, Paytm' },
  { id: 'card', name: 'Card', icon: CreditCard, desc: 'Credit / Debit Card' },
  { id: 'netbanking', name: 'Net Banking', icon: Building2, desc: 'All major banks' },
];

const PROCESSING_MESSAGES = [
  { text: 'Connecting to payment gateway...', duration: 1200 },
  { text: 'Connecting to bank server...', duration: 1000 },
  { text: 'Processing your payment...', duration: 1500 },
  { text: 'Verifying transaction...', duration: 800 },
  { text: 'Finalizing...', duration: 500 },
];

const PaymentPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, updateSubscription, refreshUser } = useContext(AuthContext);

  const planId = searchParams.get('plan') || 'premium';
  const plan = PLANS[planId] || PLANS.premium;
  const PlanIcon = plan.icon;

  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [processingMsg, setProcessingMsg] = useState('');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [paymentResult, setPaymentResult] = useState(null); // 'success' | 'failed'
  const [transactionId, setTransactionId] = useState('');

  // ─── Step 1: Plan Confirmation (auto-advance since plan is selected) ───
  // We show plan details and a confirm button

  // ─── Step 4: Processing simulation ───
  const simulateProcessing = async () => {
    setStep(4);
    let totalElapsed = 0;
    const totalDuration = PROCESSING_MESSAGES.reduce((sum, m) => sum + m.duration, 0);

    for (const msg of PROCESSING_MESSAGES) {
      setProcessingMsg(msg.text);
      await new Promise(r => setTimeout(r, msg.duration));
      totalElapsed += msg.duration;
      setProcessingProgress(Math.round((totalElapsed / totalDuration) * 100));
    }

    // 90% success, 10% failure
    const isSuccess = Math.random() < 0.9;

    if (isSuccess) {
      try {
        const res = await api.post('/subscription/upgrade', { plan: planId });
        updateSubscription(res.data.subscription);
        setTransactionId(res.data.transaction?.id || `txn_${Date.now()}`);
        await refreshUser();
        setPaymentResult('success');
      } catch (err) {
        setPaymentResult('failed');
      }
    } else {
      setPaymentResult('failed');
    }
    setStep(5);
  };

  const handlePaymentSubmit = (details) => {
    setPaymentDetails(details);
    simulateProcessing();
  };

  const handleRetry = () => {
    setStep(3);
    setPaymentResult(null);
    setProcessingMsg('');
    setProcessingProgress(0);
  };

  return (
    <div className="flex-1 overflow-y-auto pb-28">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[120px]"></div>
      </div>

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-10">
        {/* Back button */}
        {step <= 3 && (
          <button
            onClick={() => step === 1 ? navigate('/subscription') : setStep(step - 1)}
            className="flex items-center gap-2 text-light-200 hover:text-white transition-colors mb-6 group"
          >
            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold">{step === 1 ? 'Back to Plans' : 'Back'}</span>
          </button>
        )}

        {/* Stepper */}
        <PaymentStepper currentStep={step} />

        {/* ═══════════════════════════════════════════════════ */}
        {/* Step 1: Plan Confirmation */}
        {/* ═══════════════════════════════════════════════════ */}
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-black text-white mb-2">Confirm Your Plan</h1>
              <p className="text-light-200">Review your selection before proceeding to payment</p>
            </div>

            <div className={`bg-dark-200/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 relative overflow-hidden`}>
              <div className={`absolute inset-0 bg-gradient-to-br ${plan.gradient} opacity-[0.03] pointer-events-none`}></div>
              
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${plan.gradient} flex items-center justify-center mb-6 shadow-lg`}>
                  <PlanIcon size={40} className="text-white" />
                </div>
                
                <h2 className="text-2xl font-black text-white mb-1">{plan.name} Plan</h2>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-5xl font-black text-white">{plan.priceFormatted}</span>
                  <span className="text-light-200 font-medium">/{plan.interval}</span>
                </div>

                <div className="w-full max-w-sm space-y-3 mb-8">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 text-left">
                      <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${plan.gradient} flex items-center justify-center flex-shrink-0`}>
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                      </div>
                      <span className="text-light-100 text-sm">{f}</span>
                    </div>
                  ))}
                </div>

                <div className="w-full border-t border-white/10 pt-6 flex items-center justify-between">
                  <div className="text-left">
                    <p className="text-xs text-light-200/50 uppercase tracking-wider">Total Today</p>
                    <p className="text-2xl font-black text-white">{plan.priceFormatted}</p>
                  </div>
                  <button
                    onClick={() => setStep(2)}
                    className={`px-8 py-4 bg-gradient-to-r ${plan.gradient} text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.02] transition-all duration-300 text-lg flex items-center gap-2`}
                  >
                    Continue <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 mt-6 text-xs text-light-200/40">
              <Lock size={12} />
              <span>256-bit SSL encryption • Cancel anytime • No hidden charges</span>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* Step 2: Payment Method */}
        {/* ═══════════════════════════════════════════════════ */}
        {step === 2 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-black text-white mb-2">Payment Method</h1>
              <p className="text-light-200">Choose how you'd like to pay</p>
            </div>

            {/* Order Summary Mini */}
            <div className="bg-dark-200/40 border border-white/10 rounded-xl px-5 py-4 mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${plan.gradient} flex items-center justify-center`}>
                  <PlanIcon size={16} className="text-white" />
                </div>
                <span className="text-white font-bold">{plan.name} Plan</span>
              </div>
              <span className="text-white font-black text-lg">{plan.priceFormatted}<span className="text-light-200 text-xs font-medium">/mo</span></span>
            </div>

            <div className="space-y-3">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const isSelected = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`w-full flex items-center gap-4 p-5 rounded-2xl border-2 transition-all duration-300 text-left group ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-neon'
                        : 'border-white/10 bg-dark-200/60 hover:border-white/20 hover:bg-dark-200'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-primary/20' : 'bg-dark-300 group-hover:bg-dark-400'
                    }`}>
                      <Icon size={24} className={isSelected ? 'text-primary' : 'text-light-200'} />
                    </div>
                    <div className="flex-1">
                      <span className={`font-bold text-base block ${isSelected ? 'text-white' : 'text-light-100'}`}>{pm.name}</span>
                      <span className="text-xs text-light-200">{pm.desc}</span>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      isSelected ? 'border-primary bg-primary' : 'border-white/20'
                    }`}>
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white"></div>}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => paymentMethod && setStep(3)}
              disabled={!paymentMethod}
              className={`w-full mt-8 py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-bold rounded-xl transition-all duration-300 text-lg flex items-center justify-center gap-2 ${
                paymentMethod ? 'hover:shadow-neon hover:scale-[1.01] opacity-100' : 'opacity-40 cursor-not-allowed'
              }`}
            >
              Continue <ArrowRight size={20} />
            </button>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* Step 3: Payment Details */}
        {/* ═══════════════════════════════════════════════════ */}
        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-black text-white mb-2">Payment Details</h1>
              <p className="text-light-200">
                {paymentMethod === 'upi' && 'Enter your UPI details'}
                {paymentMethod === 'card' && 'Enter your card information'}
                {paymentMethod === 'netbanking' && 'Select your bank'}
              </p>
            </div>

            {/* Order Summary */}
            <div className="bg-dark-200/40 border border-white/10 rounded-xl px-5 py-4 mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${plan.gradient} flex items-center justify-center`}>
                  <PlanIcon size={16} className="text-white" />
                </div>
                <div>
                  <span className="text-white font-bold block text-sm">{plan.name} Plan</span>
                  <span className="text-light-200 text-xs capitalize">via {paymentMethod === 'netbanking' ? 'Net Banking' : paymentMethod.toUpperCase()}</span>
                </div>
              </div>
              <span className="text-white font-black text-lg">{plan.priceFormatted}</span>
            </div>

            <div className="bg-dark-200/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <PaymentForm method={paymentMethod} onSubmit={handlePaymentSubmit} plan={plan} />
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* Step 4: Processing */}
        {/* ═══════════════════════════════════════════════════ */}
        {step === 4 && (
          <div className="animate-in fade-in duration-500 flex flex-col items-center justify-center py-20">
            {/* Animated loader */}
            <div className="relative w-32 h-32 mb-10">
              {/* Outer ring */}
              <div className="absolute inset-0 rounded-full border-4 border-dark-400"></div>
              <svg className="absolute inset-0 w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64" cy="64" r="60"
                  fill="none"
                  stroke="url(#gradient)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 60}`}
                  strokeDashoffset={`${2 * Math.PI * 60 * (1 - processingProgress / 100)}`}
                  className="transition-all duration-500"
                />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#b026ff" />
                    <stop offset="100%" stopColor="#00f0ff" />
                  </linearGradient>
                </defs>
              </svg>
              {/* Center content */}
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-black text-white">{processingProgress}%</span>
              </div>
            </div>

            <h2 className="text-2xl font-black text-white mb-3">Processing Payment</h2>
            <p className="text-light-200 text-lg mb-2 h-7 transition-all duration-300">{processingMsg}</p>
            <div className="flex items-center gap-2 text-xs text-light-200/40 mt-4">
              <Shield size={14} />
              <span>Secure transaction in progress — do not close this page</span>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════ */}
        {/* Step 5: Result */}
        {/* ═══════════════════════════════════════════════════ */}
        {step === 5 && paymentResult === 'success' && (
          <div className="animate-in fade-in zoom-in-95 duration-500 flex flex-col items-center justify-center py-16">
            {/* Success animation */}
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-green-500/20 rounded-full blur-2xl scale-150 animate-pulse"></div>
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center shadow-[0_0_40px_rgba(34,197,94,0.4)] relative z-10">
                <CheckCircle2 size={56} className="text-white" strokeWidth={2.5} />
              </div>
            </div>

            <h2 className="text-4xl font-black text-white mb-2">Payment Successful! ✅</h2>
            <p className="text-light-200 text-lg mb-8">Your subscription has been activated</p>

            {/* Receipt card */}
            <div className="w-full max-w-md bg-dark-200/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 mb-8">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/10">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${plan.gradient} flex items-center justify-center`}>
                  <PlanIcon size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-black text-lg">{plan.name} Plan Activated 🎉</p>
                  <p className="text-light-200 text-xs">You now have full access to MusicVerse</p>
                </div>
              </div>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-light-200">Amount Paid</span>
                  <span className="text-white font-bold">{plan.priceFormatted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-200">Payment Method</span>
                  <span className="text-white font-bold capitalize">{paymentDetails?.type || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-200">Transaction ID</span>
                  <span className="text-white font-mono text-xs">{transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-200">Billing Cycle</span>
                  <span className="text-white font-bold">Monthly</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-200">Valid Until</span>
                  <span className="text-white font-bold">
                    {new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-4 w-full max-w-md">
              <button
                onClick={() => navigate('/')}
                className={`flex-1 py-4 bg-gradient-to-r ${plan.gradient} text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.01] transition-all duration-300 flex items-center justify-center gap-2`}
              >
                <Sparkles size={18} />
                Start Listening
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="px-6 py-4 bg-dark-300 text-light-200 font-bold rounded-xl hover:bg-dark-400 hover:text-white transition-all border border-white/10"
              >
                Profile
              </button>
            </div>
          </div>
        )}

        {step === 5 && paymentResult === 'failed' && (
          <div className="animate-in fade-in zoom-in-95 duration-500 flex flex-col items-center justify-center py-16">
            {/* Failure animation */}
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-red-500/20 rounded-full blur-2xl scale-150 animate-pulse"></div>
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center shadow-[0_0_40px_rgba(239,68,68,0.4)] relative z-10">
                <XCircle size={56} className="text-white" strokeWidth={2.5} />
              </div>
            </div>

            <h2 className="text-4xl font-black text-white mb-2">Payment Failed ❌</h2>
            <p className="text-light-200 text-lg mb-3">We couldn't process your payment</p>
            <p className="text-light-200/60 text-sm mb-8 max-w-sm text-center">
              This could be due to insufficient balance, network issues, or a temporary bank error. Please try again.
            </p>

            <div className="flex gap-4">
              <button
                onClick={handleRetry}
                className="px-8 py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.02] transition-all duration-300 flex items-center gap-2"
              >
                <RotateCcw size={18} />
                Retry Payment
              </button>
              <button
                onClick={() => navigate('/subscription')}
                className="px-6 py-4 bg-dark-300 text-light-200 font-bold rounded-xl hover:bg-dark-400 hover:text-white transition-all border border-white/10"
              >
                Change Plan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentPage;
