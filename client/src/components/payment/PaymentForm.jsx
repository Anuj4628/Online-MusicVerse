import { useState } from 'react';
import { CreditCard, Smartphone, Building2, ChevronRight, AlertCircle } from 'lucide-react';

// ─── UPI Provider logos (text-based icons) ───
const UPI_PROVIDERS = [
  { id: 'gpay', name: 'Google Pay', color: 'from-blue-500 to-blue-600', letter: 'G' },
  { id: 'phonepe', name: 'PhonePe', color: 'from-purple-500 to-indigo-600', letter: 'P' },
  { id: 'paytm', name: 'Paytm', color: 'from-cyan-400 to-blue-500', letter: 'P' },
  { id: 'other', name: 'Other UPI', color: 'from-green-500 to-emerald-600', letter: 'U' },
];

const BANKS = [
  { id: 'sbi', name: 'State Bank of India' },
  { id: 'hdfc', name: 'HDFC Bank' },
  { id: 'icici', name: 'ICICI Bank' },
  { id: 'axis', name: 'Axis Bank' },
  { id: 'kotak', name: 'Kotak Mahindra Bank' },
  { id: 'pnb', name: 'Punjab National Bank' },
  { id: 'bob', name: 'Bank of Baroda' },
  { id: 'idbi', name: 'IDBI Bank' },
];

// ─── Card number formatter ───
const formatCardNumber = (value) => {
  const v = value.replace(/\D/g, '').slice(0, 16);
  const parts = [];
  for (let i = 0; i < v.length; i += 4) {
    parts.push(v.slice(i, i + 4));
  }
  return parts.join(' ');
};

const formatExpiry = (value) => {
  const v = value.replace(/\D/g, '').slice(0, 4);
  if (v.length >= 3) return v.slice(0, 2) + '/' + v.slice(2);
  return v;
};

// ─── Validation ───
const validateUPI = (upi) => {
  const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z]{2,}$/;
  return upiRegex.test(upi);
};

const validateCard = (card) => card.replace(/\s/g, '').length === 16;
const validateCVV = (cvv) => /^\d{3}$/.test(cvv);
const validateExpiry = (exp) => {
  const parts = exp.split('/');
  if (parts.length !== 2) return false;
  const month = parseInt(parts[0]);
  const year = parseInt(parts[1]);
  return month >= 1 && month <= 12 && year >= 25 && year <= 35;
};

const PaymentForm = ({ method, onSubmit, plan }) => {
  // UPI state
  const [selectedUPI, setSelectedUPI] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiError, setUpiError] = useState('');

  // Card state
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVV, setCardCVV] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardErrors, setCardErrors] = useState({});

  // Net Banking state
  const [selectedBank, setSelectedBank] = useState('');
  const [bankError, setBankError] = useState('');

  const planPrice = plan?.id === 'premium' ? '₹199' : '₹399';

  // ─── UPI Submit ───
  const handleUPISubmit = () => {
    setUpiError('');
    if (!selectedUPI) {
      setUpiError('Please select a UPI provider');
      return;
    }
    if (selectedUPI === 'other' && !validateUPI(upiId)) {
      setUpiError('Enter a valid UPI ID (e.g., user@upi)');
      return;
    }
    onSubmit({ type: 'upi', provider: selectedUPI, upiId: selectedUPI === 'other' ? upiId : `user@${selectedUPI}` });
  };

  // ─── Card Submit ───
  const handleCardSubmit = () => {
    const errors = {};
    if (!cardName.trim()) errors.name = 'Cardholder name is required';
    if (!validateCard(cardNumber)) errors.number = 'Enter a valid 16-digit card number';
    if (!validateExpiry(cardExpiry)) errors.expiry = 'Enter a valid expiry (MM/YY)';
    if (!validateCVV(cardCVV)) errors.cvv = 'Enter a valid 3-digit CVV';
    setCardErrors(errors);
    if (Object.keys(errors).length === 0) {
      onSubmit({ type: 'card', last4: cardNumber.replace(/\s/g, '').slice(-4), name: cardName });
    }
  };

  // ─── Net Banking Submit ───
  const handleBankSubmit = () => {
    setBankError('');
    if (!selectedBank) {
      setBankError('Please select a bank');
      return;
    }
    onSubmit({ type: 'netbanking', bank: selectedBank, bankName: BANKS.find(b => b.id === selectedBank)?.name });
  };

  // ─── UPI Form ───
  if (method === 'upi') {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-400">
        <div>
          <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-4">Select UPI App</label>
          <div className="grid grid-cols-2 gap-3">
            {UPI_PROVIDERS.map((provider) => (
              <button
                key={provider.id}
                onClick={() => { setSelectedUPI(provider.id); setUpiError(''); }}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-300 ${
                  selectedUPI === provider.id
                    ? 'border-primary bg-primary/10 shadow-neon'
                    : 'border-white/10 bg-dark-300/50 hover:border-white/20 hover:bg-dark-300'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${provider.color} flex items-center justify-center flex-shrink-0`}>
                  <span className="text-white font-black text-lg">{provider.letter}</span>
                </div>
                <span className="text-white font-bold text-sm">{provider.name}</span>
              </button>
            ))}
          </div>
        </div>

        {selectedUPI === 'other' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-2">UPI ID</label>
            <input
              type="text"
              placeholder="yourname@upi"
              value={upiId}
              onChange={(e) => { setUpiId(e.target.value); setUpiError(''); }}
              className="input-field text-lg"
            />
          </div>
        )}

        {upiError && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 px-4 py-3 rounded-lg border border-red-500/20">
            <AlertCircle size={16} />
            <span>{upiError}</span>
          </div>
        )}

        <button
          onClick={handleUPISubmit}
          className="w-full py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.01] transition-all duration-300 text-lg flex items-center justify-center gap-2"
        >
          Pay {planPrice} <ChevronRight size={20} />
        </button>
      </div>
    );
  }

  // ─── Card Form ───
  if (method === 'card') {
    return (
      <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-400">
        {/* Card Preview */}
        <div className="relative bg-gradient-to-br from-dark-300 to-dark-400 rounded-2xl p-6 border border-white/10 overflow-hidden h-48 flex flex-col justify-between">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10 pointer-events-none"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary/5 rounded-full translate-y-1/2 -translate-x-1/2"></div>
          
          <div className="flex justify-between items-start relative z-10">
            <div className="w-12 h-8 bg-gradient-to-br from-amber-300 to-amber-500 rounded-md shadow-lg"></div>
            <CreditCard size={28} className="text-light-200/30" />
          </div>
          <div className="relative z-10">
            <p className="text-xl font-mono tracking-[0.25em] text-white mb-3">
              {cardNumber || '•••• •••• •••• ••••'}
            </p>
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] text-light-200/50 uppercase tracking-wider">Card Holder</p>
                <p className="text-sm font-bold text-white tracking-wide">{cardName || 'YOUR NAME'}</p>
              </div>
              <div>
                <p className="text-[10px] text-light-200/50 uppercase tracking-wider">Expires</p>
                <p className="text-sm font-bold text-white">{cardExpiry || 'MM/YY'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Card Inputs */}
        <div>
          <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-2">Cardholder Name</label>
          <input
            type="text"
            placeholder="John Doe"
            value={cardName}
            onChange={(e) => setCardName(e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
            className={`input-field ${cardErrors.name ? 'border-red-500/50 focus:border-red-500' : ''}`}
          />
          {cardErrors.name && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{cardErrors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-2">Card Number</label>
          <input
            type="text"
            placeholder="1234 5678 9012 3456"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            maxLength={19}
            className={`input-field font-mono text-lg tracking-wider ${cardErrors.number ? 'border-red-500/50 focus:border-red-500' : ''}`}
          />
          {cardErrors.number && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{cardErrors.number}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-2">Expiry Date</label>
            <input
              type="text"
              placeholder="MM/YY"
              value={cardExpiry}
              onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
              maxLength={5}
              className={`input-field font-mono text-center ${cardErrors.expiry ? 'border-red-500/50 focus:border-red-500' : ''}`}
            />
            {cardErrors.expiry && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{cardErrors.expiry}</p>}
          </div>
          <div>
            <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-2">CVV</label>
            <input
              type="password"
              placeholder="•••"
              value={cardCVV}
              onChange={(e) => setCardCVV(e.target.value.replace(/\D/g, '').slice(0, 3))}
              maxLength={3}
              className={`input-field font-mono text-center ${cardErrors.cvv ? 'border-red-500/50 focus:border-red-500' : ''}`}
            />
            {cardErrors.cvv && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{cardErrors.cvv}</p>}
          </div>
        </div>

        <button
          onClick={handleCardSubmit}
          className="w-full py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.01] transition-all duration-300 text-lg flex items-center justify-center gap-2"
        >
          Pay {planPrice} <ChevronRight size={20} />
        </button>

        <p className="text-xs text-light-200/40 text-center flex items-center justify-center gap-1">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
          Your payment details are encrypted and secure
        </p>
      </div>
    );
  }

  // ─── Net Banking Form ───
  if (method === 'netbanking') {
    return (
      <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-400">
        <div>
          <label className="block text-sm font-bold text-light-200 uppercase tracking-wider mb-4">Select Your Bank</label>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
            {BANKS.map((bank) => (
              <button
                key={bank.id}
                onClick={() => { setSelectedBank(bank.id); setBankError(''); }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                  selectedBank === bank.id
                    ? 'border-primary bg-primary/10 shadow-neon'
                    : 'border-white/10 bg-dark-300/50 hover:border-white/20 hover:bg-dark-300'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  selectedBank === bank.id ? 'bg-primary/20' : 'bg-dark-400'
                }`}>
                  <Building2 size={20} className={selectedBank === bank.id ? 'text-primary' : 'text-light-200'} />
                </div>
                <span className={`font-bold text-sm ${selectedBank === bank.id ? 'text-white' : 'text-light-100'}`}>
                  {bank.name}
                </span>
                {selectedBank === bank.id && (
                  <div className="ml-auto w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {bankError && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 px-4 py-3 rounded-lg border border-red-500/20">
            <AlertCircle size={16} />
            <span>{bankError}</span>
          </div>
        )}

        <button
          onClick={handleBankSubmit}
          className="w-full py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-bold rounded-xl hover:shadow-neon hover:scale-[1.01] transition-all duration-300 text-lg flex items-center justify-center gap-2"
        >
          Pay {planPrice} via Net Banking <ChevronRight size={20} />
        </button>
      </div>
    );
  }

  return null;
};

export default PaymentForm;
