const unifiedOtpService = require('../services/unifiedOtpService');
const FixedOTP = require('../models/FixedOTP');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Send SMS OTP
exports.sendSmsOTP = async (req, res) => {
  try {
    console.log('📱 Received SMS OTP request:', req.body);
    
    const { phone, purpose = 'login' } = req.body;
    
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }

    // Send OTP via SMS
    const result = await unifiedOtpService.sendOTP(phone, purpose);
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        phone: result.phone,
        deliveryStatus: result.deliveryStatus,
        realDelivery: result.realDelivery,
        // Include OTP in development mode for testing
        ...(process.env.NODE_ENV === 'development' && { otp: result.otp })
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        error: result.error
      });
    }
    
  } catch (error) {
    console.error('❌ Send SMS OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while sending SMS OTP',
      error: error.message
    });
  }
};

// Verify SMS OTP
exports.verifySmsOTP = async (req, res) => {
  try {
    console.log('🔍 Received SMS OTP verification request:', req.body);
    
    const { phone, otp, purpose = 'login' } = req.body;
    
    if (!phone || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and OTP are required'
      });
    }

    // Validate OTP format
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'OTP must be exactly 6 digits'
      });
    }

    // Verify OTP
    const verifyResult = await unifiedOtpService.verifyOTP(phone, otp, purpose);
    
    if (!verifyResult.success) {
      return res.status(400).json({
        success: false,
        message: verifyResult.message
      });
    }

    // If it's a login purpose, find or create user
    if (purpose === 'login') {
      const formattedPhone = unifiedOtpService.formatPhoneNumber(phone);
      
      // Find user by phone
      let user = await User.findOne({ phone: formattedPhone });
      
      if (!user) {
        // Create new user for phone login
        user = new User({
          phone: formattedPhone,
          firstName: 'User',
          lastName: 'User',
          displayName: 'User User',
          password: 'temp_password_' + Date.now(),
          isPhoneVerified: true,
          authProvider: 'local'
        });
        
        await user.save();
        console.log('✅ New user created for phone login');
      } else {
        // Update phone verification status
        user.isPhoneVerified = true;
        user.lastLogin = new Date();
        user.loginCount = (user.loginCount || 0) + 1;
        await user.save();
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user._id, isAdmin: user.isAdmin },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '24h' }
      );

      return res.json({
        success: true,
        message: 'SMS OTP verified successfully',
        token,
        user: {
          id: user._id,
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName,
          isPhoneVerified: user.isPhoneVerified,
          isAdmin: user.isAdmin
        }
      });
    }

    // For other purposes, just return success
    res.json({
      success: true,
      message: 'SMS OTP verified successfully'
    });
    
  } catch (error) {
    console.error('❌ Verify SMS OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while verifying SMS OTP',
      error: error.message
    });
  }
};

// Test SMS OTP service
exports.testSmsOTP = async (req, res) => {
  try {
    console.log('🧪 Testing SMS OTP service...');
    
    const testPhone = req.body.phone || '+919876543210';
    
    // Test sending OTP
    const sendResult = await unifiedOtpService.sendOTP(testPhone, 'login');
    
    res.json({
      success: true,
      message: 'SMS OTP service test completed',
      sendResult,
      testPhone
    });
    
  } catch (error) {
    console.error('❌ Test SMS OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'SMS OTP service test failed',
      error: error.message
    });
  }
};

// Get OTP status (for debugging)
exports.getOtpStatus = async (req, res) => {
  try {
    const { phone } = req.query;
    
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }

    const formattedPhone = unifiedOtpService.formatPhoneNumber(phone);
    
    // Find recent OTPs for this phone
    const otps = await FixedOTP.find({
      identifier: formattedPhone,
      type: 'phone'
    }).sort({ createdAt: -1 }).limit(5);

    res.json({
      success: true,
      phone: formattedPhone,
      otps: otps.map(otp => ({
        id: otp._id,
        otp: otp.otp,
        purpose: otp.purpose,
        verified: otp.verified,
        attempts: otp.attempts,
        deliveryStatus: otp.deliveryStatus,
        createdAt: otp.createdAt
      }))
    });
    
  } catch (error) {
    console.error('❌ Get OTP status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get OTP status',
      error: error.message
    });
  }
};
