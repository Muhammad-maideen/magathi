const mongoose = require("mongoose");

const analyticsSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: {
    type: String,
    enum: ['user_registration', 'plan_subscription', 'revenue', 'blog_view', 'page_view'],
    required: true
  },
  value: { type: Number, required: true },
  metadata: { type: mongoose.Schema.Types.Mixed },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

// Index for efficient queries
analyticsSchema.index({ date: 1, type: 1 });
analyticsSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Analytics", analyticsSchema);
