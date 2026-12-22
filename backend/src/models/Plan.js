const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  // Professional Mutual Fund Fields
  schemeName: {
    type: String,
    required: true,
    trim: true
  },
  amcName: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Equity', 'Debt', 'Hybrid', 'Solution Oriented', 'Others']
  },
  subcategory: {
    type: String,
    required: true,
    enum: ['Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Liquid', 'Ultra Short', 'Short Duration', 'Medium Duration', 'Long Duration', 'Gilt', 'Corporate Bond', 'Credit Risk', 'Banking & PSU', 'Infrastructure', 'Technology', 'Healthcare', 'FMCG', 'Auto', 'Energy', 'Others']
  },
  riskometer: {
    type: String,
    required: true,
    enum: ['Low', 'Moderate', 'High']
  },
  nav: {
    type: Number,
    required: true,
    min: 0
  },
  minInvestment: {
    type: Number,
    required: true,
    min: 0
  },
  sipAmount: {
    type: Number,
    required: true,
    min: 0
  },
  expenseRatio: {
    type: Number,
    required: true,
    min: 0,
    max: 15
  },
  exitLoad: {
    type: String,
    required: true,
    trim: true
  },
  fundManager: {
    type: String,
    required: true,
    trim: true
  },
  benchmarkIndex: {
    type: String,
    required: true,
    trim: true
  },
  fundObjective: {
    type: String,
    required: true,
    trim: true
  },
  documents: {
    sid: {
      type: String,
      trim: true
    },
    kim: {
      type: String,
      trim: true
    },
    sai: {
      type: String,
      trim: true
    }
  },
  status: {
    type: String,
    required: true,
    enum: ['Active', 'Inactive'],
    default: 'Active'
  },
  
  // Legacy fields for backward compatibility
  name: {
    type: String,
    trim: true
  },
  riskLevel: {
    type: String,
    enum: ['Very Low', 'Low', 'Medium', 'High', 'Very High']
  },
  returns: {
    type: Number,
    min: 0
  },
  aum: {
    type: Number,
    min: 0
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  },
  launchDate: {
    type: Date
  },
  performance: [{
    month: {
      type: String,
      required: true
    },
    value: {
      type: Number,
      required: true
    }
  }],
  allocation: [{
    name: {
      type: String,
      required: true
    },
    value: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    color: {
      type: String,
      required: true
    }
  }],
  description: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null
  }
}, {
  timestamps: true
});

// Index for better query performance
planSchema.index({ category: 1, subcategory: 1, status: 1 });
planSchema.index({ schemeName: 'text', fundObjective: 'text' });
planSchema.index({ amcName: 1, category: 1 });
planSchema.index({ riskometer: 1, status: 1 });

module.exports = mongoose.model('Plan', planSchema);

