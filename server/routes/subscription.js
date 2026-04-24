const router = require('express').Router();
const { auth } = require('../middleware/auth');
const {
  getPlans,
  getMySubscription,
  upgradePlan,
  cancelSubscription
} = require('../controllers/subscriptionController');

// Public
router.get('/plans', getPlans);

// Private (requires auth)
router.get('/me', auth, getMySubscription);
router.post('/upgrade', auth, upgradePlan);
router.post('/cancel', auth, cancelSubscription);

module.exports = router;
