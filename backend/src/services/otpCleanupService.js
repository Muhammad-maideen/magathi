const cron = require('node-cron');
const unifiedOtpService = require('./unifiedOtpService');

class OTPCleanupService {
  constructor() {
    this.isRunning = false;
  }

  // Start the cleanup service
  start() {
    if (this.isRunning) {
      console.log('🧹 OTP cleanup service is already running');
      return;
    }

    // Run cleanup every 5 minutes
    this.cleanupJob = cron.schedule('*/5 * * * *', async () => {
      await this.cleanupExpiredOTPs();
    }, {
      scheduled: false
    });

    this.cleanupJob.start();
    this.isRunning = true;
    console.log('🧹 OTP cleanup service started - running every 5 minutes');
  }

  // Stop the cleanup service
  stop() {
    if (this.cleanupJob) {
      this.cleanupJob.stop();
      this.cleanupJob = null;
    }
    this.isRunning = false;
    console.log('🧹 OTP cleanup service stopped');
  }

  // Cleanup expired OTPs
  async cleanupExpiredOTPs() {
    try {
      console.log('🧹 Starting OTP cleanup...');
      const deletedCount = await unifiedOtpService.cleanupExpiredOTPs();
      console.log(`🧹 Cleanup completed - removed ${deletedCount} expired OTPs`);
    } catch (error) {
      console.error('❌ OTP cleanup error:', error.message);
    }
  }

  // Manual cleanup (for testing)
  async manualCleanup() {
    console.log('🧹 Manual OTP cleanup triggered...');
    await this.cleanupExpiredOTPs();
  }
}

// Create and export singleton instance
const otpCleanupService = new OTPCleanupService();
module.exports = otpCleanupService;
