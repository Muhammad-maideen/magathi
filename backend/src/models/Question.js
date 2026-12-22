const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String },
  category: { type: String, required: true },
  user: { 
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String }
  },
  status: { type: String, enum: ['pending', 'answered', 'closed'], default: 'pending' },
  answeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  answeredAt: { type: Date },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Question", questionSchema);

