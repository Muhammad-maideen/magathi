const express = require("express");
const router = express.Router();
const {
  adminLogin,
  adminLogout,
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  updateUser,
  deleteUser,
  getUserDetails,
  updateUserStatus,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  createNotification,
  getAnalytics,
  getUserActivity,
  getSystemHealth,
  updateAdminProfile,
  // Client Management
  getAllClients,
  createClient,
  updateClient,
  deleteClient,
  // Payment Management
  getAllPayments,
  createPayment,
  updatePayment,
  deletePayment,
  // Invoice Management
  getAllInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  // Query Management
  getAllQueries,
  createQuery,
  updateQuery,
  deleteQuery
} = require("../controllers/adminController");
const { authMiddleware, adminMiddleware } = require("../middleware/auth");
const { validateLogin, sanitizeInput } = require("../middleware/validation");
const { authRateLimiter } = require("../middleware/rateLimiter");

// Admin login route (no auth required)
router.post("/login", 
  sanitizeInput,
  validateLogin, 
  authRateLimiter, 
  adminLogin
);

// Admin logout route (no auth required)
router.post("/logout", adminLogout);

// All other admin routes require authentication and admin role
router.use(authMiddleware);
router.use(adminMiddleware);

// Dashboard
router.get("/dashboard", getDashboardStats);

// User Management
router.get("/users", getAllUsers);
router.get("/users/:id", getUserDetails);
router.put("/users/:id", updateUser);
router.put("/users/:id/role", updateUserRole);
router.put("/users/:id/status", updateUserStatus);
router.delete("/users/:id", deleteUser);

// Notifications
router.get("/notifications", getNotifications);
router.put("/notifications/:id/read", markNotificationAsRead);
router.put("/notifications/read-all", markAllNotificationsAsRead);
router.post("/notifications", createNotification);

// Analytics
router.get("/analytics", getAnalytics);
router.get("/user-activity", getUserActivity);

// System
router.get("/system-health", getSystemHealth);

// Profile
router.put("/profile", updateAdminProfile);

// Client Management
router.get("/clients", getAllClients);
router.post("/clients", createClient);
router.put("/clients/:id", updateClient);
router.delete("/clients/:id", deleteClient);

// Payment Management
router.get("/payments", getAllPayments);
router.post("/payments", createPayment);
router.put("/payments/:id", updatePayment);
router.delete("/payments/:id", deletePayment);

// Invoice Management
router.get("/invoices", getAllInvoices);
router.post("/invoices", createInvoice);
router.put("/invoices/:id", updateInvoice);
router.delete("/invoices/:id", deleteInvoice);

// Query Management
router.get("/queries", getAllQueries);
router.post("/queries", createQuery);
router.put("/queries/:id", updateQuery);
router.delete("/queries/:id", deleteQuery);

module.exports = router;
