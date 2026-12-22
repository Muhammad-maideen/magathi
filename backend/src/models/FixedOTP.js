const mongoose = require('mongoose');

const fixedOtpSchema = new mongoose.Schema({
  identifier: {
    type: String,
    required: true,
    index: true
  },
  otp: {
    type: String,
    required: true,
    length: 6
  },
  type: {
    type: String,
    required: true,
    enum: ['email', 'phone']
  },
  purpose: {
    type: String,
    default: 'verification',
    enum: ['login', 'registration', 'password_reset', 'verification']
  },
  verified: {
    type: Boolean,
    default: false
  },
  attempts: {
    type: Number,
    default: 0,
    max: 5
  },
  messageSid: {
    type: String, // Twilio message SID for SMS tracking
    sparse: true
  },
  deliveryStatus: {
    type: String,
    enum: ['pending', 'sent', 'delivered', 'failed', 'undelivered'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300 // 5 minutes TTL
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
fixedOtpSchema.index({ identifier: 1, type: 1, createdAt: -1 });

// Pre-save middleware to ensure OTP is 6 digits
fixedOtpSchema.pre('save', async function(next) {
  if (this.otp && this.otp.length !== 6) {
    return next(new Error('OTP must be exactly 6 digits'));
  }
  next();
});

// Static method to generate random 6-digit OTP
fixedOtpSchema.statics.generateOTP = function() {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Static method to find valid OTP (simplified - no hashing)
fixedOtpSchema.statics.findValidOTP = async function(identifier, otp, type) {
  const otpRecord = await this.findOne({
    identifier,
    type,
    verified: false,
    createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) } // 5 minutes ago
  }).sort({ createdAt: -1 }); // Get the most recent OTP
  
  if (!otpRecord) {
    return null;
  }
  
  // Simple string comparison (for debugging)
  const isValid = otpRecord.otp === otp;
  return isValid ? otpRecord : null;
};

// Instance method to mark as verified
fixedOtpSchema.methods.markAsVerified = function() {
  this.verified = true;
  return this.save();
};

// Instance method to increment attempts
fixedOtpSchema.methods.incrementAttempts = function() {
  this.attempts += 1;
  return this.save();
};

// Check if model already exists to prevent overwrite error
module.exports = mongoose.models.FixedOTP || mongoose.model('FixedOTP', fixedOtpSchema);
