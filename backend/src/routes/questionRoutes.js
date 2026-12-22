const express = require("express");
const router = express.Router();
const {
  submitQuestion,
  getAllQuestions,
  getQuestionById,
  answerQuestion,
  updateQuestionStatus,
  deleteQuestion,
  getQuestionStats
} = require("../controllers/questionController");
const { authMiddleware, adminMiddleware } = require("../middleware/auth");

// Public routes
router.post("/submit", submitQuestion);

// Admin routes
router.get("/admin/all", authMiddleware, adminMiddleware, getAllQuestions);
router.get("/admin/:id", authMiddleware, adminMiddleware, getQuestionById);
router.post("/admin/:id/answer", authMiddleware, adminMiddleware, answerQuestion);
router.put("/admin/:id/status", authMiddleware, adminMiddleware, updateQuestionStatus);
router.delete("/admin/:id", authMiddleware, adminMiddleware, deleteQuestion);
router.get("/admin/stats", authMiddleware, adminMiddleware, getQuestionStats);

module.exports = router;
