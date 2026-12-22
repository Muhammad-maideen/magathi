const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  token: { 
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
  isActive: { type: Boolean, default: true },
  lastActivity: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Index for efficient queries
sessionSchema.index({ userId: 1, isActive: 1 });
sessionSchema.index({ token: 1, isActive: 1 });
sessionSchema.index({ refreshToken: 1, isActive: 1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Update lastActivity on save
sessionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static method to create a new session
sessionSchema.statics.createSession = async function(userId, token, refreshToken, deviceInfo = {}) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiration

  const session = new this({
    userId,
    token,
    refreshToken,
    deviceInfo,
    expiresAt
  });

  return await session.save();
};

// Static method to find active session by token
sessionSchema.statics.findActiveSession = async function(token) {
  return await this.findOne({ 
    token, 
    isActive: true, 
    expiresAt: { $gt: new Date() } 
  }).populate('userId', '-password');
};

// Static method to find active session by refresh token
sessionSchema.statics.findActiveSessionByRefreshToken = async function(refreshToken) {
  return await this.findOne({ 
    refreshToken, 
    isActive: true, 
    expiresAt: { $gt: new Date() } 
  }).populate('userId', '-password');
};

// Static method to deactivate all sessions for a user
sessionSchema.statics.deactivateUserSessions = async function(userId) {
  return await this.updateMany(
    { userId, isActive: true },
    { isActive: false, updatedAt: new Date() }
  );
};

// Static method to deactivate a specific session
sessionSchema.statics.deactivateSession = async function(token) {
  return await this.updateOne(
    { token },
    { isActive: false, updatedAt: new Date() }
  );
};

// Static method to cleanup expired sessions
sessionSchema.statics.cleanupExpiredSessions = async function() {
  return await this.deleteMany({
    $or: [
      { expiresAt: { $lt: new Date() } },
      { isActive: false, updatedAt: { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } // Remove inactive sessions older than 7 days
    ]
  });
};

// Instance method to update last activity
sessionSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

// Instance method to deactivate session
sessionSchema.methods.deactivate = function() {
  this.isActive = false;
  this.updatedAt = new Date();
  return this.save();
};

module.exports = mongoose.model("Session", sessionSchema);
