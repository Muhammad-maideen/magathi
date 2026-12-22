const express = require('express');
const router = express.Router();
const {
  getAllPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  getPlanCategories,
  getPlanSubcategories,
  getPlanRiskLevels
} = require('../controllers/plansController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Public routes
router.get('/', getAllPlans);
router.get('/categories', getPlanCategories);
router.get('/subcategories', getPlanSubcategories);
router.get('/risk-levels', getPlanRiskLevels);
router.get('/:id', getPlanById);

// Protected routes (Admin only)
router.post('/', authMiddleware, adminMiddleware, createPlan);
router.put('/:id', authMiddleware, adminMiddleware, updatePlan);
router.delete('/:id', authMiddleware, adminMiddleware, deletePlan);

module.exports = router;

