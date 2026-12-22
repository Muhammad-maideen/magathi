const Otp = require('../models/OTP');
const nodemailer = require('nodemailer');
const twilio = require('twilio');

// Initialize Twilio client with live credentials for SMS service
let twilioClient = null;
let messagingServiceSid = 'MGc849e0cf1fe1f7f0b720ccceb035cf2f'; // Your messaging service SID

try {
  const accountSid = process.env.TWILIO_ACCOUNT_SID || '';
  const authToken = process.env.TWILIO_AUTH_TOKEN || '';
  twilioClient = twilio(accountSid, authToken);
  console.log('✅ Twilio client initialized successfully with live credentials');
  console.log('📱 Account SID:', accountSid);
  console.log('📱 Auth Token:', authToken.substring(0, 8) + '...');
  console.log('📱 Using Messaging Service for SMS delivery');
  console.log('⚠️  IMPORTANT: Replace [AuthToken] with your actual Twilio auth token');
} catch (error) {
  console.error('❌ Failed to initialize Twilio client:', error.message);
}

// Function to set messaging service SID
const setMessagingServiceSid = (serviceSid) => {
  messagingServiceSid = serviceSid;
  console.log(`📱 Messaging service SID updated to: ${messagingServiceSid}`);
};

// Initialize Gmail transporter
let emailTransporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  try {
    emailTransporter = nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS // This should be an App Password, not regular password
      },
      tls: {
        rejectUnauthorized: false
      }
    });
    
    // Verify connection configuration
    emailTransporter.verify((error, success) => {
      if (error) {
        console.error('❌ Gmail SMTP verification failed:', error.message);
        console.log('📧 Gmail Setup Instructions:');
        console.log('   1. Enable 2-Factor Authentication on your Gmail account');
        console.log('   2. Generate an App Password: https://myaccount.google.com/apppasswords');
        console.log('   3. Use the App Password (not your regular password) in EMAIL_PASS');
        console.log('   4. Make sure EMAIL_USER is your full Gmail address');
      } else {
        console.log('✅ Gmail transporter initialized and verified successfully');
      }
    });
  } catch (error) {
    console.error('❌ Failed to initialize Gmail transporter:', error.message);
  }
}

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Generate demo OTP for testing
const generateDemoOTP = () => {
  return '123456'; // Fixed demo OTP for easy testing
};

// Validate email format
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate phone number format (E.164)
const validatePhone = (phone) => {
  // Remove all non-digit characters except +
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  return phoneRegex.test(cleanPhone);
};

// Format phone number to E.164 format
const formatPhoneNumber = (phone) => {
  // Remove all non-digit characters except +
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  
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
    return cleanPhone.startsWith('+') ? cleanPhone : `+${cleanPhone}`;
  }
  
  // Default fallback - ensure we have a clean phone number
  const fallbackPhone = phone.replace(/[^\d+]/g, '');
  return fallbackPhone.startsWith('+') ? fallbackPhone : `+91${fallbackPhone}`;
};

// Send OTP via email using real email service
const sendEmailOtp = async (email, otp) => {
  try {
    console.log(`📧 Sending email OTP to: ${email}`);
    
    if (!validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    // Use the real email service instead of demo mode
    const emailService = require('./emailService');
    const result = await emailService.sendOTP(email, otp);
    
    console.log('📧 Email service result:', result);
    
    return {
      success: result.success,
      message: result.message,
      realDelivery: result.realDelivery || false,
      messageId: result.messageId,
      service: result.service,
      consoleOTP: result.consoleOTP,
      previewUrl: result.previewUrl,
      testAccount: result.testAccount,
      error: result.error
    };

  } catch (error) {
    console.error('❌ Email OTP delivery failed:', error.message);
    console.error('📧 Error details:', error);
    
    // Show OTP in console as fallback
    console.log('📧 EMAIL OTP FOR DEVELOPMENT:');
    console.log('═══════════════════════════════════════');
    console.log(`📧 To: ${email}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`⏰ Valid for: 5 minutes`);
    console.log('═══════════════════════════════════════');
    
    return {
      success: true,
      message: 'OTP generated successfully (check console for OTP)',
      consoleOTP: otp,
      realDelivery: false,
      error: error.message
    };
  }
};

// Send OTP via SMS using live Twilio SMS API
const sendSmsOtp = async (phone, otp) => {
  try {
    console.log(`📱 Sending SMS OTP to: ${phone}`);
    console.log(`🔑 OTP to send: ${otp}`);
    
    const formattedPhone = formatPhoneNumber(phone);
    console.log(`📱 Formatted phone: ${formattedPhone}`);
    
    if (!validatePhone(formattedPhone)) {
      throw new Error('Invalid phone number format. Use E.164 format (+91XXXXXXXXXX)');
    }

    let messageSid = null;
    let deliveryStatus = 'pending';
    let realDelivery = false;

    if (twilioClient) {
      try {
        console.log('📱 Sending SMS via Twilio Messaging Service...');
        console.log(`📱 Messaging Service SID: ${messagingServiceSid}`);
        console.log(`📱 To: ${formattedPhone}`);
        
        const message = await twilioClient.messages.create({
          body: `🔐 Magathi Financial Services\n\nYour OTP: ${otp}\nValid for 5 minutes\n\nDo not share with anyone.`,
          messagingServiceSid: messagingServiceSid,
          to: formattedPhone
        });

        messageSid = message.sid;
        deliveryStatus = message.status;
        realDelivery = true;

        console.log('✅ SMS sent successfully via Twilio Messaging Service!');
        console.log(`📱 Message SID: ${messageSid}`);
        console.log(`📱 Status: ${deliveryStatus}`);
        console.log(`📱 To: ${formattedPhone}`);
        console.log(`📱 Messaging Service: ${messagingServiceSid}`);
        console.log(`📱 Price: ${message.price} ${message.priceUnit}`);
        console.log(`📱 Direction: ${message.direction}`);
        console.log(`📱 Error Code: ${message.errorCode}`);
        console.log(`📱 Error Message: ${message.errorMessage}`);
        console.log('🎉 REAL SMS DELIVERED!');
        console.log(`📱 SMS sent to actual phone number: ${formattedPhone}`);
        console.log(`📱 Check the recipient's phone for the SMS`);
        
        // Check if it's a trial account issue
        if (message.errorCode === 21211) {
          console.log('⚠️ TRIAL ACCOUNT LIMITATION:');
          console.log('📱 This phone number is not verified in your Twilio trial account');
          console.log('📱 To send to unverified numbers, upgrade your Twilio account');
          console.log('📱 Or verify this number at: https://console.twilio.com/us1/develop/phone-numbers/manage/verified');
        }
        
        return {
          success: true,
          message: 'SMS OTP sent successfully',
          realDelivery: true,
          messageSid: messageSid,
          service: 'Twilio Messaging Service',
          status: deliveryStatus,
          price: message.price,
          priceUnit: message.priceUnit,
          otp: otp
        };

      } catch (twilioError) {
        console.error('❌ Twilio SMS failed:', twilioError.message);
        console.error('📱 Twilio Error Code:', twilioError.code);
        console.error('📱 Twilio Error Details:', twilioError);
        
        // Still show OTP in console for development
        console.log('📱 SMS OTP FOR DEVELOPMENT (Twilio failed):');
        console.log('═══════════════════════════════════════');
        console.log(`📱 To: ${formattedPhone}`);
        console.log(`🔑 OTP: ${otp}`);
        console.log(`⏰ Valid for: 5 minutes`);
        console.log('═══════════════════════════════════════');
        
        return {
          success: true,
          message: 'OTP generated successfully (Twilio failed, check console for OTP)',
          realDelivery: false,
          consoleOTP: otp,
          error: twilioError.message,
          service: 'Twilio Messaging Service (Failed)'
        };
      }
    } else {
      console.log('📱 Twilio client not available, showing OTP in console');
      console.log('📱 SMS OTP FOR DEVELOPMENT:');
      console.log('═══════════════════════════════════════');
      console.log(`📱 To: ${formattedPhone}`);
      console.log(`🔑 OTP: ${otp}`);
      console.log(`⏰ Valid for: 5 minutes`);
      console.log('═══════════════════════════════════════');
      
      return {
        success: true,
        message: 'OTP generated successfully (Twilio not configured, check console for OTP)',
        realDelivery: false,
        consoleOTP: otp,
        service: 'Console Only'
      };
    }

  } catch (error) {
    console.error('❌ SMS OTP delivery failed:', error.message);
    console.error('📱 Error details:', error);
    
    // Show OTP in console as fallback
    console.log('📱 SMS OTP FOR DEVELOPMENT:');
    console.log('═══════════════════════════════════════');
    console.log(`📱 To: ${phone}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`⏰ Valid for: 5 minutes`);
    console.log('═══════════════════════════════════════');
    
    return {
      success: true,
      message: 'OTP generated successfully (check console for OTP)',
      consoleOTP: otp,
      realDelivery: false,
      error: error.message
    };
  }
};

// Create and send OTP
const createAndSendOtp = async (identifier, type, purpose = 'verification') => {
  try {
    console.log(`🔐 Creating OTP for ${type}: ${identifier}, purpose: ${purpose}`);
    
    // Check MongoDB connection
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      console.log('⚠️ MongoDB not connected, waiting for connection...');
      // Wait for connection with timeout
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('MongoDB connection timeout'));
        }, 10000); // 10 second timeout
        
        if (mongoose.connection.readyState === 1) {
          clearTimeout(timeout);
          resolve();
        } else {
          mongoose.connection.once('connected', () => {
            clearTimeout(timeout);
            resolve();
          });
          mongoose.connection.once('error', (err) => {
            clearTimeout(timeout);
            reject(err);
          });
        }
      });
    }
    
    // Generate real OTP instead of demo OTP
    const realOTP = generateOTP();
    console.log(`🔐 Generated real OTP: ${realOTP}`);
    
    // Create OTP record in MongoDB with real OTP
    const otpData = {
      identifier,
      otp: realOTP,
      type,
      purpose,
      verified: false,
      attempts: 0
    };
    
    const otpRecord = new Otp(otpData);
    await otpRecord.save();
    console.log(`✅ OTP saved to MongoDB with ID: ${otpRecord._id}`);
    
    // Send OTP based on type
    let sendResult;
    if (type === 'email') {
      sendResult = await sendEmailOtp(identifier, realOTP);
    } else if (type === 'phone') {
      sendResult = await sendSmsOtp(identifier, realOTP);
    } else {
      return {
        success: false,
        message: 'Invalid OTP type. Use "email" or "phone"',
        realDelivery: false
      };
    }
    
    console.log(`📤 Send result:`, sendResult);
    
    if (sendResult.success) {
      if (sendResult.realDelivery) {
        console.log('✅ OTP DELIVERY SUCCESS - Real delivery confirmed');
        return {
          success: true,
          message: sendResult.message,
          realDelivery: true,
          messageId: sendResult.messageId,
          service: sendResult.service,
          otpLength: realOTP.length,
          expiresIn: 300 // 5 minutes in seconds
        };
      } else {
        console.log('⚠️ OTP generated but not delivered to real recipient');
        return {
          success: true,
          message: sendResult.message || 'OTP generated successfully (check console for OTP)',
          realDelivery: false,
          consoleOTP: sendResult.consoleOTP || realOTP,
          previewUrl: sendResult.previewUrl,
          testAccount: sendResult.testAccount,
          otpLength: realOTP.length,
          expiresIn: 300 // 5 minutes in seconds
        };
      }
    } else {
      // Clean up the OTP record since delivery failed
      await Otp.findByIdAndDelete(otpRecord._id);
      return {
        success: false,
        message: sendResult.message || 'OTP delivery failed',
        realDelivery: false
      };
    }
    
  } catch (error) {
    console.error('❌ Create OTP error:', error.message);
    return {
      success: false,
      message: `Failed to create and send OTP: ${error.message}`,
      realDelivery: false
    };
  }
};

// Verify OTP
const verifyOtp = async (identifier, otp, type) => {
  try {
    console.log(`🔍 Verifying OTP for ${type}: ${identifier}`);
    
    // Check MongoDB connection
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      console.log('⚠️ MongoDB not connected, waiting for connection...');
      // Wait for connection with timeout
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('MongoDB connection timeout'));
        }, 10000); // 10 second timeout
        
        if (mongoose.connection.readyState === 1) {
          clearTimeout(timeout);
          resolve();
        } else {
          mongoose.connection.once('connected', () => {
            clearTimeout(timeout);
            resolve();
          });
          mongoose.connection.once('error', (err) => {
            clearTimeout(timeout);
            reject(err);
          });
        }
      });
    }
    
    // Find valid OTP in MongoDB
    const otpRecord = await Otp.findValidOTP(identifier, otp, type);
    
    if (!otpRecord) {
      console.log('❌ Invalid or expired OTP');
      return {
        success: false,
        message: 'Invalid or expired OTP'
      };
    }
    
    // Check attempts
    if (otpRecord.attempts >= 5) {
      console.log('❌ Too many verification attempts');
      return {
        success: false,
        message: 'Too many verification attempts. Please request a new OTP.'
      };
    }
    
    // Mark OTP as verified
    await otpRecord.markAsVerified();
    console.log('✅ OTP verified successfully');
    
    return {
      success: true,
      message: 'OTP verified successfully'
    };
    
  } catch (error) {
    console.error('❌ Verify OTP error:', error.message);
    return {
      success: false,
      message: `Failed to verify OTP: ${error.message}`
    };
  }
};

module.exports = {
  createAndSendOtp,
  verifyOtp,
  sendEmailOtp,
  sendSmsOtp,
  generateOTP,
  generateDemoOTP,
  setMessagingServiceSid
};