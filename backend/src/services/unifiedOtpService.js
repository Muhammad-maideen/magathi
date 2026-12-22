const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const NotificationService = require('./notificationService');
require('dotenv').config();

// Unified OTP Service - Single source of truth for all OTP operations
class UnifiedOtpService {
  constructor() {
    this.emailTransporter = null;
    this.twilioClient = null;
    this.rateLimitMap = new Map(); // In-memory rate limiting
    this.otpStore = new Map(); // In-memory OTP storage for development
    this.initializeServices();
  }

  // Initialize email and SMS services
  async initializeServices() {
    await this.initializeEmailService();
    await this.initializeSMSService();
  }

  // Initialize Gmail SMTP service
  async initializeEmailService() {
    try {
      const emailUser = process.env.EMAIL_USER;
      const emailPass = process.env.EMAIL_PASS;
      
      if (!emailUser || !emailPass) {
        console.log('❌ EMAIL_USER or EMAIL_PASS not configured in .env');
        console.log('📧 Email service will use console fallback');
        return;
      }

      // Clean password (remove spaces from Gmail App Passwords)
      const cleanPassword = emailPass.replace(/\s/g, '');
      
      // Validate Gmail App Password format (16 characters)
      if (cleanPassword.length !== 16 || cleanPassword.includes('your-')) {
        console.log('❌ Invalid Gmail App Password format');
        console.log('📧 App Password must be 16 characters long');
        console.log('📧 Generate at: https://myaccount.google.com/apppasswords');
        return;
      }

      this.emailTransporter = nodemailer.createTransport({
        service: 'gmail',
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: emailUser,
          pass: cleanPassword
        },
        tls: {
          rejectUnauthorized: false,
          ciphers: 'SSLv3'
        },
        connectionTimeout: 60000, // 60 seconds
        greetingTimeout: 30000, // 30 seconds
        socketTimeout: 60000 // 60 seconds
      });

      // Verify connection with timeout
      const verifyPromise = this.emailTransporter.verify();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('SMTP verification timeout')), 10000); // 10 second timeout
      });
      
      await Promise.race([verifyPromise, timeoutPromise]);
      console.log('✅ Gmail SMTP service initialized successfully');
      console.log(`📧 Email User: ${emailUser}`);
      console.log('🎉 REAL EMAIL DELIVERY ENABLED!');
      
    } catch (error) {
      console.error('❌ Failed to initialize Gmail service:', error.message);
      console.log('📧 Gmail Setup Instructions:');
      console.log('   1. Enable 2-Factor Authentication on your Gmail account');
      console.log('   2. Generate an App Password: https://myaccount.google.com/apppasswords');
      console.log('   3. Use the App Password (not regular password) in EMAIL_PASS');
      console.log('   4. Make sure EMAIL_USER is your full Gmail address');
      this.emailTransporter = null;
    }
  }

  // Initialize Twilio SMS service
  async initializeSMSService() {
    try {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const phoneNumber = process.env.TWILIO_PHONE_NUMBER;
      
      if (!accountSid || !authToken || !phoneNumber) {
        console.log('❌ Twilio credentials not configured in .env');
        console.log('📱 SMS service will use console fallback');
        return;
      }

      // Validate Twilio credentials
      if (!accountSid.startsWith('AC') || accountSid.length !== 34) {
        console.log('❌ Invalid TWILIO_ACCOUNT_SID format');
        console.log('📱 Account SID must start with "AC" and be 34 characters long');
        return;
      }

      if (authToken.length !== 32 || authToken.includes('your-') || !/^[a-zA-Z0-9]+$/.test(authToken)) {
        console.log('❌ Invalid TWILIO_AUTH_TOKEN format');
        console.log('📱 Auth Token must be 32 alphanumeric characters');
        return;
      }

      if (!phoneNumber.startsWith('+') || phoneNumber.length < 10) {
        console.log('❌ Invalid TWILIO_PHONE_NUMBER format');
        console.log('📱 Phone number must start with "+" and be valid');
        return;
      }

      this.twilioClient = twilio(accountSid, authToken);
      this.twilioPhoneNumber = phoneNumber;
      
      console.log('✅ Twilio SMS service initialized successfully');
      console.log(`📱 Account SID: ${accountSid}`);
      console.log(`📱 Phone Number: ${phoneNumber}`);
      console.log('🎉 REAL SMS DELIVERY ENABLED!');
      console.log('📱 Note: Trial accounts can only send to verified numbers');
      
    } catch (error) {
      console.error('❌ Failed to initialize Twilio service:', error.message);
      console.log('📱 Twilio Setup Instructions:');
      console.log('   1. Sign up at https://console.twilio.com/');
      console.log('   2. Get your Account SID and Auth Token');
      console.log('   3. Buy a phone number or use trial number');
      console.log('   4. For trial accounts: Verify numbers at:');
      console.log('      https://console.twilio.com/us1/develop/phone-numbers/manage/verified');
      this.twilioClient = null;
    }
  }

  // Generate 6-digit OTP
  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Normalize phone number to E.164 format
  normalizePhoneNumber(phone) {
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
    
    // Default fallback
    return cleanPhone.startsWith('+') ? cleanPhone : `+91${cleanPhone}`;
  }

  // Validate email format
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Validate phone number format (E.164)
  validatePhone(phone) {
    const normalizedPhone = this.normalizePhoneNumber(phone);
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    return phoneRegex.test(normalizedPhone);
  }

  // Check rate limiting
  checkRateLimit(identifier) {
    // Skip rate limiting in development mode
    if (process.env.NODE_ENV === 'development') {
      console.log('🔓 Development mode: Rate limiting bypassed');
      return { allowed: true };
    }
    
    const now = Date.now();
    const hourAgo = now - (60 * 60 * 1000); // 1 hour ago
    const rateLimitPerHour = parseInt(process.env.OTP_RATE_LIMIT_PER_HOUR) || 3;
    
    if (!this.rateLimitMap.has(identifier)) {
      this.rateLimitMap.set(identifier, []);
    }
    
    const requests = this.rateLimitMap.get(identifier);
    
    // Remove old requests (older than 1 hour)
    const recentRequests = requests.filter(timestamp => timestamp > hourAgo);
    this.rateLimitMap.set(identifier, recentRequests);
    
    if (recentRequests.length >= rateLimitPerHour) {
      const oldestRequest = Math.min(...recentRequests);
      const retryAfter = Math.ceil((oldestRequest + (60 * 60 * 1000) - now) / 1000);
      return {
        allowed: false,
        retryAfter: retryAfter
      };
    }
    
    return { allowed: true };
  }

  // Record OTP request for rate limiting
  recordOTPRequest(identifier) {
    const now = Date.now();
    if (!this.rateLimitMap.has(identifier)) {
      this.rateLimitMap.set(identifier, []);
    }
    this.rateLimitMap.get(identifier).push(now);
  }

  // Send OTP via email
  async sendEmailOTP(email, otp) {
    try {
      if (!this.validateEmail(email)) {
        throw new Error('Invalid email format');
      }

      if (!this.emailTransporter) {
        console.log('📧 Email service not configured, using console fallback');
        this.showConsoleOTP(email, otp, 'email');
        return {
          success: true,
          message: 'OTP generated (check console for OTP)',
          realDelivery: false,
          consoleOTP: otp
        };
      }

      const mailOptions = {
        from: {
          name: 'Magathi Financial Services',
          address: process.env.EMAIL_USER
        },
        to: email,
        subject: '🔐 Your OTP for Magathi Financial Services',
        html: this.getOTPEmailHTML(otp),
        text: this.getOTPEmailText(otp),
        // Add headers to improve delivery
        headers: {
          'X-Priority': '1',
          'X-MSMail-Priority': 'High',
          'Importance': 'high'
        },
        // Add message ID for tracking
        messageId: `<${Date.now()}.${Math.random().toString(36).substr(2, 9)}@magathifinancial.com>`
      };

      // Send with retry mechanism
      let result;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (retryCount < maxRetries) {
        try {
          result = await this.emailTransporter.sendMail(mailOptions);
          break;
        } catch (retryError) {
          retryCount++;
          console.log(`📧 Email send attempt ${retryCount} failed:`, retryError.message);
          
          if (retryCount >= maxRetries) {
            throw retryError;
          }
          
          // Wait before retry
          await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
        }
      }
      
      console.log('✅ Email OTP sent successfully!');
      console.log(`📧 Message ID: ${result.messageId}`);
      console.log(`📧 To: ${email}`);
      console.log(`📧 Response: ${result.response}`);
      console.log('🎉 REAL EMAIL DELIVERED!');
      
      return {
        success: true,
        message: 'OTP sent to your email address successfully',
        realDelivery: true,
        messageId: result.messageId,
        service: 'Gmail SMTP',
        response: result.response
      };

    } catch (error) {
      console.error('❌ Email OTP delivery failed:', error.message);
      console.log('📧 Using console fallback');
      this.showConsoleOTP(email, otp, 'email');
      
      return {
        success: true,
        message: 'OTP generated (check console for OTP)',
        realDelivery: false,
        consoleOTP: otp,
        error: error.message
      };
    }
  }

  // Send OTP via SMS
  async sendSMSOTP(phone, otp) {
    try {
      const normalizedPhone = this.normalizePhoneNumber(phone);
      
      if (!this.validatePhone(normalizedPhone)) {
        throw new Error('Invalid phone number format. Use E.164 format (+91XXXXXXXXXX)');
      }

      if (!this.twilioClient) {
        console.log('📱 SMS service not configured, using console fallback');
        this.showConsoleOTP(normalizedPhone, otp, 'sms');
        return {
          success: true,
          message: 'OTP generated (check console for OTP)',
          realDelivery: false,
          consoleOTP: otp
        };
      }

      const message = await this.twilioClient.messages.create({
        body: `🔐 Magathi Financial Services\n\nYour OTP: ${otp}\nValid for 5 minutes\n\nDo not share with anyone.`,
        from: this.twilioPhoneNumber,
        to: normalizedPhone
      });

      console.log('✅ SMS OTP sent successfully!');
      console.log(`📱 Message SID: ${message.sid}`);
      console.log(`📱 Status: ${message.status}`);
      console.log(`📱 To: ${normalizedPhone}`);
      console.log('🎉 REAL SMS DELIVERED!');
      
      // Check for trial account limitations
      if (message.errorCode === 21211) {
        console.log('⚠️ TRIAL ACCOUNT LIMITATION:');
        console.log('📱 This phone number is not verified in your Twilio trial account');
        console.log('📱 Verify at: https://console.twilio.com/us1/develop/phone-numbers/manage/verified');
      }

      return {
        success: true,
        message: 'OTP sent to your phone number successfully',
        realDelivery: true,
        messageId: message.sid,
        service: 'Twilio',
        status: message.status
      };

    } catch (error) {
      console.error('❌ SMS OTP delivery failed:', error.message);
      console.log('📱 Using console fallback');
      this.showConsoleOTP(phone, otp, 'sms');
      
      // Provide specific error guidance
      let errorMessage = 'Failed to send OTP via SMS';
      if (error.code === 21211) {
        errorMessage = 'Phone number not verified in Twilio trial account. Please verify the number or upgrade your account.';
      } else if (error.code === 21214) {
        errorMessage = 'Invalid phone number format. Please use international format.';
      } else if (error.code === 21610) {
        errorMessage = 'Phone number is blocked or blacklisted.';
      }
      
      return {
        success: true,
        message: 'OTP generated (check console for OTP)',
        realDelivery: false,
        consoleOTP: otp,
        error: errorMessage
      };
    }
  }

  // Show OTP in console for development
  showConsoleOTP(identifier, otp, type) {
    const typeIcon = type === 'email' ? '📧' : '📱';
    const typeName = type === 'email' ? 'EMAIL' : 'SMS';
    
    console.log(`${typeIcon} ${typeName} OTP FOR DEVELOPMENT:`);
    console.log('═══════════════════════════════════════');
    console.log(`${typeIcon} To: ${identifier}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`⏰ Valid for: 5 minutes`);
    console.log('═══════════════════════════════════════');
  }

  // Generate OTP email HTML
  getOTPEmailHTML(otp) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
        <div style="background-color: #53755d; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">Magathi Financial Services</h1>
          <p style="margin: 5px 0 0 0; opacity: 0.9;">Your Trusted Financial Partner</p>
        </div>
        
        <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #53755d; margin-top: 0;">OTP Verification</h2>
          <p style="color: #666; font-size: 16px; line-height: 1.6;">
            Your One-Time Password (OTP) for account verification is:
          </p>
          
          <div style="background-color: #f0f8f0; border: 2px solid #53755d; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; color: #53755d; letter-spacing: 5px;">${otp}</span>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            <strong>Important:</strong>
          </p>
          <ul style="color: #666; font-size: 14px; padding-left: 20px;">
            <li>This OTP is valid for 5 minutes only</li>
            <li>Do not share this OTP with anyone</li>
            <li>If you didn't request this OTP, please ignore this email</li>
          </ul>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              This is an automated message from Magathi Financial Services.<br>
              For support, contact us at support@magathifinancial.com
            </p>
          </div>
        </div>
      </div>
    `;
  }

  // Generate OTP email text
  getOTPEmailText(otp) {
    return `Magathi Financial Services - OTP Verification\n\nYour OTP is: ${otp}\n\nThis OTP is valid for 5 minutes only. Do not share with anyone.\n\nIf you didn't request this OTP, please ignore this message.`;
  }

  // Create and send OTP
  async createAndSendOTP(identifier, type, purpose = 'verification') {
    try {
      console.log(`🔐 Creating OTP for ${type}: ${identifier}, purpose: ${purpose}`);
      
      // Always use in-memory storage for development when MongoDB is not available
      if (mongoose.connection.readyState !== 1 || process.env.NODE_ENV === 'development') {
        console.log('⚠️ Using in-memory storage for development');
        return await this.createAndSendOTPInMemory(identifier, type, purpose);
      }
      
      // Validate input
      if (!identifier || !type) {
        return {
          success: false,
          message: 'Identifier and type are required'
        };
      }

      if (!['email', 'phone'].includes(type)) {
        return {
          success: false,
          message: 'Type must be either "email" or "phone"'
        };
      }

      // Normalize phone number if needed
      const normalizedIdentifier = type === 'phone' ? this.normalizePhoneNumber(identifier) : identifier;
      
      // Validate format
      if (type === 'email' && !this.validateEmail(normalizedIdentifier)) {
        return {
          success: false,
          message: 'Invalid email format'
        };
      }

      if (type === 'phone' && !this.validatePhone(normalizedIdentifier)) {
        return {
          success: false,
          message: 'Invalid phone number format. Use E.164 format (+91XXXXXXXXXX)'
        };
      }

      // Check rate limiting
      const rateLimitCheck = this.checkRateLimit(normalizedIdentifier);
      if (!rateLimitCheck.allowed) {
        const minutes = Math.ceil(rateLimitCheck.retryAfter / 60);
        return {
          success: false,
          message: `Too many OTP requests. Please wait ${minutes} minute${minutes > 1 ? 's' : ''} before trying again.`,
          retryAfter: rateLimitCheck.retryAfter
        };
      }

      // Generate OTP
      const otp = this.generateOTP();
      console.log(`🔐 Generated OTP: ${otp}`);

      // Hash OTP for storage
      const otpHash = await bcrypt.hash(otp, 10);

      // Create OTP record in MongoDB
      const Otp = require('../models/OTP');
      const otpRecord = new Otp({
        identifier: normalizedIdentifier,
        otpHash: otpHash,
        type: type,
        purpose: purpose,
        verified: false,
        attempts: 0
      });

      await otpRecord.save();
      console.log(`✅ OTP saved to MongoDB with ID: ${otpRecord._id}`);

      // Record request for rate limiting
      this.recordOTPRequest(normalizedIdentifier);

      // Send OTP based on type
      let sendResult;
      if (type === 'email') {
        sendResult = await this.sendEmailOTP(normalizedIdentifier, otp);
      } else {
        sendResult = await this.sendSMSOTP(normalizedIdentifier, otp);
      }

      if (sendResult.success) {
        console.log('✅ OTP sent successfully');
        return {
          success: true,
          message: sendResult.message,
          realDelivery: sendResult.realDelivery,
          messageId: sendResult.messageId,
          service: sendResult.service,
          consoleOTP: sendResult.consoleOTP,
          previewUrl: sendResult.previewUrl,
          testAccount: sendResult.testAccount,
          otpLength: otp.length,
          expiresIn: 300 // 5 minutes in seconds
        };
      } else {
        // Clean up the OTP record since delivery failed
        await Otp.findByIdAndDelete(otpRecord._id);
        return {
          success: false,
          message: sendResult.message || 'OTP delivery failed'
        };
      }

    } catch (error) {
      console.error('❌ Create OTP error:', error.message);
      return {
        success: false,
        message: `Failed to create and send OTP: ${error.message}`
      };
    }
  }

  // Verify OTP
  async verifyOTP(identifier, otp, type) {
    try {
      console.log(`🔍 Verifying OTP for ${type}: ${identifier}`);
      
      // Always use in-memory storage for development when MongoDB is not available
      if (mongoose.connection.readyState !== 1 || process.env.NODE_ENV === 'development') {
        console.log('⚠️ Using in-memory storage for development');
        return await this.verifyOTPInMemory(identifier, otp, type);
      }
      
      // Normalize phone number if needed
      const normalizedIdentifier = type === 'phone' ? this.normalizePhoneNumber(identifier) : identifier;
      
      // Find valid OTP in MongoDB
      const Otp = require('../models/OTP');
      const otpRecord = await Otp.findValidOTP(normalizedIdentifier, otp, type);
      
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
  }

  // Cleanup expired OTPs
  async cleanupExpiredOTPs() {
    try {
      const Otp = require('../models/OTP');
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      
      const result = await Otp.deleteMany({
        createdAt: { $lt: fiveMinutesAgo }
      });
      
      console.log(`🧹 Cleaned up ${result.deletedCount} expired OTPs`);
      return result.deletedCount;
    } catch (error) {
      console.error('❌ Cleanup expired OTPs error:', error.message);
      return 0;
    }
  }

  // Get OTP status
  async getOTPStatus(identifier, type) {
    try {
      // Check MongoDB connection
      if (mongoose.connection.readyState !== 1 || process.env.NODE_ENV === 'development') {
        console.log('⚠️ Using in-memory storage for development');
        // For development, return a simple status
        return {
          exists: false,
          message: 'OTP status not available in development mode'
        };
      }
      
      const normalizedIdentifier = type === 'phone' ? this.normalizePhoneNumber(identifier) : identifier;
      const Otp = require('../models/OTP');
      
      const otpRecord = await Otp.findOne({
        identifier: normalizedIdentifier,
        type: type,
        verified: false,
        createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) }
      }).sort({ createdAt: -1 });
      
      if (!otpRecord) {
        return {
          exists: false,
          message: 'No active OTP found'
        };
      }
      
      const timeLeft = Math.max(0, 300 - Math.floor((Date.now() - otpRecord.createdAt.getTime()) / 1000));
      
      return {
        exists: true,
        timeLeft: timeLeft,
        attempts: otpRecord.attempts,
        message: `OTP expires in ${Math.ceil(timeLeft / 60)} minutes`
      };
    } catch (error) {
      console.error('❌ Get OTP status error:', error.message);
      return {
        exists: false,
        message: 'Error checking OTP status'
      };
    }
  }

  // Test email delivery
  async testEmailDelivery(testEmail) {
    try {
      if (!this.emailTransporter) {
        return {
          success: false,
          message: 'Email service not configured'
        };
      }

      const testOTP = this.generateOTP();
      const result = await this.sendEmailOTP(testEmail, testOTP);
      
      return {
        success: result.success,
        message: result.message,
        realDelivery: result.realDelivery,
        messageId: result.messageId,
        service: result.service
      };
    } catch (error) {
      console.error('❌ Test email delivery error:', error.message);
      return {
        success: false,
        message: `Test email delivery failed: ${error.message}`
      };
    }
  }

  // Register user after OTP verification
  async registerUser(userData) {
    console.log('🚀 REGISTER USER CALLED WITH:', userData);
    try {
      // Check MongoDB connection
      if (mongoose.connection.readyState !== 1 || process.env.NODE_ENV === 'development') {
        console.log('⚠️ Using in-memory storage for development');
        // For development, return a mock user
        return {
          success: true,
          message: 'User registered successfully (development mode)',
          user: {
            id: 'dev-user-' + Date.now(),
            email: userData.email,
            phone: userData.phone,
            firstName: userData.firstName || 'User',
            lastName: userData.lastName || 'User',
            isEmailVerified: userData.isEmailVerified || false,
            isPhoneVerified: userData.isPhoneVerified || false,
            isAdmin: false
          }
        };
      }
      
      const User = require('../models/User');
      
      // Normalize phone number for consistent comparison
      const normalizedPhone = userData.phone ? this.normalizePhoneNumber(userData.phone) : userData.phone;
      
      console.log('🔍 Register user debug:', {
        originalPhone: userData.phone,
        normalizedPhone: normalizedPhone,
        email: userData.email
      });
      
      // Check if user already exists by email first
      let user = await User.findOne({ email: userData.email });
      console.log('🔍 User found by email:', user ? {email: user.email, phone: user.phone} : 'No user found by email');
      
      // If not found by email, check by phone
      if (!user) {
        user = await User.findOne({ phone: normalizedPhone });
        console.log('🔍 User found by phone:', user ? {email: user.email, phone: user.phone} : 'No user found by phone');
      }
      
      // If still not found, check for any user with this phone in any format
      if (!user) {
        const allUsersWithPhone = await User.find({ phone: { $exists: true, $ne: null } });
        console.log('🔍 All users with phone numbers:', allUsersWithPhone.map(u => ({email: u.email, phone: u.phone})));
        
        // Check if any user has this phone number in any format
        const userWithSamePhone = allUsersWithPhone.find(u => {
          const userPhoneNormalized = this.normalizePhoneNumber(u.phone);
          return userPhoneNormalized === normalizedPhone;
        });
        
        if (userWithSamePhone) {
          console.log('🔍 Found user with same phone in different format:', {email: userWithSamePhone.email, phone: userWithSamePhone.phone});
          user = userWithSamePhone;
        }
      }
      
      if (user) {
        // Check if we're trying to update the phone number to a different one
        if (user.phone !== normalizedPhone) {
          // Check if another user already has this phone number
          const userWithTargetPhone = await User.findOne({ phone: normalizedPhone });
          
          if (userWithTargetPhone && userWithTargetPhone._id.toString() !== user._id.toString()) {
            console.log('⚠️ Another user already has this phone number:', {
              existingUser: {email: user.email, phone: user.phone},
              targetPhone: normalizedPhone,
              conflictingUser: {email: userWithTargetPhone.email, phone: userWithTargetPhone.phone}
            });
            
            // If the conflicting user has the same email, delete the duplicate
            if (userWithTargetPhone.email === userData.email) {
              console.log('🗑️ Deleting duplicate user with same email');
              await User.deleteOne({ _id: userWithTargetPhone._id });
            } else {
              // Return error - phone number is already taken by another user
              return {
                success: false,
                message: 'Phone number is already registered to another account'
              };
            }
          }
        }
        
        // Update existing user
        user.firstName = userData.firstName || user.firstName;
        user.lastName = userData.lastName || user.lastName;
        user.isEmailVerified = userData.isEmailVerified || user.isEmailVerified;
        user.isPhoneVerified = userData.isPhoneVerified || user.isPhoneVerified;
        user.phone = normalizedPhone || user.phone;
        user.email = userData.email || user.email;
        
        await user.save();
        console.log('✅ User updated successfully');
      } else {
        // Create new user
        try {
          user = new User({
            email: userData.email,
            phone: normalizedPhone,
            firstName: userData.firstName || 'User',
            lastName: userData.lastName || 'User',
            isEmailVerified: userData.isEmailVerified || false,
            isPhoneVerified: userData.isPhoneVerified || false,
            password: 'otp-login' // Placeholder for OTP-based login
          });
          
          await user.save();
          console.log('✅ User created successfully');
        } catch (error) {
          // If duplicate key error, try to find and update the existing user
          if (error.code === 11000) {
            console.log('🔄 Duplicate key error, trying to find existing user...');
            
            // Try to find user by email or phone
            user = await User.findOne({
              $or: [
                { email: userData.email },
                { phone: normalizedPhone }
              ]
            });
            
            if (user) {
              console.log('✅ Found existing user, updating...');
              user.firstName = userData.firstName || user.firstName;
              user.lastName = userData.lastName || user.lastName;
              user.isEmailVerified = userData.isEmailVerified || user.isEmailVerified;
              user.isPhoneVerified = userData.isPhoneVerified || user.isPhoneVerified;
              user.phone = normalizedPhone || user.phone;
              user.email = userData.email || user.email;
              
              await user.save();
              console.log('✅ User updated successfully after duplicate key error');
            } else {
              throw error; // Re-throw if we can't find the user
            }
          } else {
            throw error; // Re-throw if it's not a duplicate key error
          }
        }
        
        // Create notification for new user registration
        try {
          await NotificationService.createUserRegistrationNotification(user);
          console.log('✅ User registration notification created');
        } catch (notificationError) {
          console.error('❌ Error creating user registration notification:', notificationError);
          // Don't fail the registration if notification creation fails
        }
      }
      
      return {
        success: true,
        message: 'User registered successfully',
        user: {
          id: user._id,
          email: user.email,
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified,
          isAdmin: user.isAdmin || false
        }
      };
      
    } catch (error) {
      console.error('❌ Register user error:', error.message);
      return {
        success: false,
        message: `Failed to register user: ${error.message}`
      };
    }
  }

  // Get service status
  getServiceStatus() {
    return {
      email: {
        configured: !!this.emailTransporter,
        service: 'Gmail SMTP'
      },
      sms: {
        configured: !!this.twilioClient,
        service: 'Twilio'
      },
      mongodb: {
        connected: mongoose.connection.readyState === 1,
        state: mongoose.connection.readyState
      },
      inMemoryOTPs: {
        count: this.otpStore.size,
        keys: Array.from(this.otpStore.keys())
      }
    };
  }

  // In-memory OTP storage methods for development
  async createAndSendOTPInMemory(identifier, type, purpose = 'verification') {
    try {
      console.log(`🔐 Creating in-memory OTP for ${type}: ${identifier}, purpose: ${purpose}`);
      
      // Validate input
      if (!identifier || !type) {
        return {
          success: false,
          message: 'Identifier and type are required'
        };
      }

      if (!['email', 'phone'].includes(type)) {
        return {
          success: false,
          message: 'Type must be either "email" or "phone"'
        };
      }

      // Normalize phone number if needed
      const normalizedIdentifier = type === 'phone' ? this.normalizePhoneNumber(identifier) : identifier;
      
      // Validate format
      if (type === 'email' && !this.validateEmail(normalizedIdentifier)) {
        return {
          success: false,
          message: 'Invalid email format'
        };
      }

      if (type === 'phone' && !this.validatePhone(normalizedIdentifier)) {
        return {
          success: false,
          message: 'Invalid phone number format. Use E.164 format (+91XXXXXXXXXX)'
        };
      }

      // Check rate limiting
      const rateLimitCheck = this.checkRateLimit(normalizedIdentifier);
      if (!rateLimitCheck.allowed) {
        const minutes = Math.ceil(rateLimitCheck.retryAfter / 60);
        return {
          success: false,
          message: `Too many OTP requests. Please wait ${minutes} minute${minutes > 1 ? 's' : ''} before trying again.`,
          retryAfter: rateLimitCheck.retryAfter
        };
      }

      // Generate OTP
      const otp = this.generateOTP();
      console.log(`🔐 Generated OTP: ${otp}`);

      // Store OTP in memory
      const otpKey = `${normalizedIdentifier}_${type}_${purpose}`;
      const otpData = {
        otp: otp,
        identifier: normalizedIdentifier,
        type: type,
        purpose: purpose,
        verified: false,
        attempts: 0,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
      };
      this.otpStore.set(otpKey, otpData);
      console.log(`🔐 Stored OTP in memory with key: ${otpKey}`);
      console.log(`🔐 OTP data:`, { otp: otp, identifier: normalizedIdentifier, type, purpose });

      // Record request for rate limiting
      this.recordOTPRequest(normalizedIdentifier);

      // Send OTP based on type
      let sendResult;
      if (type === 'email') {
        sendResult = await this.sendEmailOTP(normalizedIdentifier, otp);
      } else {
        sendResult = await this.sendSMSOTP(normalizedIdentifier, otp);
      }

      if (sendResult.success) {
        console.log('✅ OTP sent successfully');
        return {
          success: true,
          message: sendResult.message,
          realDelivery: sendResult.realDelivery,
          messageId: sendResult.messageId,
          service: sendResult.service,
          consoleOTP: sendResult.consoleOTP,
          previewUrl: sendResult.previewUrl,
          testAccount: sendResult.testAccount,
          otpLength: otp.length,
          expiresIn: 300 // 5 minutes in seconds
        };
      } else {
        // Clean up the OTP record since delivery failed
        this.otpStore.delete(otpKey);
        return {
          success: false,
          message: sendResult.message || 'OTP delivery failed'
        };
      }

    } catch (error) {
      console.error('❌ Create in-memory OTP error:', error.message);
      return {
        success: false,
        message: `Failed to create and send OTP: ${error.message}`
      };
    }
  }

  // Verify in-memory OTP
  async verifyOTPInMemory(identifier, otp, type) {
    try {
      console.log(`🔍 Verifying in-memory OTP for ${type}: ${identifier}`);
      
      // Normalize phone number if needed
      const normalizedIdentifier = type === 'phone' ? this.normalizePhoneNumber(identifier) : identifier;
      
      // Debug: Log all stored OTPs
      console.log(`🔍 All stored OTPs:`, Array.from(this.otpStore.entries()).map(([key, value]) => ({ key, identifier: value.identifier, type: value.type, purpose: value.purpose })));
      
      // Find valid OTP in memory - try different key patterns
      let otpKey = `${normalizedIdentifier}_${type}_login`;
      let otpRecord = this.otpStore.get(otpKey);
      console.log(`🔍 Trying key: ${otpKey}, found:`, !!otpRecord);
      
      // If not found, try with 'verification' purpose
      if (!otpRecord) {
        otpKey = `${normalizedIdentifier}_${type}_verification`;
        otpRecord = this.otpStore.get(otpKey);
        console.log(`🔍 Trying key: ${otpKey}, found:`, !!otpRecord);
      }
      
      // If still not found, try to find any OTP for this identifier and type
      if (!otpRecord) {
        console.log(`🔍 Searching for any OTP with identifier: ${normalizedIdentifier}, type: ${type}`);
        for (const [key, value] of this.otpStore.entries()) {
          if (key.startsWith(`${normalizedIdentifier}_${type}_`)) {
            otpRecord = value;
            otpKey = key;
            console.log(`🔍 Found OTP with key: ${key}`);
            break;
          }
        }
      }
      
      if (!otpRecord) {
        console.log('❌ Invalid or expired OTP');
        return {
          success: false,
          message: 'Invalid or expired OTP'
        };
      }
      
      // Check if OTP is expired
      if (new Date() > otpRecord.expiresAt) {
        console.log('❌ OTP expired');
        this.otpStore.delete(otpKey);
        return {
          success: false,
          message: 'OTP has expired'
        };
      }
      
      // Check attempts
      if (otpRecord.attempts >= 5) {
        console.log('❌ Too many verification attempts');
        this.otpStore.delete(otpKey);
        return {
          success: false,
          message: 'Too many verification attempts. Please request a new OTP.'
        };
      }
      
      // Verify OTP
      console.log(`🔍 Comparing OTP: stored="${otpRecord.otp}", provided="${otp}"`);
      if (otpRecord.otp !== otp) {
        otpRecord.attempts++;
        this.otpStore.set(otpKey, otpRecord);
        console.log(`❌ Invalid OTP. Attempts: ${otpRecord.attempts}`);
        return {
          success: false,
          message: 'Invalid OTP'
        };
      }
      
      // Mark OTP as verified
      otpRecord.verified = true;
      this.otpStore.set(otpKey, otpRecord);
      console.log('✅ OTP verified successfully');
      
      return {
        success: true,
        message: 'OTP verified successfully'
      };
      
    } catch (error) {
      console.error('❌ Verify in-memory OTP error:', error.message);
      return {
        success: false,
        message: `Failed to verify OTP: ${error.message}`
      };
    }
  }
}

// Create and export singleton instance
const unifiedOtpService = new UnifiedOtpService();
module.exports = unifiedOtpService;
