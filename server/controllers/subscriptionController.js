const User = require('../models/User');

// Plan definitions
const PLANS = {
  free: {
    name: 'Free',
    price: 0,
    interval: null,
    features: [
      '30-second song previews',
      'Browse & discover music',
      'Create up to 3 playlists',
      'Community access',
      'Basic audio quality (128kbps)'
    ]
  },
  premium: {
    name: 'Premium',
    price: 9.99,
    interval: 'month',
    features: [
      'Unlimited full-length streaming',
      'Unlimited playlists',
      'High quality audio (256kbps)',
      'Offline downloads',
      'No ads',
      'Community & group access',
      'Priority support'
    ]
  },
  pro: {
    name: 'Pro',
    price: 19.99,
    interval: 'month',
    features: [
      'Everything in Premium',
      'Ultra HD audio (320kbps / FLAC)',
      'Early access to new releases',
      'Exclusive artist content',
      'Collaboration tools',
      'Analytics dashboard',
      'Artist verification badge',
      'Dedicated support'
    ]
  }
};

/**
 * @desc    Get available subscription plans
 * @route   GET /api/subscription/plans
 * @access  Public
 */
exports.getPlans = async (req, res) => {
  try {
    const plans = Object.entries(PLANS).map(([key, plan]) => ({
      id: key,
      ...plan
    }));
    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Get current user's subscription
 * @route   GET /api/subscription/me
 * @access  Private
 */
exports.getMySubscription = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('subscription');
    
    let plan = user.subscription?.plan || 'free';
    let expiryDate = user.subscription?.expiryDate || null;
    
    // Auto-downgrade if expired
    if (expiryDate && new Date(expiryDate) < new Date() && plan !== 'free') {
      user.subscription.plan = 'free';
      user.subscription.expiryDate = null;
      await user.save();
      plan = 'free';
      expiryDate = null;
    }

    const planDetails = PLANS[plan];

    res.json({
      plan,
      expiryDate,
      ...planDetails,
      isActive: plan !== 'free',
      daysRemaining: expiryDate 
        ? Math.max(0, Math.ceil((new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24)))
        : null
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Upgrade subscription (dummy payment)
 * @route   POST /api/subscription/upgrade
 * @access  Private
 */
exports.upgradePlan = async (req, res) => {
  try {
    const { plan } = req.body;

    if (!plan || !['premium', 'pro'].includes(plan)) {
      return res.status(400).json({ message: 'Invalid plan. Choose "premium" or "pro".' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Check if already on this plan
    if (user.subscription?.plan === plan) {
      return res.status(400).json({ message: `You are already on the ${plan} plan.` });
    }

    // Simulate payment processing delay (response is instant but frontend shows animation)
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30); // +30 days

    user.subscription = {
      plan,
      expiryDate
    };
    await user.save();

    const planDetails = PLANS[plan];

    res.json({
      message: `Successfully upgraded to ${planDetails.name}!`,
      subscription: {
        plan,
        expiryDate,
        ...planDetails,
        isActive: true,
        daysRemaining: 30
      },
      // Simulated transaction receipt
      transaction: {
        id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        amount: planDetails.price,
        currency: 'USD',
        status: 'succeeded',
        date: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc    Cancel subscription (downgrade to free)
 * @route   POST /api/subscription/cancel
 * @access  Private
 */
exports.cancelSubscription = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!user.subscription || user.subscription.plan === 'free') {
      return res.status(400).json({ message: 'You are already on the free plan.' });
    }

    user.subscription = {
      plan: 'free',
      expiryDate: null
    };
    await user.save();

    res.json({
      message: 'Subscription cancelled. You are now on the Free plan.',
      subscription: {
        plan: 'free',
        expiryDate: null,
        ...PLANS.free,
        isActive: false,
        daysRemaining: null
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
