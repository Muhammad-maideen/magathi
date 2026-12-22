const User = require('../models/User');

// Validation middleware for signup requests
const validateSignup = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;
    
    // Check required fields
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, first name, and last name are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Validate password strength
    const passwordValidation = User.validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors
      });
    }

    // Validate name fields
    if (firstName.trim().length < 2 || firstName.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: 'First name must be between 2 and 50 characters'
      });
    }

    if (lastName.trim().length < 2 || lastName.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Last name must be between 2 and 50 characters'
      });
    }

    // Validate phone if provided
    if (phone) {
      const phoneRegex = /^\+[1-9]\d{1,14}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid phone number in E.164 format (+1234567890)'
        });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [
        { email: email.toLowerCase() },
        ...(phone ? [{ phone }] : [])
      ]
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return res.status(400).json({
          success: false,
          message: 'User already exists with this email address'
        });
      }
      if (phone && existingUser.phone === phone) {
        return res.status(400).json({
          success: false,
          message: 'User already exists with this phone number'
        });
      }
    }

    // Sanitize input data
    req.body.email = email.toLowerCase().trim();
    req.body.firstName = firstName.trim();
    req.body.lastName = lastName.trim();
    if (phone) {
      req.body.phone = phone.trim();
    }

    next();
  } catch (error) {
    console.error('Signup validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Validation error occurred'
    });
  }
};

// Validation middleware for login requests
const validateLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Check required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long'
      });
    }

    // Sanitize input data
    req.body.email = email.toLowerCase().trim();

    next();
  } catch (error) {
    console.error('Login validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Validation error occurred'
    });
  }
};

// Validation middleware for password reset requests
const validatePasswordReset = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    
    // Check required fields
    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Email and new password are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Validate password strength
    const passwordValidation = User.validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet security requirements',
        errors: passwordValidation.errors
      });
    }

    // Sanitize input data
    req.body.email = email.toLowerCase().trim();

    next();
  } catch (error) {
    console.error('Password reset validation error:', error);
    res.status(500).json({
      success: false,
      message: 'Validation error occurred'
    });
  }
};

// Sanitization middleware to prevent XSS
const sanitizeInput = (req, res, next) => {
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    return str
      .replace(/[<>]/g, '') // Remove potential HTML tags
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim();
  };

  // Sanitize string fields in body
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeString(req.body[key]);
      }
    });
  }

  next();
};

module.exports = {
  validateSignup,
  validateLogin,
  validatePasswordReset,
  sanitizeInput
};
