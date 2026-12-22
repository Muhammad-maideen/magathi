const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  identifier: {
    type: String,
    required: true,
    index: true
  },
  otp: {
    type: String,
    required: function() {
      return !this.otpHash; // Only required if otpHash is not provided
    },
    length: 6
  },
  otpHash: {
    type: String,
    required: false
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
otpSchema.index({ identifier: 1, type: 1, createdAt: -1 });

const bcrypt = require('bcryptjs');

// Pre-save middleware to ensure OTP is 6 digits and hash the OTP
otpSchema.pre('save', async function(next) {
  if (this.otp && this.otp.length !== 6) {
    return next(new Error('OTP must be exactly 6 digits'));
  }
  
  // Hash the OTP before saving if it's new or modified
  if (this.isNew || this.isModified('otp')) {
    if (this.otp && !this.otpHash) {
      this.otpHash = await bcrypt.hash(this.otp, 10);
      console.log(`🔐 OTP hashed for ${this.identifier}: ${this.otp} -> ${this.otpHash.substring(0, 20)}...`);
    }
  }
  
  // Ensure we have either otp or otpHash
  if (!this.otp && !this.otpHash) {
    return next(new Error('Either OTP or OTP hash must be provided'));
  }
  
  // If we have otpHash but no otp, that's fine - we're storing hashed OTP
  if (this.otpHash && !this.otp) {
    console.log(`🔐 Storing hashed OTP for ${this.identifier}`);
  }
  
  next();
});

// Static method to generate random 6-digit OTP
otpSchema.statics.generateOTP = function() {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Static method to find valid OTP
otpSchema.statics.findValidOTP = async function(identifier, otp, type) {
  console.log(`🔍 Searching for OTP: identifier=${identifier}, otp=${otp}, type=${type}`);
  
  const otpRecord = await this.findOne({
    identifier,
    type,
    verified: false,
    createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) } // 5 minutes ago
  });
  
  if (!otpRecord) {
    console.log(`❌ No valid OTP record found for ${identifier}`);
    return null;
  }
  
  console.log(`🔍 Found OTP record: ID=${otpRecord._id}, StoredOTP=${otpRecord.otp}, StoredHash=${otpRecord.otpHash ? otpRecord.otpHash.substring(0, 20) + '...' : 'null'}`);
  
  // Verify the OTP using bcrypt
  const isValid = await bcrypt.compare(otp, otpRecord.otpHash);
  console.log(`🔍 OTP comparison result: ${isValid}`);
  
  return isValid ? otpRecord : null;
};

// Instance method to mark as verified
otpSchema.methods.markAsVerified = function() {
  this.verified = true;
  return this.save();
};

// Instance method to increment attempts
otpSchema.methods.incrementAttempts = function() {
  this.attempts += 1;
  return this.save();
};

// Check if model already exists to prevent overwrite error
module.exports = mongoose.models.OTP || mongoose.model('OTP', otpSchema);