const express = require("express");
const router = express.Router();
const { signup, login, secureLogin, verify, getProfile, sendOTP, verifyOTP, updatePanCard, resendOTP, getOTPStatus, clearOTPs, generateTestOTP, registerUser, googleAuth, checkUserExists, testGoogleAuth, setTwilioPhone, logout, logoutAll, refreshToken, trackLogin, getUserLoginDetails } = require("../controllers/authController");
const { authMiddleware } = require("../middleware/auth");
const { validateSignup, validateLogin, sanitizeInput } = require("../middleware/validation");
const { authRateLimiter, checkEmailAuthRateLimit } = require("../middleware/rateLimiter");
const unifiedOtpService = require("../services/unifiedOtpService");

// New OTP endpoints with real-time delivery
router.post("/send-otp", async (req, res) => {
  try {
    console.log('📨 Auth Routes - Received OTP request:', req.body);
    console.log('📨 Auth Routes - Request headers:', req.headers);
    
    const { identifier, type, purpose = 'verification' } = req.body;
    console.log('📨 Auth Routes - Parsed values:', { identifier, type, purpose });
    
    if (!identifier || !type) {
      console.log('❌ Auth Routes - Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Identifier and type are required'
      });
    }
    
    if (!['email', 'phone'].includes(type)) {
      console.log('❌ Auth Routes - Invalid type:', type);
      return res.status(400).json({
        success: false,
        message: 'Type must be either "email" or "phone"'
      });
    }
    
    console.log('📨 Auth Routes - Calling unifiedOtpService.createAndSendOTP');
    const result = await unifiedOtpService.createAndSendOTP(identifier, type, purpose);
    console.log('📨 Auth Routes - Result:', result);
    
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('❌ Auth Routes - Send OTP error:', error);
    console.error('❌ Auth Routes - Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Internal server error: ' + error.message
    });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { identifier, otp, type } = req.body;
    
    if (!identifier || !otp || !type) {
      return res.status(400).json({
        success: false,
        message: 'Identifier, OTP, and type are required'
      });
    }
    
    if (!['email', 'phone'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either "email" or "phone"'
      });
    }
    
    const result = await unifiedOtpService.verifyOTP(identifier, otp, type);
    
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get OTP status endpoint
router.post("/otp-status", async (req, res) => {
  try {
    const { identifier, type } = req.body;
    
    if (!identifier || !type) {
      return res.status(400).json({
        success: false,
        message: 'Identifier and type are required'
      });
    }
    
    if (!['email', 'phone'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either "email" or "phone"'
      });
    }
    
    const result = await unifiedOtpService.getOTPStatus(identifier, type);
    res.status(200).json(result);
    
  } catch (error) {
    console.error('Get OTP status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Service status endpoint for debugging
router.get("/service-status", async (req, res) => {
  try {
    const status = unifiedOtpService.getServiceStatus();
    res.json({
      success: true,
      status: status
    });
  } catch (error) {
    console.error('Service status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get service status'
    });
  }
});

// OTP-based login/registration endpoint
router.post("/otp-login", async (req, res) => {
  try {
    const { email, phone, emailOtp, phoneOtp, firstName, lastName } = req.body;
    
    if (!email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Email and phone are required'
      });
    }

    let emailVerified = false;
    let phoneVerified = false;

    // Verify email OTP if provided and not just marked as 'verified'
    if (emailOtp && emailOtp !== 'verified') {
      const emailResult = await unifiedOtpService.verifyOTP(email, emailOtp, 'email');
      if (!emailResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Email OTP verification failed'
        });
      }
      emailVerified = true;
    } else if (emailOtp === 'verified') {
      emailVerified = true;
    }

    // Verify phone OTP if provided and not just marked as 'verified'
    if (phoneOtp && phoneOtp !== 'verified') {
      const phoneResult = await unifiedOtpService.verifyOTP(phone, phoneOtp, 'phone');
      if (!phoneResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Phone OTP verification failed'
        });
      }
      phoneVerified = true;
    } else if (phoneOtp === 'verified') {
      phoneVerified = true;
    }

    // Create or update user
    const userData = {
      email: email,
      phone: phone, // unifiedOtpService.registerUser will normalize this
      firstName: firstName || 'User',
      lastName: lastName || 'User',
      isEmailVerified: emailVerified,
      isPhoneVerified: phoneVerified
    };

    console.log('🔍 OTP Login Route - Calling registerUser with:', userData);
    const result = await unifiedOtpService.registerUser(userData);
    
    if (result.success) {
      // Create session
      const { generateTokens } = require('../utils/tokenUtils');
      
      const { token, refreshToken } = generateTokens(result.user.id, result.user.isAdmin);
      
      // Only create session if not in development mode
      if (process.env.NODE_ENV !== 'development') {
        const Session = require('../models/Session');
        const deviceInfo = {
          userAgent: req.headers['user-agent'] || 'unknown',
          ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
          deviceType: 'unknown',
          browser: 'unknown',
          os: 'unknown'
        };
        
        await Session.createSession(result.user.id, token, refreshToken, deviceInfo);
      }
      
      res.status(200).json({
        success: true,
        message: 'Login successful',
        token: token,
        refreshToken: refreshToken,
        user: result.user
      });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('OTP login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Google Authentication endpoints
router.post("/google-auth", googleAuth);
router.get("/test-google-auth", testGoogleAuth);
router.get("/check-user-exists", checkUserExists);

// Twilio configuration endpoints
router.post("/set-twilio-phone", setTwilioPhone);

// Secure authentication endpoints with validation and rate limiting
router.post("/secure-signup", 
  sanitizeInput,
  validateSignup, 
  authRateLimiter, 
  checkEmailAuthRateLimit, 
  signup
);

router.post("/secure-login", 
  sanitizeInput,
  validateLogin, 
  authRateLimiter, 
  checkEmailAuthRateLimit, 
  secureLogin
);

// Test email delivery endpoint
router.post("/test-email-delivery", async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required'
      });
    }
    
    const result = await unifiedOtpService.testEmailDelivery(email);
    res.status(200).json(result);
  } catch (error) {
    console.error('❌ Test email delivery error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to test email delivery'
    });
  }
});

// Get service status endpoint
router.get("/service-status", (req, res) => {
  try {
    const status = unifiedOtpService.getServiceStatus();
    res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('❌ Get service status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get service status'
    });
  }
});

// Development endpoint to clear rate limits
router.post("/clear-rate-limits", async (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({
      success: false,
      message: 'This endpoint is only available in development mode'
    });
  }
  
  try {
    // Clear rate limiters
    const { phoneRateLimiter } = require('../middleware/rateLimiter');
    
    // Reset phone rate limiter
    await phoneRateLimiter.delete('phone_6379074068'); // Clear specific phone
    await phoneRateLimiter.delete('phone_916379074068'); // Clear formatted phone
    
    console.log('🧹 Rate limits cleared for development');
    
    res.status(200).json({
      success: true,
      message: 'Rate limits cleared for development'
    });
  } catch (error) {
    console.error('Clear rate limits error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear rate limits'
    });
  }
});

// Development endpoint to clear OTP records
router.post("/clear-otp-records", async (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return res.status(403).json({
      success: false,
      message: 'This endpoint is only available in development mode'
    });
  }
  
  try {
    const Otp = require('../models/OTP');
    
    // Clear all phone OTP records
    const result = await Otp.deleteMany({ type: 'phone' });
    
    console.log(`🧹 Cleared ${result.deletedCount} phone OTP records for development`);
    
    res.status(200).json({
      success: true,
      message: `Cleared ${result.deletedCount} phone OTP records for development`
    });
  } catch (error) {
    console.error('Clear OTP records error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear OTP records'
    });
  }
});

// Legacy endpoints (keeping for backward compatibility)
router.post("/signup", signup);
router.post("/login", login);
router.post("/register-user", registerUser);
router.post("/resend-otp", resendOTP);
router.get("/otp-status", getOTPStatus);
router.delete("/clear-otp", clearOTPs);
router.get("/generate-test-otp", generateTestOTP);
router.put("/update-pan", authMiddleware, updatePanCard);
router.get("/verify", authMiddleware, verify);
router.get("/profile", authMiddleware, getProfile);

// Session management endpoints
router.post("/logout", authMiddleware, logout);
router.post("/logout-all", authMiddleware, logoutAll);
router.post("/refresh-token", refreshToken);

// Track user login for admin notifications
router.post("/track-login", trackLogin);

// Get user login details from database for session restoration
router.get("/user-login-details", getUserLoginDetails);

module.exports = router;
