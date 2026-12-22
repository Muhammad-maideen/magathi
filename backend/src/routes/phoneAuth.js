const express = require('express');
const router = express.Router();
const unifiedOtpService = require('../services/unifiedOtpService');
const panUploadService = require('../services/panUploadService');
const { authMiddleware } = require('../middleware/auth');
const { phoneOtpRateLimiter, checkPhoneRateLimit, otpVerificationRateLimiter, uploadRateLimiter } = require('../middleware/rateLimiter');

// Send phone OTP
router.post('/send-phone-otp', 
  process.env.NODE_ENV === 'development' ? [] : [phoneOtpRateLimiter, checkPhoneRateLimit], 
  async (req, res) => {
  try {
    const { phone, purpose = 'login' } = req.body;
    
    if (!phone) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }

    // Validate phone format
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    const cleanPhone = phone.replace(/\D/g, '');
    if (!phoneRegex.test(cleanPhone) || cleanPhone.length < 10 || cleanPhone.length > 15) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number format. Use 10-digit Indian or international format.'
      });
    }

    const result = await unifiedOtpService.sendPhoneOTP(phone, purpose);
    
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Send phone OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Verify phone OTP
router.post('/verify-phone-otp', 
  process.env.NODE_ENV === 'development' ? [] : [otpVerificationRateLimiter], 
  async (req, res) => {
  try {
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

    const result = await unifiedOtpService.verifyPhoneOTP(phone, otp, purpose);
    
    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Verify phone OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Complete phone verification and create/update user
router.post('/complete-phone-verification', 
  process.env.NODE_ENV === 'development' ? [] : [otpVerificationRateLimiter], 
  async (req, res) => {
  try {
    const { email, phone, otp, firstName, lastName, panCard } = req.body;
    
    if (!email || !phone || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email, phone, and OTP are required'
      });
    }

    // Verify phone OTP first
    const verifyResult = await unifiedOtpService.verifyPhoneOTP(phone, otp, 'login');
    
    if (!verifyResult.success) {
      return res.status(400).json(verifyResult);
    }

    // Create or update user with phone verification
    const userResult = await unifiedOtpService.createOrUpdateUserWithPhone(
      email, 
      phone, 
      firstName, 
      lastName, 
      panCard
    );
    
    if (userResult.success) {
      res.status(200).json(userResult);
    } else {
      res.status(400).json(userResult);
    }
  } catch (error) {
    console.error('Complete phone verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Upload PAN card
router.post('/upload-pan', authMiddleware, uploadRateLimiter, async (req, res) => {
  try {
    const multer = require('multer');
    const upload = multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
        files: 1
      },
      fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
        if (allowedTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'), false);
        }
      }
    });

    upload.single('panFile')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      // Save file to disk
      const fs = require('fs').promises;
      const path = require('path');
      const crypto = require('crypto');
      
      const uploadDir = 'uploads/pan-cards';
      await fs.mkdir(uploadDir, { recursive: true });
      
      const timestamp = Date.now();
      const randomString = crypto.randomBytes(8).toString('hex');
      const extension = path.extname(req.file.originalname);
      const filename = `pan_${req.user.userId}_${timestamp}_${randomString}${extension}`;
      const filePath = path.join(uploadDir, filename);
      
      await fs.writeFile(filePath, req.file.buffer);
      
      // Update user record
      const User = require('../models/User');
      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }
      
      // Delete old PAN file if exists
      if (user.panUrl) {
        try {
          const oldFilePath = path.join(process.cwd(), user.panUrl);
          await fs.unlink(oldFilePath);
        } catch (error) {
          console.log('Could not delete old PAN file:', error.message);
        }
      }
      
      user.panUrl = `/uploads/pan-cards/${filename}`;
      await user.save();
      
      res.status(200).json({
        success: true,
        message: 'PAN card uploaded successfully',
        panUrl: user.panUrl,
        filename: filename
      });
    });
  } catch (error) {
    console.error('Upload PAN card error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user profile with PAN card
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        panCard: user.panCard,
        panUrl: user.panUrl,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        isAdmin: user.isAdmin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get PAN card file
router.get('/pan-card', authMiddleware, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (!user.panUrl) {
      return res.status(404).json({
        success: false,
        message: 'No PAN card uploaded'
      });
    }
    
    const path = require('path');
    const fs = require('fs').promises;
    
    const filePath = path.join(process.cwd(), user.panUrl);
    
    try {
      await fs.access(filePath);
      res.sendFile(filePath);
    } catch (error) {
      res.status(404).json({
        success: false,
        message: 'PAN card file not found'
      });
    }
  } catch (error) {
    console.error('Get PAN card error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete PAN card
router.delete('/pan-card', authMiddleware, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (!user.panUrl) {
      return res.status(404).json({
        success: false,
        message: 'No PAN card to delete'
      });
    }
    
    // Delete file from filesystem
    const path = require('path');
    const fs = require('fs').promises;
    
    const filePath = path.join(process.cwd(), user.panUrl);
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.log('Could not delete PAN card file:', error.message);
    }
    
    // Update user record
    user.panUrl = null;
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'PAN card deleted successfully'
    });
  } catch (error) {
    console.error('Delete PAN card error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
