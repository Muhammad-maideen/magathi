// Simple SMS Service for testing without Twilio
class SimpleSMSService {
  constructor() {
    console.log('📱 Simple SMS Service initialized');
    console.log('📱 This service shows OTP in console for testing');
    console.log('📱 To enable real SMS delivery, configure Twilio credentials');
  }

  async sendOTP(phone, otp) {
    try {
      console.log(`📱 Sending SMS OTP to ${phone}: ${otp}`);
      
      // Format phone number properly
      const formattedPhone = this.formatPhoneNumber(phone);
      console.log(`📱 Formatted phone: ${formattedPhone}`);
      
      // Show OTP in console with clear formatting
      console.log('📱 SMS OTP FOR TESTING:');
      console.log('═══════════════════════════════════════');
      console.log(`📱 To: ${formattedPhone}`);
      console.log(`🔑 OTP: ${otp}`);
      console.log(`⏰ Valid for: 10 minutes`);
      console.log('📱 Note: This is a test OTP - enter this in the app');
      console.log('═══════════════════════════════════════');
      
      // Simulate a small delay as if sending real SMS
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return { 
        success: true, 
        message: 'OTP sent to your phone number (check console for OTP)',
        consoleOTP: otp,
        realDelivery: false,
        service: 'Console Test'
      };
    } catch (error) {
      console.error('❌ Simple SMS service error:', error);
      
      return { 
        success: false, 
        message: 'Failed to send SMS OTP',
        error: error.message
      };
    }
  }

  // Format phone number for international delivery
  formatPhoneNumber(phone) {
    // Remove all non-digit characters
    const cleanPhone = phone.replace(/\D/g, '');
    
    // If it's a 10-digit Indian number, add +91
    if (/^[6-9]\d{9}$/.test(cleanPhone)) {
      return `+91${cleanPhone}`;
    }
    
    // If it's already international format, return as is
    if (cleanPhone.startsWith('91') && cleanPhone.length === 12) {
      return `+${cleanPhone}`;
    }
    
    // For other international numbers, add + if not present
    if (cleanPhone.length >= 7 && cleanPhone.length <= 15) {
      return cleanPhone.startsWith('+') ? phone : `+${cleanPhone}`;
    }
    
    // Default fallback
    return phone.startsWith('+') ? phone : `+91${phone}`;
  }

  // Phone validation helper
  validatePhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    const cleanPhone = phone.replace(/\D/g, '');
    return phoneRegex.test(cleanPhone) && cleanPhone.length >= 10 && cleanPhone.length <= 15;
  }
}

// Create and export a singleton instance
const simpleSMSService = new SimpleSMSService();
module.exports = simpleSMSService;
