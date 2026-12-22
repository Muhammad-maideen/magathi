const mongoose = require("mongoose");

const userLoginSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  email: { 
    type: String, 
    required: true,
    index: true 
  },
  firstName: { 
    type: String, 
    required: true 
  },
  lastName: { 
    type: String, 
    required: true 
  },
  phone: { 
    type: String 
  },
  panCard: { 
    type: String 
  },
  profileImage: { 
    type: String 
  },
  isAdmin: { 
    type: Boolean, 
    default: false 
  },
  isEmailVerified: { 
    type: Boolean, 
    default: false 
  },
  isPhoneVerified: { 
    type: Boolean, 
    default: false 
  },
  authProvider: { 
    type: String, 
    enum: ['local', 'google'], 
    default: 'local' 
  },
  sessionToken: { 
    type: String, 
    required: true,
    unique: true,
    index: true 
  },
  refreshToken: { 
    type: String, 
    required: true,
    unique: true,
    index: true 
  },
  deviceInfo: {
    userAgent: { type: String },
    ipAddress: { type: String },
    deviceType: { type: String, enum: ['desktop', 'mobile', 'tablet', 'unknown'], default: 'unknown' },
    browser: { type: String },
    os: { type: String }
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  lastActivity: { 
    type: Date, 
    default: Date.now 
  },
  expiresAt: { 
    type: Date, 
    required: true 
  },
  loginTime: { 
    type: Date, 
    default: Date.now 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Index for efficient queries
userLoginSchema.index({ userId: 1, isActive: 1 });
userLoginSchema.index({ sessionToken: 1, isActive: 1 });
userLoginSchema.index({ refreshToken: 1, isActive: 1 });
userLoginSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Update lastActivity on save
userLoginSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static method to create a new user login session
userLoginSchema.statics.createUserLogin = async function(user, sessionToken, refreshToken, deviceInfo = {}) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiration

  const userLogin = new this({
    userId: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    panCard: user.panCard,
    profileImage: user.profileImage,
    isAdmin: user.isAdmin,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    authProvider: user.authProvider,
    sessionToken,
    refreshToken,
    deviceInfo,
    expiresAt
  });

  return await userLogin.save();
};

// Static method to find active user login by session token
userLoginSchema.statics.findActiveUserLogin = async function(sessionToken) {
  return await this.findOne({ 
    sessionToken, 
    isActive: true, 
    expiresAt: { $gt: new Date() } 
  });
};

// Static method to find active user login by refresh token
userLoginSchema.statics.findActiveUserLoginByRefreshToken = async function(refreshToken) {
  return await this.findOne({ 
    refreshToken, 
    isActive: true, 
    expiresAt: { $gt: new Date() } 
  });
};

// Static method to deactivate all user logins for a user
userLoginSchema.statics.deactivateUserLogins = async function(userId) {
  return await this.updateMany(
    { userId, isActive: true },
    { isActive: false, updatedAt: new Date() }
  );
};

// Static method to deactivate a specific user login
userLoginSchema.statics.deactivateUserLogin = async function(sessionToken) {
  return await this.updateOne(
    { sessionToken },
    { isActive: false, updatedAt: new Date() }
  );
};

// Static method to cleanup expired user logins
userLoginSchema.statics.cleanupExpiredUserLogins = async function() {
  return await this.deleteMany({
    $or: [
      { expiresAt: { $lt: new Date() } },
      { isActive: false, updatedAt: { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } // Remove inactive sessions older than 7 days
    ]
  });
};

// Static method to get user login statistics
userLoginSchema.statics.getUserLoginStats = async function(userId) {
  const activeLogins = await this.countDocuments({ userId, isActive: true });
  const totalLogins = await this.countDocuments({ userId });
  const recentLogins = await this.find({ userId })
    .sort({ loginTime: -1 })
    .limit(5)
    .select('loginTime deviceInfo.deviceType deviceInfo.browser');
  
  return {
    activeLogins,
    totalLogins,
    recentLogins
  };
};

// Instance method to update last activity
userLoginSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

// Instance method to deactivate user login
userLoginSchema.methods.deactivate = function() {
  this.isActive = false;
  this.updatedAt = new Date();
  return this.save();
};

module.exports = mongoose.model("UserLogin", userLoginSchema);
