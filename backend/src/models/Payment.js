const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  description: { type: String, required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'USD' },
  paymentMethod: { 
    type: String, 
    enum: ['Credit Card', 'Visa Card', 'Debit Card', 'Bank Transfer', 'PayPal'], 
    required: true 
  },
  status: { 
    type: String, 
    enum: ['Pending', 'Completed', 'Failed', 'Cancelled', 'Refunded'], 
    default: 'Pending' 
  },
  transactionId: { type: String, unique: true, sparse: true },
  paymentDate: { type: Date, default: Date.now },
  dueDate: { type: Date },
  category: { 
    type: String, 
    enum: ['Subscription', 'Service', 'Product', 'Maintenance', 'Other'], 
    default: 'Service' 
  },
  notes: { type: String },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
paymentSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Generate transaction ID if not provided
paymentSchema.pre('save', function(next) {
  if (!this.transactionId && this.status === 'Completed') {
    this.transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  next();
});

module.exports = mongoose.model("Payment", paymentSchema);
