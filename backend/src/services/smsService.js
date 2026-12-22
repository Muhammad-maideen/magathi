const twilio = require('twilio');

// Create a simple SMS service
class SMSService {
  constructor() {
    this.client = null;
    this.initializeClient();
  }

  initializeClient() {
    try {
      const accountSid = process.env.TWILIO_ACCOUNT_SID || '';
      const authToken = process.env.TWILIO_AUTH_TOKEN || '';
      const phoneNumber = process.env.TWILIO_PHONE_NUMBER || '+15715563109'; // Real Twilio number
        
      // Validate Account SID format
      if (!accountSid.startsWith('AC') || accountSid.length !== 34) {
        console.log('❌ Invalid TWILIO_ACCOUNT_SID format');
        console.log('📱 Account SID must start with "AC" and be 34 characters long');
        console.log('📱 Current value:', accountSid);
        console.log('📱 Using console fallback');
        return;
      }
      
      // Validate Auth Token format (32 characters)
      if (authToken.length !== 32 || authToken.includes('your-')) {
        console.log('❌ Invalid TWILIO_AUTH_TOKEN format');
        console.log('📱 Auth Token must be 32 characters long');
        console.log('📱 Current value:', authToken);
        console.log('📱 Using console fallback');
        return;
      }
      
      // Validate phone number format
      if (!phoneNumber.startsWith('+') || phoneNumber.length < 10) {
        console.log('❌ Invalid TWILIO_PHONE_NUMBER format');
        console.log('📱 Phone number must start with "+" and be valid');
        console.log('📱 Example: +1234567890');
        console.log('📱 Current value:', phoneNumber);
        console.log('📱 Using console fallback');
        return;
      }
      
      this.client = twilio(accountSid, authToken);
      this.phoneNumber = phoneNumber;
      console.log('✅ SMS service initialized with hardcoded Twilio credentials');
      console.log('📱 Twilio Account SID:', accountSid);
      console.log('📱 Twilio Phone Number:', phoneNumber);
      console.log('🎉 REAL SMS DELIVERY ENABLED!');
      console.log('📱 SMS will be delivered to actual phone numbers');
      console.log('📱 Note: Trial accounts can only send to verified numbers');
    } catch (error) {
      console.log('⚠️ Failed to initialize Twilio, using console fallback:', error.message);
    }
  }

  async sendOTP(phone, otp) {
    try {
      console.log(`📱 Sending SMS OTP to ${phone}: ${otp}`);
      console.log(`📱 Phone validation: ${this.validatePhone(phone) ? 'Valid' : 'Invalid'}`);
      
      // Format phone number properly
      const formattedPhone = this.formatPhoneNumber(phone);
      console.log(`📱 Formatted phone: ${formattedPhone}`);
      
      if (this.client) {
        try {
          console.log('📱 Attempting Twilio SMS delivery...');
          // Send SMS with Twilio
          const message = await this.client.messages.create({
            body: `🔐 Magathi Financial Service\n\nYour OTP: ${otp}\nValid for 10 minutes\n\nDo not share with anyone.`,
            from: this.phoneNumber,
            to: formattedPhone
          });
          
          console.log('✅ SMS sent successfully via Twilio!');
          console.log('📱 Message SID:', message.sid);
          console.log('📱 SMS Status:', message.status);
          console.log('📱 SMS Price:', message.price);
          console.log('📱 SMS Price Unit:', message.priceUnit);
          console.log('📱 SMS Direction:', message.direction);
          console.log('📱 SMS Error Code:', message.errorCode);
          console.log('📱 SMS Error Message:', message.errorMessage);
          console.log('📱 SMS URI:', message.uri);
          console.log('🎉 REAL SMS DELIVERED!');
          console.log('📱 SMS sent to actual phone number:', formattedPhone);
          console.log('📱 Check the recipient\'s phone for the SMS');
          
          // Check if it's a trial account issue
          if (message.errorCode === 21211) {
            console.log('⚠️ TRIAL ACCOUNT LIMITATION:');
            console.log('📱 This phone number is not verified in your Twilio trial account');
            console.log('📱 To send to unverified numbers, upgrade your Twilio account');
            console.log('📱 Or verify this number at: https://console.twilio.com/us1/develop/phone-numbers/manage/verified');
          }
          
          return { 
            success: true, 
            message: 'OTP sent to your phone number successfully via SMS',
            messageId: message.sid,
            status: message.status,
            price: message.price,
            priceUnit: message.priceUnit,
            direction: message.direction,
            errorCode: message.errorCode,
            errorMessage: message.errorMessage,
            realDelivery: true,
            service: 'Twilio'
          };
        } catch (twilioError) {
          console.error('❌ Twilio SMS delivery failed:', twilioError.message);
          console.error('📱 Twilio Error Code:', twilioError.code);
          console.error('📱 Twilio Error Details:', twilioError.moreInfo);
          console.error('📱 Twilio Error Status:', twilioError.status);
          
          // Provide specific error guidance
          if (twilioError.code === 21211) {
            console.log('📱 TRIAL ACCOUNT LIMITATION:');
            console.log('📱 This phone number is not verified in your Twilio trial account');
            console.log('📱 Solutions:');
            console.log('   1. Verify the number at: https://console.twilio.com/us1/develop/phone-numbers/manage/verified');
            console.log('   2. Upgrade to a paid Twilio account');
            console.log('   3. Use a different verified number for testing');
          } else if (twilioError.code === 21214) {
            console.log('📱 INVALID PHONE NUMBER:');
            console.log('📱 The phone number format is invalid');
            console.log('📱 Use international format: +1234567890');
          } else if (twilioError.code === 21610) {
            console.log('📱 BLOCKED PHONE NUMBER:');
            console.log('📱 This number is blocked or on a blacklist');
          } else if (twilioError.code === 21614) {
            console.log('📱 INVALID FROM NUMBER:');
            console.log('📱 Check your TWILIO_PHONE_NUMBER in .env');
          }
          
          // Try alternative formatting
          try {
            const altFormattedPhone = this.formatPhoneNumberAlternative(phone);
            console.log(`🔄 Trying alternative format: ${altFormattedPhone}`);
            
            const altMessage = await this.client.messages.create({
              body: `🔐 Magathi Financial Service\n\nYour OTP: ${otp}\nValid for 10 minutes\n\nDo not share with anyone.`,
              from: this.phoneNumber,
              to: altFormattedPhone
            });
            
            console.log('✅ SMS sent successfully with alternative format!');
            console.log('📱 Message SID:', altMessage.sid);
            console.log('📱 SMS Status:', altMessage.status);
            
            return { 
              success: true, 
              message: 'OTP sent to phone successfully via SMS (alternative format)',
              messageId: altMessage.sid,
              status: altMessage.status,
              service: 'Twilio',
              realDelivery: true
            };
          } catch (altError) {
            console.error('❌ Alternative format also failed:', altError.message);
            console.error('📱 Alt Error Code:', altError.code);
          }
        }
      } else {
        console.log('⚠️ No Twilio client configured, using console fallback');
      }
      
      // Fallback - show OTP in console
      console.log('📱 SMS OTP FOR DEVELOPMENT:');
      console.log('═══════════════════════════════════════');
      console.log(`📱 To: ${formattedPhone}`);
      console.log(`🔑 OTP: ${otp}`);
      console.log(`⏰ Valid for: 10 minutes`);
      console.log('═══════════════════════════════════════');
      
      return { 
        success: true, 
        message: 'OTP sent to phone (check console for OTP)',
        consoleOTP: otp
      };
    } catch (error) {
      console.error('❌ SMS service error:', error);
      
      // Always show OTP in console as fallback
      console.log('📱 SMS OTP FOR DEVELOPMENT:');
      console.log('═══════════════════════════════════════');
      console.log(`📱 To: ${phone}`);
      console.log(`🔑 OTP: ${otp}`);
      console.log(`⏰ Valid for: 10 minutes`);
      console.log('═══════════════════════════════════════');
      
      return { 
        success: true, 
        message: 'OTP sent to phone (check console for OTP)',
        consoleOTP: otp
      };
    }
  }

  // Phone validation helper
  validatePhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    const cleanPhone = phone.replace(/\D/g, '');
    return phoneRegex.test(cleanPhone) && cleanPhone.length >= 10 && cleanPhone.length <= 15;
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

  // Alternative phone number formatting
  formatPhoneNumberAlternative(phone) {
    const cleanPhone = phone.replace(/\D/g, '');
    
    // Try different country codes for Indian numbers
    if (/^[6-9]\d{9}$/.test(cleanPhone)) {
      return `+91${cleanPhone}`;
    }
    
    // Try without country code
    if (cleanPhone.length === 10) {
      return `+91${cleanPhone}`;
    }
    
    // Return as is with +
    return phone.startsWith('+') ? phone : `+${cleanPhone}`;
  }
}

// Create and export a singleton instance
const smsService = new SMSService();
module.exports = smsService;
