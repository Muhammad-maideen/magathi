const mongoose = require('mongoose');

const healthInsurancePolicySchema = new mongoose.Schema({
  policyName: {
    type: String,
    required: true,
    trim: true
  },
  policyType: {
    type: String,
    required: true,
    enum: ['Individual', 'Family', 'Group', 'Senior Citizen', 'Maternity', 'Critical Illness'],
    default: 'Individual'
  },
  coverageAmount: {
    type: Number,
    required: true,
    min: 0
  },
  premium: {
    type: Number,
    required: true,
    min: 0
  },
  duration: {
    type: Number,
    required: true,
    min: 1,
    max: 30 // years
  },
  ageLimit: {
    min: {
      type: Number,
      default: 18,
      min: 0
    },
    max: {
      type: Number,
      default: 65,
      max: 100
    }
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  benefits: [{
    type: String,
    trim: true
  }],
  features: [{
    type: String,
    trim: true
  }],
  exclusions: [{
    type: String,
    trim: true
  }],
  waitingPeriod: {
    type: Number,
    default: 30, // days
    min: 0
  },
  claimSettlementRatio: {
    type: Number,
    min: 0,
    max: 100,
    default: 95
  },
  networkHospitals: {
    type: Number,
    default: 0
  },
  cashlessHospitals: {
    type: Number,
    default: 0
  },
  renewalTerms: {
    type: String,
    default: 'Annual'
  },
  preExistingDiseaseCoverage: {
    type: Boolean,
    default: false
  },
  maternityCoverage: {
    type: Boolean,
    default: false
  },
  criticalIllnessCoverage: {
    type: Boolean,
    default: false
  },
  accidentalCoverage: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Draft'],
    default: 'Active'
  },
  provider: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    logo: {
      type: String,
      trim: true
    },
    website: {
      type: String,
      trim: true
    }
  },
  documents: {
    policyDocument: {
      type: String,
      trim: true
    },
    termsAndConditions: {
      type: String,
      trim: true
    },
    brochure: {
      type: String,
      trim: true
    }
  },
  tags: [{
    type: String,
    trim: true
  }],
  isPopular: {
    type: Boolean,
    default: false
  },
  isRecommended: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: 3
  },
  reviews: [{
    user: {
      type: String,
      required: true
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    comment: {
      type: String,
      trim: true
    },
    date: {
      type: Date,
      default: Date.now
    }
  }],
  viewCount: {
    type: Number,
    default: 0
  },
  inquiryCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for better query performance
healthInsurancePolicySchema.index({ policyName: 'text', description: 'text' });
healthInsurancePolicySchema.index({ policyType: 1, status: 1 });
healthInsurancePolicySchema.index({ coverageAmount: 1, premium: 1 });

module.exports = mongoose.model('HealthInsurancePolicy', healthInsurancePolicySchema);
