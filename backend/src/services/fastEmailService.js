const nodemailer = require('nodemailer');
const sgMail = require('@sendgrid/mail');

// Fast, optimized email service
class FastEmailService {
  constructor() {
    this.transporter = null;
    this.sendGridReady = false;
    this.initialized = false;
    this.initialize().then(() => {
      this.initialized = true;
    }).catch(() => {
      this.initialized = true; // Mark as initialized even if failed
    });
  }

  async initialize() {
    try {
      // Quick SendGrid setup
      if (process.env.SENDGRID_API_KEY) {
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        this.sendGridReady = true;
        console.log('✅ SendGrid ready');
        return;
      }
      
      // Quick Gmail setup with timeout
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });
        
        // Test connection with timeout
        const verifyPromise = this.transporter.verify();
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Gmail verification timeout')), 5000); // 5 second timeout
        });
        
        try {
          await Promise.race([verifyPromise, timeoutPromise]);
          console.log('✅ Gmail ready and verified');
        } catch (error) {
          console.log('⚠️ Gmail verification failed:', error.message);
          console.log('📧 Using Gmail without verification (may fail on send)');
        }
        return;
      }
      
      console.log('⚠️ No email config - using console fallback');
    } catch (error) {
      console.log('⚠️ Email service initialization error:', error.message);
      console.log('📧 Using console fallback');
    }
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
            <strong>Important:</strong> This OTP is valid for 10 minutes only. Do not share with anyone.
          </p>
        </div>
      </div>
    `;
  }

  async sendOTP(email, otp) {
    try {
      console.log(`📧 Sending OTP to ${email}: ${otp}`);
      
      // Wait for initialization to complete (with timeout)
      if (!this.initialized) {
        console.log('📧 Waiting for email service initialization...');
        const waitPromise = new Promise((resolve) => {
          const checkInit = () => {
            if (this.initialized) {
              resolve();
            } else {
              setTimeout(checkInit, 100);
            }
          };
          checkInit();
        });
        
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Email service initialization timeout')), 3000); // 3 second timeout
        });
        
        try {
          await Promise.race([waitPromise, timeoutPromise]);
        } catch (error) {
          console.log('⚠️ Email service initialization wait timed out, proceeding with fallback');
        }
      }
      
      // Try SendGrid first (fastest) with timeout
      if (this.sendGridReady) {
        try {
          const msg = {
            to: email,
            from: {
              email: process.env.SENDGRID_FROM_EMAIL || 'noreply@magathifinancial.com',
              name: 'Magathi Financial Service'
            },
            subject: 'Your OTP for Magathi Financial Service',
            html: this.getOTPEmailHTML(otp),
            text: `Your OTP is: ${otp}. Valid for 10 minutes.`
          };

          // Add timeout to SendGrid send
          const sendPromise = sgMail.send(msg);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('SendGrid timeout')), 10000); // 10 second timeout
          });
          
          await Promise.race([sendPromise, timeoutPromise]);
          console.log('✅ Email sent via SendGrid');
          return { 
            success: true, 
            message: 'OTP sent successfully',
            realDelivery: true,
            service: 'SendGrid'
          };
        } catch (error) {
          console.log('⚠️ SendGrid failed:', error.message);
        }
      }
      
      // Try Gmail with timeout
      if (this.transporter) {
        try {
          const mailOptions = {
            from: process.env.EMAIL_USER || 'noreply@magathifinancial.com',
            to: email,
            subject: 'Your OTP for Magathi Financial Service',
            html: this.getOTPEmailHTML(otp),
            text: `Your OTP is: ${otp}. Valid for 10 minutes.`
          };

          // Add timeout to Gmail send
          const sendPromise = this.transporter.sendMail(mailOptions);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Gmail timeout')), 10000); // 10 second timeout
          });
          
          await Promise.race([sendPromise, timeoutPromise]);
          console.log('✅ Email sent via Gmail');
          return { 
            success: true, 
            message: 'OTP sent successfully',
            realDelivery: true,
            service: 'Gmail'
          };
        } catch (error) {
          console.log('⚠️ Gmail failed:', error.message);
        }
      }
      
      // Console fallback
      console.log('📧 EMAIL OTP:');
      console.log(`To: ${email}`);
      console.log(`OTP: ${otp}`);
      console.log('Valid for: 10 minutes');
      
      return { 
        success: true, 
        message: 'OTP sent (check console)',
        realDelivery: false,
        consoleOTP: otp
      };
      
    } catch (error) {
      console.error('❌ Email error:', error.message);
      
      // Always show OTP in console
      console.log('📧 EMAIL OTP:');
      console.log(`To: ${email}`);
      console.log(`OTP: ${otp}`);
      
      return { 
        success: true, 
        message: 'OTP sent (check console)',
        realDelivery: false,
        consoleOTP: otp
      };
    }
  }
}

// Export singleton
module.exports = new FastEmailService();
