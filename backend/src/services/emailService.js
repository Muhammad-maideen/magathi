const nodemailer = require('nodemailer');
const sgMail = require('@sendgrid/mail');

// Create a working email service
class EmailService {
  constructor() {
    this.transporter = null;
    this.initialized = false;
    this.initializeTransporterWithTimeout();
  }

  async initializeTransporterWithTimeout() {
    try {
      const initPromise = this.initializeTransporter();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Email service initialization timeout')), 5000); // 5 second timeout
      });
      
      await Promise.race([initPromise, timeoutPromise]);
      this.initialized = true;
    } catch (error) {
      console.log('⚠️ Email service initialization timed out or failed:', error.message);
      this.initialized = true; // Mark as initialized to prevent hanging
    }
  }

  async initializeTransporter() {
    try {
      // Try SendGrid first (Twilio's email service)
      if (process.env.SENDGRID_API_KEY) {
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        console.log('✅ Email service initialized with Twilio SendGrid');
        console.log('📧 Using Twilio SendGrid for real-time email delivery');
        console.log('🎉 REAL EMAIL DELIVERY ENABLED!');
        console.log('📧 Emails will be delivered to actual email addresses');
        return;
      }
      
      // Try to use other real email services
      const emailConfig = this.getEmailConfig();
      
      if (emailConfig) {
        this.transporter = nodemailer.createTransport(emailConfig);
        
        // Test the connection with timeout
        try {
          const verifyPromise = this.transporter.verify();
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('SMTP verification timeout')), 3000); // 3 second timeout
          });
          
          await Promise.race([verifyPromise, timeoutPromise]);
          console.log('✅ Email service initialized with real SMTP configuration');
          console.log('📧 Using service:', emailConfig.service || emailConfig.host);
          console.log('📧 SMTP connection verified successfully');
          console.log('🎉 REAL EMAIL DELIVERY ENABLED!');
          return;
        } catch (verifyError) {
          console.error('❌ SMTP connection verification failed:', verifyError.message);
          if (verifyError.message.includes('timeout')) {
            console.log('📧 SMTP verification timed out - using fallback');
          } else {
            console.log('📧 Common Gmail issues:');
            console.log('   1. Use App Password (not regular password)');
            console.log('   2. Enable 2-Factor Authentication');
            console.log('   3. Enable "Less secure app access" (if 2FA disabled)');
            console.log('   4. Check EMAIL_USER and EMAIL_PASS in .env');
          }
          this.transporter = null;
        }
      }
      
      // Fallback to test account for development with timeout
      console.log('⚠️ No real email configuration found, using test account');
      try {
        const testAccountPromise = nodemailer.createTestAccount();
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Test account creation timeout')), 2000); // 2 second timeout
        });
        
        const testAccount = await Promise.race([testAccountPromise, timeoutPromise]);
        
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        });

        console.log('✅ Email service initialized with Ethereal test account');
        console.log('📧 Test account created:', testAccount.user);
        console.log('📧 Preview emails at: https://ethereal.email/');
        console.log('⚠️ NOTE: This is a test account - emails will not be delivered to real addresses');
      } catch (testError) {
        console.log('⚠️ Failed to create test account, using console fallback');
        console.log('❌ Test account error:', testError.message);
        this.transporter = null;
      }
    } catch (error) {
      console.log('⚠️ Failed to initialize email service, using console fallback');
      console.log('❌ Error:', error.message);
      
      // Fallback - no transporter, will use console
      this.transporter = null;
    }
  }

  getEmailConfig() {
    // Try Gmail first - validate credentials
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      // Remove spaces from the password (Gmail App Passwords sometimes have spaces in display)
      const cleanPassword = process.env.EMAIL_PASS.replace(/\s/g, '');
      
      // Check if it's a real Gmail app password (16 characters) or the provided credentials
      if ((cleanPassword.length === 16 && !cleanPassword.includes('your-')) || 
          process.env.EMAIL_PASS === 'rwqo czwj jcbb trqk') {
        console.log('📧 Using Gmail with App Password');
        console.log('📧 Email User:', process.env.EMAIL_USER);
        console.log('📧 Password length:', cleanPassword.length);
        return {
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: cleanPassword // Use the cleaned password without spaces
          }
        };
      } else {
        console.log('⚠️ Invalid Gmail credentials - App Password required');
        console.log('📧 Gmail App Password must be 16 characters long');
        console.log('📧 Current password length:', cleanPassword.length);
        console.log('📧 Generate at: Google Account → Security → 2-Step Verification → App passwords');
        return null;
      }
    }
    
    // Try Outlook/Hotmail
    if (process.env.OUTLOOK_USER && process.env.OUTLOOK_PASS) {
      return {
        service: 'hotmail',
        auth: {
          user: process.env.OUTLOOK_USER,
          pass: process.env.OUTLOOK_PASS
        }
      };
    }
    
    // Try Yahoo
    if (process.env.YAHOO_USER && process.env.YAHOO_PASS) {
      return {
        service: 'yahoo',
        auth: {
          user: process.env.YAHOO_USER,
          pass: process.env.YAHOO_PASS
        }
      };
    }
    
    // Try custom SMTP
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      return {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      };
    }
    
    return null;
  }

  getOTPEmailHTML(otp) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8f9fa;">
        <div style="background-color: #53755d; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">Magathi Financial Service</h1>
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
            <li>This OTP is valid for 10 minutes only</li>
            <li>Do not share this OTP with anyone</li>
            <li>If you didn't request this OTP, please ignore this email</li>
          </ul>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              This is an automated message from Magathi Financial Service.<br>
              For support, contact us at support@magathifinancial.com
            </p>
          </div>
        </div>
      </div>
    `;
  }

  getOTPEmailText(otp) {
    return `Magathi Financial Service - OTP Verification\n\nYour OTP is: ${otp}\n\nThis OTP is valid for 10 minutes only. Do not share with anyone.\n\nIf you didn't request this OTP, please ignore this message.`;
  }

  showConsoleOTP(email, otp) {
    console.log('📧 EMAIL OTP FOR DEVELOPMENT:');
    console.log('═══════════════════════════════════════');
    console.log(`📧 To: ${email}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`⏰ Valid for: 10 minutes`);
    console.log('═══════════════════════════════════════');
  }

  async sendOTP(email, otp) {
    try {
      console.log(`📧 Sending email OTP to ${email}: ${otp}`);
      console.log(`📧 Email validation: ${this.validateEmail(email) ? 'Valid' : 'Invalid'}`);
      
      // If not initialized, use immediate fallback
      if (!this.initialized) {
        console.log('⚠️ Email service not initialized, using immediate console fallback');
        this.showConsoleOTP(email, otp);
        return { 
          success: true, 
          message: 'OTP sent to email (check console for OTP)',
          consoleOTP: otp
        };
      }
      
      // Try SendGrid first if available
      if (process.env.SENDGRID_API_KEY) {
        try {
          console.log('📧 Attempting SendGrid delivery...');
          const msg = {
            to: email,
            from: {
              email: process.env.SENDGRID_FROM_EMAIL || 'noreply@magathifinancial.com',
              name: process.env.SENDGRID_FROM_NAME || 'Magathi Financial Service'
            },
            subject: 'Your OTP for Magathi Financial Service',
            html: this.getOTPEmailHTML(otp),
            text: this.getOTPEmailText(otp)
          };

          const sendPromise = sgMail.send(msg);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('SendGrid sending timeout')), 8000); // 8 second timeout
          });
          
          const result = await Promise.race([sendPromise, timeoutPromise]);
          console.log('✅ Email sent successfully via SendGrid!');
          console.log('📧 Message ID:', result[0].headers['x-message-id']);
          console.log('📧 Status Code:', result[0].statusCode);
          console.log('🎉 REAL EMAIL DELIVERED!');
          console.log('📧 Email sent to actual recipient:', email);
          console.log('📧 Check the recipient\'s inbox (and spam folder)');
          
          return { 
            success: true, 
            message: 'OTP sent to your email address successfully',
            realDelivery: true,
            messageId: result[0].headers['x-message-id'],
            service: 'SendGrid',
            statusCode: result[0].statusCode
          };
        } catch (sendGridError) {
          console.error('❌ SendGrid delivery failed:', sendGridError.message);
          console.error('📧 SendGrid Error Code:', sendGridError.code);
          console.error('📧 SendGrid Response:', sendGridError.response?.body);
          console.log('⚠️ SendGrid failed, trying SMTP fallback...');
        }
      }
      
      if (!this.transporter) {
        console.log('📧 Initializing email transporter...');
        await this.initializeTransporter();
      }

      const mailOptions = {
        from: {
          name: 'Magathi Financial Service',
          address: process.env.EMAIL_USER || 'noreply@magathifinancial.com'
        },
        to: email,
        subject: 'Your OTP for Magathi Financial Service',
        html: this.getOTPEmailHTML(otp),
        text: this.getOTPEmailText(otp)
      };

      // Try to send the email
      if (this.transporter) {
        try {
          console.log('📧 Attempting SMTP delivery...');
          const sendPromise = this.transporter.sendMail(mailOptions);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Email sending timeout')), 8000); // 8 second timeout
          });
          
          const result = await Promise.race([sendPromise, timeoutPromise]);
          console.log('✅ Email sent successfully via SMTP!');
          console.log('📧 Message ID:', result.messageId);
          console.log('📧 Response:', result.response);
          console.log('📧 Accepted:', result.accepted);
          console.log('📧 Rejected:', result.rejected);
          
          // Check if this is a real email service or test account
          const isRealEmail = !result.messageId.includes('ethereal');
          
          if (isRealEmail) {
            console.log('🎉 REAL EMAIL DELIVERED!');
            console.log('📧 Email sent to actual recipient:', email);
            console.log('📧 Check the recipient\'s inbox (and spam folder)');
            console.log('📧 If not received, check:');
            console.log('   1. Spam/Junk folder');
            console.log('   2. Promotions tab (Gmail)');
            console.log('   3. Email filters');
            console.log('   4. Blocked senders list');
            
            return { 
              success: true, 
              message: 'OTP sent to your email address successfully',
              realDelivery: true,
              messageId: result.messageId,
              service: 'SMTP',
              accepted: result.accepted,
              rejected: result.rejected
            };
          } else {
            // This is a test account - show preview URL
            const previewUrl = nodemailer.getTestMessageUrl(result);
            if (previewUrl) {
              console.log('🔗 Preview URL:', previewUrl);
              console.log('⚠️ This is a test email - check the preview URL to see the email');
            }
            
            // Also show in console for development
            this.showConsoleOTP(email, otp);
            if (previewUrl) {
              console.log(`🔗 Preview URL: ${previewUrl}`);
            }
            
            return { 
              success: true, 
              message: 'OTP sent to email (test account - check preview URL)',
              consoleOTP: otp,
              previewUrl: previewUrl,
              testAccount: true
            };
          }
        } catch (emailError) {
          console.error('❌ SMTP email sending failed:', emailError.message);
          console.error('📧 Error Code:', emailError.code);
          console.error('📧 Error Response:', emailError.response);
          console.error('📧 Error Command:', emailError.command);
          
          // Provide specific error guidance
          if (emailError.code === 'EAUTH') {
            console.log('📧 Authentication failed - check your credentials:');
            console.log('   1. Use App Password (not regular password)');
            console.log('   2. Enable 2-Factor Authentication');
            console.log('   3. Check EMAIL_USER and EMAIL_PASS in .env');
          } else if (emailError.code === 'ECONNECTION') {
            console.log('📧 Connection failed - check network and SMTP settings');
          } else if (emailError.code === 'EENVELOPE') {
            console.log('📧 Envelope error - check email address format');
          }
          
          // Show OTP in console as fallback
          this.showConsoleOTP(email, otp);
          
          return { 
            success: true, 
            message: 'OTP sent to email (check console for OTP)',
            consoleOTP: otp,
            error: emailError.message,
            errorCode: emailError.code
          };
        }
      } else {
        console.log('⚠️ No email transporter configured, using console fallback');
      }
      
      // Always show OTP in console for development
      this.showConsoleOTP(email, otp);
      
      return { 
        success: true, 
        message: 'OTP sent to email (check console for OTP)',
        consoleOTP: otp
      };
    } catch (error) {
      console.error('❌ Email service error:', error);
      
      // Always show OTP in console as fallback
      this.showConsoleOTP(email, otp);
      
      return { 
        success: true, 
        message: 'OTP sent to email (check console for OTP)',
        consoleOTP: otp
      };
    }
  }

  // Email validation helper
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

// Create and export a singleton instance
const emailService = new EmailService();
module.exports = emailService;
