const nodemailer = require('nodemailer');
const twilio = require('twilio');
const OTP = require('../models/OTP');

class SendOTPService {
  constructor() {
    this.emailTransporter = null;
    this.twilioClient = null;
    this.initializeServices();
  }

  initializeServices() {
    // Initialize Email Service
    this.initializeEmailService();
    
    // Initialize SMS Service
    this.initializeSMSService();
  }

  initializeEmailService() {
    try {
      const emailUser = process.env.EMAIL_USER;
      const emailPass = process.env.EMAIL_PASS;
      
      if (emailUser && emailPass) {
        this.emailTransporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: emailUser,
            pass: emailPass
          },
          tls: {
            rejectUnauthorized: false
          }
        });
        
        console.log('✅ Email service initialized with Gmail SMTP');
        console.log(`📧 Email User: ${emailUser}`);
        console.log('📧 Email service ready for real delivery');
      } else {
        console.log('❌ EMAIL_USER or EMAIL_PASS not configured');
        console.log('📧 Please set EMAIL_USER and EMAIL_PASS in .env file');
        throw new Error('Email credentials not configured');
      }
    } catch (error) {
      console.error('❌ Failed to initialize email service:', error.message);
      throw error;
    }
  }

  initializeSMSService() {
    try {
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const phoneNumber = process.env.TWILIO_PHONE_NUMBER;
      
      if (accountSid && authToken && phoneNumber) {
        // Validate credentials - make validation less strict for testing
        if (!accountSid.startsWith('AC') || accountSid.length < 20) {
          console.log('❌ Invalid TWILIO_ACCOUNT_SID format');
          console.log('📱 Please set a valid TWILIO_ACCOUNT_SID in .env file');
          console.log('📱 SMS service will be disabled');
          return;
        }
        
        if (authToken.length < 20 || authToken.includes('your-')) {
          console.log('❌ Invalid TWILIO_AUTH_TOKEN format');
          console.log('📱 Please set a valid TWILIO_AUTH_TOKEN in .env file');
          console.log('📱 SMS service will be disabled');
          return;
        }
        
        if (!phoneNumber.startsWith('+') || phoneNumber.length < 10) {
          console.log('❌ Invalid TWILIO_PHONE_NUMBER format');
          console.log('📱 Please set a valid TWILIO_PHONE_NUMBER in .env file');
          console.log('📱 SMS service will be disabled');
          return;
        }
        
        this.twilioClient = twilio(accountSid, authToken);
        console.log('✅ SMS service initialized with Twilio');
        console.log(`📱 Twilio Account SID: ${accountSid}`);
        console.log(`📱 Twilio Phone Number: ${phoneNumber}`);
        console.log('📱 SMS service ready for real delivery');
      } else {
        console.log('❌ Twilio credentials not configured');
        console.log('📱 Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in .env file');
        console.log('📱 SMS service will be disabled');
      }
    } catch (error) {
      console.error('❌ Failed to initialize SMS service:', error.message);
      console.log('📱 SMS service will be disabled');
    }
  }

  // Generate and save OTP to MongoDB
  async generateAndSaveOTP(identifier, type, purpose = 'login') {
    try {
      // Generate 6-digit OTP
      const otp = OTP.generateOTP();
      
      // Create new OTP document
      const otpDoc = new OTP({
        identifier,
        otp,
        type,
        purpose,
        verified: false,
        attempts: 0
      });
      
      // Save to MongoDB
      await otpDoc.save();
      
      console.log(`✅ OTP generated and saved for ${type}: ${identifier}`);
      console.log(`🔑 OTP: ${otp} (expires in 5 minutes)`);
      
      return {
        success: true,
        otp: otp,
        otpId: otpDoc._id,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 minutes from now
      };
    } catch (error) {
      console.error('❌ Failed to generate and save OTP:', error.message);
      throw error;
    }
  }

  // Send OTP via Email
  async sendEmailOTP(identifier, otp) {
    try {
      if (!this.emailTransporter) {
        console.log('❌ Email transporter not initialized, trying to reinitialize...');
        this.initializeEmailService();
        if (!this.emailTransporter) {
          throw new Error('Email service not initialized');
        }
      }

      console.log(`📧 Preparing to send email OTP to: ${identifier}`);
      console.log(`📧 Using email service: ${process.env.EMAIL_USER}`);

      const mailOptions = {
        from: `"Magathi Financial Services" <${process.env.EMAIL_USER}>`,
        to: identifier,
        subject: '🔐 Your OTP for Magathi Financial Services',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
            <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #2c3e50; margin: 0;">🔐 OTP Verification</h1>
                <p style="color: #7f8c8d; margin: 10px 0 0 0;">Magathi Financial Services</p>
              </div>
              
              <div style="background-color: #ecf0f1; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="color: #2c3e50; margin: 0 0 15px 0; text-align: center;">Your OTP Code</h2>
                <div style="text-align: center;">
                  <span style="font-size: 32px; font-weight: bold; color: #e74c3c; letter-spacing: 5px; background-color: white; padding: 15px 25px; border-radius: 8px; border: 2px solid #e74c3c;">${otp}</span>
                </div>
              </div>
              
              <div style="margin-bottom: 20px;">
                <p style="color: #2c3e50; margin: 0 0 10px 0;"><strong>Important:</strong></p>
                <ul style="color: #7f8c8d; margin: 0; padding-left: 20px;">
                  <li>This OTP is valid for <strong>5 minutes</strong> only</li>
                  <li>Do not share this OTP with anyone</li>
                  <li>If you didn't request this OTP, please ignore this email</li>
                </ul>
              </div>
              
              <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ecf0f1;">
                <p style="color: #95a5a6; font-size: 12px; margin: 0;">
                  This is an automated message from Magathi Financial Services.<br>
                  Please do not reply to this email.
                </p>
              </div>
            </div>
          </div>
        `,
        text: `Your OTP for Magathi Financial Services is: ${otp}. This OTP is valid for 5 minutes. Do not share with anyone.`
      };

      console.log(`📧 Sending email OTP to: ${identifier}`);
      console.log(`📧 From: ${process.env.EMAIL_USER}`);
      console.log(`📧 Subject: OTP Verification`);
      
      const result = await this.emailTransporter.sendMail(mailOptions);
      
      console.log('✅ Email OTP sent successfully!');
      console.log(`📧 Message ID: ${result.messageId}`);
      console.log(`📧 Response: ${result.response}`);
      console.log(`📧 Accepted: ${JSON.stringify(result.accepted)}`);
      console.log(`📧 Rejected: ${JSON.stringify(result.rejected)}`);
      console.log(`📧 Envelope: ${JSON.stringify(result.envelope)}`);
      
      if (result.accepted && result.accepted.length > 0) {
        console.log(`🎉 EMAIL DELIVERED SUCCESSFULLY TO: ${identifier}`);
        return {
          success: true,
          message: 'OTP sent to your email address successfully',
          messageId: result.messageId,
          service: 'Gmail SMTP',
          delivered: true,
          recipient: identifier
        };
      } else {
        throw new Error('Email was not accepted by the recipient server');
      }
    } catch (error) {
      console.error('❌ Failed to send email OTP:', error.message);
      console.error('📧 Error details:', error);
      console.error('📧 Error code:', error.code);
      console.error('📧 Error response:', error.response);
      
      return {
        success: false,
        message: 'Failed to send OTP via email: ' + error.message,
        error: error.message,
        delivered: false
      };
    }
  }

  // Send OTP via SMS
  async sendSMSOTP(identifier, otp) {
    try {
      if (!this.twilioClient) {
        console.log('❌ Twilio client not initialized, trying to reinitialize...');
        this.initializeSMSService();
        if (!this.twilioClient) {
          throw new Error('SMS service not initialized');
        }
      }

      // Format phone number
      const formattedPhone = this.formatPhoneNumber(identifier);
      
      console.log(`📱 Preparing to send SMS OTP to: ${formattedPhone}`);
      console.log(`📱 From Twilio number: ${process.env.TWILIO_PHONE_NUMBER}`);
      console.log(`📱 OTP: ${otp}`);
      
      const message = await this.twilioClient.messages.create({
        body: `🔐 Magathi Financial Services\n\nYour OTP: ${otp}\nValid for 5 minutes\n\nDo not share with anyone.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: formattedPhone
      });
      
      console.log('✅ SMS OTP sent successfully!');
      console.log(`📱 Message SID: ${message.sid}`);
      console.log(`📱 Status: ${message.status}`);
      console.log(`📱 To: ${formattedPhone}`);
      console.log(`📱 From: ${message.from}`);
      console.log(`📱 Price: ${message.price} ${message.priceUnit}`);
      console.log(`📱 Direction: ${message.direction}`);
      console.log(`📱 Error Code: ${message.errorCode}`);
      console.log(`📱 Error Message: ${message.errorMessage}`);
      
      if (message.status === 'queued' || message.status === 'sent' || message.status === 'delivered') {
        console.log(`🎉 SMS DELIVERED SUCCESSFULLY TO: ${formattedPhone}`);
        return {
          success: true,
          message: 'OTP sent to your phone number successfully',
          messageId: message.sid,
          status: message.status,
          price: message.price,
          priceUnit: message.priceUnit,
          service: 'Twilio',
          delivered: true,
          recipient: formattedPhone
        };
      } else {
        throw new Error(`SMS status: ${message.status}, Error: ${message.errorMessage}`);
      }
    } catch (error) {
      console.error('❌ Failed to send SMS OTP:', error.message);
      console.error('📱 Error code:', error.code);
      console.error('📱 Error details:', error.moreInfo);
      console.error('📱 Error status:', error.status);
      
      // Provide specific error guidance
      let errorMessage = 'Failed to send OTP via SMS';
      
      if (error.code === 21211) {
        errorMessage = 'Phone number not verified in Twilio trial account. Please verify the number or upgrade your account.';
        console.log('📱 TRIAL ACCOUNT LIMITATION:');
        console.log('📱 This phone number is not verified in your Twilio trial account');
        console.log('📱 Solutions:');
        console.log('   1. Verify the number at: https://console.twilio.com/us1/develop/phone-numbers/manage/verified');
        console.log('   2. Upgrade to a paid Twilio account');
        console.log('   3. Use a different verified number for testing');
      } else if (error.code === 21214) {
        errorMessage = 'Invalid phone number format. Please use international format.';
        console.log('📱 INVALID PHONE NUMBER:');
        console.log('📱 The phone number format is invalid');
        console.log('📱 Use international format: +1234567890');
      } else if (error.code === 21610) {
        errorMessage = 'Phone number is blocked or blacklisted.';
        console.log('📱 BLOCKED PHONE NUMBER:');
        console.log('📱 This number is blocked or on a blacklist');
      } else if (error.code === 21614) {
        errorMessage = 'Invalid sender phone number. Check TWILIO_PHONE_NUMBER configuration.';
        console.log('📱 INVALID FROM NUMBER:');
        console.log('📱 Check your TWILIO_PHONE_NUMBER in .env');
      }
      
      return {
        success: false,
        message: errorMessage,
        error: error.message,
        errorCode: error.code,
        delivered: false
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

  // Main method to send OTP
  async sendOTP(identifier, type, purpose = 'login') {
    try {
      console.log(`🚀 Sending OTP to ${type}: ${identifier}`);
      
      // Generate and save OTP
      const otpResult = await this.generateAndSaveOTP(identifier, type, purpose);
      
      if (!otpResult.success) {
        throw new Error('Failed to generate OTP');
      }
      
      let sendResult;
      
      // Send based on type
      if (type === 'email') {
        sendResult = await this.sendEmailOTP(identifier, otpResult.otp);
      } else if (type === 'sms') {
        sendResult = await this.sendSMSOTP(identifier, otpResult.otp);
      } else {
        throw new Error('Invalid OTP type. Must be "email" or "sms"');
      }
      
      if (sendResult.success) {
        console.log(`✅ OTP sent successfully via ${type.toUpperCase()}`);
        return {
          success: true,
          message: sendResult.message,
          otpId: otpResult.otpId,
          expiresAt: otpResult.expiresAt,
          service: sendResult.service,
          messageId: sendResult.messageId
        };
      } else {
        console.log(`❌ Failed to send OTP via ${type.toUpperCase()}`);
        return {
          success: false,
          message: sendResult.message,
          error: sendResult.error
        };
      }
    } catch (error) {
      console.error('❌ Send OTP error:', error.message);
      return {
        success: false,
        message: 'Failed to send OTP',
        error: error.message
      };
    }
  }
}

// Export the class instead of creating instance immediately
module.exports = SendOTPService;
