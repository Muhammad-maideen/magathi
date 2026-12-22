const Question = require("../models/Question");
const User = require("../models/User");

// Submit a new question (public)
exports.submitQuestion = async (req, res) => {
  try {
    const { question, category, user } = req.body;
    
    if (!question || !category || !user.name || !user.email) {
      return res.status(400).json({ message: "Question, category, and user details are required" });
    }

    const newQuestion = new Question({
      question,
      category,
      user: {
        name: user.name,
        email: user.email,
        phone: user.phone || ''
      }
    });

    await newQuestion.save();
    res.status(201).json({ 
      message: "Question submitted successfully",
      question: newQuestion 
    });
  } catch (error) {
    console.error("Submit question error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all questions (admin only)
exports.getAllQuestions = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category, priority } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    const questions = await Question.find(query)
      .populate('answeredBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Question.countDocuments(query);

    res.json({
      questions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error("Get all questions error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get question by ID (admin only)
exports.getQuestionById = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('answeredBy', 'firstName lastName');
    
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    res.json({ question });
  } catch (error) {
    console.error("Get question by ID error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Answer a question (admin only)
exports.answerQuestion = async (req, res) => {
  try {
    const { answer } = req.body;
    
    if (!answer) {
      return res.status(400).json({ message: "Answer is required" });
    }

    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    question.answer = answer;
    question.status = 'answered';
    question.answeredBy = req.user.userId;
    question.answeredAt = new Date();
    question.updatedAt = new Date();

    await question.save();
    await question.populate('answeredBy', 'firstName lastName');

    res.json({ 
      message: "Question answered successfully",
      question 
    });
  } catch (error) {
    console.error("Answer question error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Update question status (admin only)
exports.updateQuestionStatus = async (req, res) => {
  try {
    const { status, priority } = req.body;
    
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    if (status) question.status = status;
    if (priority) question.priority = priority;
    question.updatedAt = new Date();

    await question.save();
    await question.populate('answeredBy', 'firstName lastName');

    res.json({ 
      message: "Question status updated successfully",
      question 
    });
  } catch (error) {
    console.error("Update question status error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete question (admin only)
exports.deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    await Question.findByIdAndDelete(req.params.id);
    res.json({ message: "Question deleted successfully" });
  } catch (error) {
    console.error("Delete question error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get question statistics (admin only)
exports.getQuestionStats = async (req, res) => {
  try {
    const stats = await Question.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const categoryStats = await Question.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    const priorityStats = await Question.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      statusStats: stats,
      categoryStats,
      priorityStats
    });
  } catch (error) {
    console.error("Get question stats error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
