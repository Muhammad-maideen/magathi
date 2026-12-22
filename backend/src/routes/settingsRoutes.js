const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authMiddleware } = require('../middleware/auth');
const { generalRateLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to all settings routes
router.use(generalRateLimiter);

// All routes require admin authentication
router.use(authMiddleware);

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.'
    });
  }
  next();
};

// Apply admin check to all routes
router.use(requireAdmin);

// GET /api/settings - Get all settings
router.get('/', settingsController.getSettings);

// GET /api/settings/category/:category - Get settings by category
router.get('/category/:category', settingsController.getSettingsByCategory);

// PUT /api/settings - Update settings
router.put('/', settingsController.updateSettings);

// PATCH /api/settings/field - Update specific setting field
router.patch('/field', settingsController.updateSettingField);

// POST /api/settings/validate - Validate settings
router.post('/validate', settingsController.validateSettings);

// POST /api/settings/reset - Reset settings to default
router.post('/reset', settingsController.resetSettings);

// GET /api/settings/history - Get settings history
router.get('/history', settingsController.getSettingsHistory);

module.exports = router;
