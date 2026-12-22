const Session = require('../models/Session');
const cron = require('node-cron');

class SessionCleanupService {
  constructor() {
    this.isRunning = false;
  }

  // Start the cleanup service
  start() {
    if (this.isRunning) {
      console.log('Session cleanup service is already running');
      return;
    }

    // Run cleanup every hour
    cron.schedule('0 * * * *', async () => {
      await this.cleanupExpiredSessions();
    });

    // Run cleanup on startup
    this.cleanupExpiredSessions();

    this.isRunning = true;
    console.log('✅ Session cleanup service started');
  }

  // Stop the cleanup service
  stop() {
    if (!this.isRunning) {
      console.log('Session cleanup service is not running');
      return;
    }

    cron.destroy();
    this.isRunning = false;
    console.log('❌ Session cleanup service stopped');
  }

  // Cleanup expired sessions
  async cleanupExpiredSessions() {
    try {
      console.log('🧹 Starting session cleanup...');
      
      // Check if MongoDB is connected
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState !== 1) {
        console.log('⚠️ MongoDB not connected, skipping session cleanup');
        return {
          success: false,
          error: 'MongoDB not connected'
        };
      }
      
      const result = await Session.cleanupExpiredSessions();
      
      console.log(`✅ Session cleanup completed. Removed ${result.deletedCount} expired sessions`);
      
      return {
        success: true,
        deletedCount: result.deletedCount,
        message: `Cleaned up ${result.deletedCount} expired sessions`
      };
    } catch (error) {
      console.error('❌ Session cleanup error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Manual cleanup trigger
  async manualCleanup() {
    return await this.cleanupExpiredSessions();
  }

  // Get session statistics
  async getSessionStats() {
    try {
      const totalSessions = await Session.countDocuments();
      const activeSessions = await Session.countDocuments({ isActive: true });
      const expiredSessions = await Session.countDocuments({ 
        expiresAt: { $lt: new Date() } 
      });
      const inactiveSessions = await Session.countDocuments({ 
        isActive: false 
      });

      return {
        total: totalSessions,
        active: activeSessions,
        expired: expiredSessions,
        inactive: inactiveSessions
      };
    } catch (error) {
      console.error('Error getting session stats:', error);
      return null;
    }
  }
}

module.exports = new SessionCleanupService();
