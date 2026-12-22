const rateLimit = require('express-rate-limit');
const { RateLimiterMemory } = require('rate-limiter-flexible');

// Rate limiter for OTP requests
const otpRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // Maximum 5 OTP requests per hour per IP
  message: {
    success: false,
    message: 'Too many OTP requests. Please try again later.',
    retryAfter: 3600 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  }
});

// Rate limiter for phone OTP specifically
const phoneOtpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // Maximum 3 phone OTP requests per 15 minutes per IP
  message: {
    success: false,
    message: 'Too many phone OTP requests. Please wait 15 minutes before trying again.',
    retryAfter: 900 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  }
});

// Rate limiter for OTP verification attempts
const otpVerificationRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Maximum 10 verification attempts per 15 minutes per IP
  message: {
    success: false,
    message: 'Too many verification attempts. Please wait 15 minutes before trying again.',
    retryAfter: 900 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  }
});

// Advanced rate limiter using rate-limiter-flexible for per-phone limiting
const phoneRateLimiter = new RateLimiterMemory({
  keyPrefix: 'phone_otp',
  points: 3, // Number of requests
  duration: 900, // Per 15 minutes
});

// Middleware to check phone-specific rate limiting
const checkPhoneRateLimit = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return next();
    }

    const formattedPhone = phone.replace(/\D/g, ''); // Remove non-digits
    const key = `phone_${formattedPhone}`;
    
    try {
      await phoneRateLimiter.consume(key);
      next();
    } catch (rejRes) {
      const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
      return res.status(429).json({
        success: false,
        message: `Too many OTP requests for this phone number. Please wait ${secs} seconds before trying again.`,
        retryAfter: secs
      });
    }
  } catch (error) {
    console.error('Rate limiter error:', error);
    next(); // Continue on error
  }
};

// Rate limiter for file uploads
const uploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Maximum 10 uploads per hour per IP
  message: {
    success: false,
    message: 'Too many file uploads. Please try again later.',
    retryAfter: 3600 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiter for authentication attempts (login/signup)
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Maximum 5 auth attempts per 15 minutes per IP
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
    retryAfter: 900 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  }
});

// Rate limiter for password reset attempts
const passwordResetRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Maximum 3 password reset attempts per hour per IP
  message: {
    success: false,
    message: 'Too many password reset attempts. Please wait 1 hour before trying again.',
    retryAfter: 3600 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  }
});

// Rate limiter for general API requests
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Maximum 100 requests per 15 minutes per IP
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
    retryAfter: 900 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting in development
    return process.env.NODE_ENV === 'development';
  }
});

// Advanced rate limiter for per-email authentication attempts
const emailAuthRateLimiter = new RateLimiterMemory({
  keyPrefix: 'email_auth',
  points: 3, // Number of requests
  duration: 900, // Per 15 minutes
});

// Middleware to check email-specific authentication rate limiting
const checkEmailAuthRateLimit = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return next();
    }

    const key = `email_${email.toLowerCase()}`;
    
    try {
      await emailAuthRateLimiter.consume(key);
      next();
    } catch (rejRes) {
      const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
      return res.status(429).json({
        success: false,
        message: `Too many authentication attempts for this email. Please wait ${secs} seconds before trying again.`,
        retryAfter: secs
      });
    }
  } catch (error) {
    console.error('Email auth rate limiter error:', error);
    next(); // Continue on error
  }
};

module.exports = {
  otpRateLimiter,
  phoneOtpRateLimiter,
  otpVerificationRateLimiter,
  checkPhoneRateLimit,
  uploadRateLimiter,
  generalRateLimiter,
  authRateLimiter,
  passwordResetRateLimiter,
  checkEmailAuthRateLimit
};
