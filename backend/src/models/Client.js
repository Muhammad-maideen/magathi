const mongoose = require("mongoose");

const clientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  school: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  students: { type: Number, required: true, default: 0 },
  phone: { type: String },
  address: { type: String },
  status: { 
    type: String, 
    enum: ['active', 'inactive', 'pending'], 
    default: 'active' 
  },
  subscriptionPlan: { type: String, default: 'basic' },
  startDate: { type: Date, default: Date.now },
  lastActivity: { type: Date, default: Date.now },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
clientSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model("Client", clientSchema);
