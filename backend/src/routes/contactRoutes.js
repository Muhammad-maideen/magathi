const express = require('express');
const router = express.Router();
const { submitContactForm, getAllContacts, updateContactStatus, deleteContact } = require('../controllers/contactController');
const { authMiddleware } = require('../middleware/auth');

// Public routes
router.post('/submit', submitContactForm);

// Admin routes (protected)
router.get('/admin/all', authMiddleware, getAllContacts);
router.put('/admin/:id/status', authMiddleware, updateContactStatus);
router.delete('/admin/:id', authMiddleware, deleteContact);

module.exports = router;

