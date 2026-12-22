const express = require('express');
const router = express.Router();
const {
  getAllPolicies,
  getPolicyById,
  createPolicy,
  updatePolicy,
  deletePolicy,
  getPopularPolicies,
  getRecommendedPolicies,
  addReview,
  incrementInquiry
} = require('../controllers/healthInsuranceController');
const { authMiddleware } = require('../middleware/auth');

// Test route to ensure the router is working
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Health Insurance API is working!' });
});

// Public routes
router.get('/', getAllPolicies);
router.get('/popular', getPopularPolicies);
router.get('/recommended', getRecommendedPolicies);
router.get('/:id', getPolicyById);
router.post('/:id/inquiry', incrementInquiry);

// Protected routes (require authentication)
router.post('/', authMiddleware, createPolicy);
router.put('/:id', authMiddleware, updatePolicy);
router.delete('/:id', authMiddleware, deletePolicy);
router.post('/:id/review', authMiddleware, addReview);

module.exports = router;
