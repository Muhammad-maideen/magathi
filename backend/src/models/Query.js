const mongoose = require("mongoose");

const querySchema = new mongoose.Schema({
  queryId: { type: String, required: true, unique: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  clientName: { type: String, required: true },
  subject: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Technical', 'Billing', 'Account', 'Feature Request', 'Bug Report', 'General'], 
    default: 'General' 
  },
  priority: { 
    type: String, 
    enum: ['Low', 'Medium', 'High', 'Critical'], 
    default: 'Medium' 
  },
  status: { 
    type: String, 
    enum: ['Open', 'In Progress', 'Resolved', 'Closed', 'Cancelled'], 
    default: 'Open' 
  },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedAt: { type: Date },
  resolvedAt: { type: Date },
  closedAt: { type: Date },
  responseTime: { type: Number }, // in hours
  resolution: { type: String },
  attachments: [{ 
    filename: String, 
    originalName: String, 
    path: String, 
    size: Number 
  }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    comment: { type: String, required: true },
    isInternal: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  }],
  tags: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
querySchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Generate query ID if not provided
querySchema.pre('save', function(next) {
  if (!this.queryId) {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.queryId = `Q${year}${month}${random}`;
  }
  next();
});

// Calculate response time when status changes to resolved
querySchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'Resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
    if (this.createdAt) {
      this.responseTime = Math.round((this.resolvedAt - this.createdAt) / (1000 * 60 * 60)); // hours
    }
  }
  next();
});

module.exports = mongoose.model("Query", querySchema);
