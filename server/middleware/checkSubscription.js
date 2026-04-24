const User = require('../models/User');

/**
 * Middleware to check and resolve the user's subscription status.
 * Must be used AFTER the `auth` middleware (requires req.user).
 * 
 * Sets req.userPlan to the effective plan after checking expiry.
 * Auto-downgrades expired subscriptions to 'free'.
 */
const checkSubscription = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    let plan = req.user.subscription?.plan || 'free';
    const expiryDate = req.user.subscription?.expiryDate;

    // Auto-downgrade if plan has expired
    if (expiryDate && new Date(expiryDate) < new Date() && plan !== 'free') {
      await User.findByIdAndUpdate(req.user._id, {
        'subscription.plan': 'free',
        'subscription.expiryDate': null
      });
      plan = 'free';
    }

    req.userPlan = plan;
    next();
  } catch (error) {
    console.error('Subscription check error:', error.message);
    // Fail open — default to free so streaming still works with limits
    req.userPlan = 'free';
    next();
  }
};

/**
 * Guard: requires Premium or Pro subscription
 */
const requirePremium = async (req, res, next) => {
  await checkSubscription(req, res, () => {
    if (req.userPlan === 'free') {
      return res.status(403).json({ 
        message: 'Premium or Pro subscription required',
        upgradeRequired: true
      });
    }
    next();
  });
};

/**
 * Guard: requires Pro subscription
 */
const requirePro = async (req, res, next) => {
  await checkSubscription(req, res, () => {
    if (req.userPlan !== 'pro') {
      return res.status(403).json({ 
        message: 'Pro subscription required',
        upgradeRequired: true
      });
    }
    next();
  });
};

module.exports = { checkSubscription, requirePremium, requirePro };
