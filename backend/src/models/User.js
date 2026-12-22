const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    index: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
  },
  password: { 
    type: String,
    minlength: [8, 'Password must be at least 8 characters long'],
    select: false // Don't include password in queries by default
  },
  firstName: { 
    type: String, 
    required: true,
    trim: true,
    minlength: [2, 'First name must be at least 2 characters long'],
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: { 
    type: String, 
    required: true,
    trim: true,
    minlength: [2, 'Last name must be at least 2 characters long'],
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  phone: { 
    type: String, 
    unique: true, 
    sparse: true, 
    index: true,
    trim: true,
    match: [/^\+[1-9]\d{1,14}$/, 'Please provide a valid phone number in E.164 format']
  },
  panCard: { 
    type: String, 
    unique: true, 
    sparse: true,
    uppercase: true,
    trim: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please provide a valid PAN card number']
  },
  panUrl: { type: String }, // URL/path to uploaded PAN card file
  profileImage: { type: String },
  isAdmin: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isPhoneVerified: { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  // Google authentication fields
  googleId: { type: String, unique: true, sparse: true },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  lastLogin: { type: Date },
  loginCount: { type: Number, default: 0 },
  planSubscriptions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Plan' }],
  totalInvestments: { type: Number, default: 0 },
  lastInvestment: { type: Date },
  preferences: {
    notifications: { type: Boolean, default: true },
    newsletter: { type: Boolean, default: true },
    theme: { type: String, default: 'light' }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Hash password before saving (only for local auth users)
userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || this.authProvider === 'google') return next();
  if (this.password) {
    // Use higher salt rounds for better security
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});

// Compare password method (only for local auth users)
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (this.authProvider === 'google') {
    return false; // Google users don't use password authentication
  }
  if (!this.password) {
    return false; // No password set
  }
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to check if user has a password set
userSchema.methods.hasPassword = function() {
  return !!this.password;
};

// Method to validate password strength
userSchema.statics.validatePasswordStrength = function(password) {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  const errors = [];
  
  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  }
  if (!hasUpperCase) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!hasLowerCase) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!hasNumbers) {
    errors.push('Password must contain at least one number');
  }
  if (!hasSpecialChar) {
    errors.push('Password must contain at least one special character');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors
  };
};

// Method to get user data without sensitive information
userSchema.methods.toSafeObject = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.__v;
  return userObject;
};

// Add indexes for efficient queries
userSchema.index({ isActive: 1 });
// Note: googleId index is automatically created by unique: true on the field definition
userSchema.index({ email: 1, isActive: 1 }); // Compound index for email queries
userSchema.index({ phone: 1, isActive: 1 }); // Compound index for phone queries
userSchema.index({ lastLogin: -1 }); // For sorting by last login

module.exports = mongoose.model("User", userSchema);
