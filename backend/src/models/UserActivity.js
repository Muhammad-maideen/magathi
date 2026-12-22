const mongoose = require("mongoose");

const userActivitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: {
    type: String,
    enum: ['login', 'logout', 'plan_view', 'plan_subscribe', 'blog_view', 'blog_like', 'calculator_use', 'profile_update'],
    required: true
  },
  details: { type: mongoose.Schema.Types.Mixed },
  ipAddress: { type: String },
  userAgent: { type: String },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  blogId: { type: mongoose.Schema.Types.ObjectId, ref: 'Blog' },
  createdAt: { type: Date, default: Date.now }
});

// Index for efficient queries
userActivitySchema.index({ userId: 1, createdAt: -1 });
userActivitySchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model("UserActivity", userActivitySchema);
