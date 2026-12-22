const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Session = require("../models/Session");
const { logger } = require("../utils/logger");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ 
        success: false,
        message: "Access denied. Authorization header is required.",
        code: "NO_TOKEN" 
      });
    }
    
    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: "Access denied. Token is missing.",
        code: "NO_TOKEN" 
      });
    }

    // Removed mock token for security - use proper authentication only
    
    // Verify JWT token with better error handling
    let decoded;
    try {
      if (!process.env.JWT_SECRET) {
        return res.status(500).json({ 
          success: false,
          message: "Server configuration error",
          code: "JWT_SECRET_MISSING" 
        });
      }
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false,
          message: "Token expired", 
          code: "TOKEN_EXPIRED",
          expiredAt: jwtError.expiredAt 
        });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({ 
          success: false,
          message: "Invalid token", 
          code: "INVALID_TOKEN" 
        });
      }
      console.error('JWT verification error:', jwtError);
      return res.status(401).json({ 
        success: false,
        message: "Token verification failed", 
        code: "TOKEN_VERIFY_ERROR" 
      });
    }
    
    // Check if database is connected
    if (mongoose.connection.readyState !== 1) {
      console.warn('Database not connected, using token data only');
      
      // Admin tokens always use token-only authentication
      if (decoded.type === 'admin' && decoded.isAdmin === true) {
        req.user = {
          userId: decoded.userId,
          isAdmin: true,
          user: {
            _id: decoded.userId,
            isAdmin: true,
            isActive: true
          }
        };
        return next();
      }
      
      // Try to fetch user from database even if connection seems down
      // Only if userId is a valid MongoDB ObjectId
      if (mongoose.Types.ObjectId.isValid(decoded.userId)) {
        try {
          const user = await User.findById(decoded.userId).select('-password');
          if (user && user.isActive) {
            req.user = {
              userId: user._id,
              isAdmin: user.isAdmin || false,
              user: user
            };
            return next();
          }
        } catch (dbError) {
          console.error('Error fetching user when DB appears disconnected:', dbError);
        }
      }
      
      // Fallback to token data only
      logger.warn('Database connection lost, using token-only authentication', { userId: decoded.userId });
      req.user = {
        userId: decoded.userId,
        isAdmin: decoded.isAdmin || false,
        user: {
          _id: decoded.userId,
          isAdmin: decoded.isAdmin || false,
          isActive: true
        }
      };
      return next();
    }

    // Find active session in database with timeout handling
    let session;
    try {
      session = await Promise.race([
        Session.findActiveSession(token),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session lookup timeout')), 5000)
        )
      ]);
    } catch (sessionError) {
      console.error('Session lookup error:', sessionError);
      
      // Check if this is an admin token first (admin tokens don't require sessions)
      if (decoded.type === 'admin' || (decoded.isAdmin === true && decoded.userId === 'admin-user-id')) {
        req.user = {
          userId: decoded.userId,
          isAdmin: true,
          user: {
            _id: decoded.userId,
            isAdmin: true,
            isActive: true
          }
        };
        return next();
      }
      
      // If session lookup fails, try to verify user from token directly
      // Only if userId is a valid MongoDB ObjectId
      if (mongoose.Types.ObjectId.isValid(decoded.userId)) {
        try {
          const user = await User.findById(decoded.userId).select('-password');
          if (user && user.isActive) {
            req.user = {
              userId: user._id,
              isAdmin: user.isAdmin || false,
              user: user
            };
            return next();
          }
        } catch (userError) {
          console.error('Error fetching user as fallback:', userError);
        }
      }
      
      // If admin token but not recognized, or other errors - return 401 instead of 500
      return res.status(401).json({ 
        success: false,
        message: "Authentication failed", 
        code: "AUTH_FAILED" 
      });
    }
    
    if (!session) {
      // Check if this is an admin token (admin tokens don't require sessions)
      if (decoded.type === 'admin' || (decoded.isAdmin === true && decoded.userId === 'admin-user-id')) {
        // Admin tokens use token-only authentication
        req.user = {
          userId: decoded.userId,
          isAdmin: true,
          user: {
            _id: decoded.userId,
            isAdmin: true,
            isActive: true
          }
        };
        return next();
      }
      
      // Session not found, but token is valid - fetch user directly
      // Only if userId is a valid MongoDB ObjectId
      if (mongoose.Types.ObjectId.isValid(decoded.userId)) {
        try {
          const user = await User.findById(decoded.userId).select('-password');
          if (user && user.isActive) {
            req.user = {
              userId: user._id,
              isAdmin: user.isAdmin || false,
              user: user
            };
            return next();
          }
          return res.status(401).json({ 
            success: false,
            message: "User not found or inactive",
            code: "USER_NOT_FOUND" 
          });
        } catch (userError) {
          logger.error('Error fetching user:', userError);
          return res.status(401).json({ 
            success: false,
            message: "Session not found or expired",
            code: "SESSION_NOT_FOUND" 
          });
        }
      } else {
        // Invalid userId format and not an admin token, reject the request
        return res.status(401).json({ 
          success: false,
          message: "Invalid token format",
          code: "INVALID_TOKEN" 
        });
      }
    }
    
    // Check if this is an admin token even when session exists
    if (decoded.type === 'admin' || (decoded.isAdmin === true && decoded.userId === 'admin-user-id')) {
      req.user = {
        userId: decoded.userId,
        isAdmin: true,
        user: {
          _id: decoded.userId,
          isAdmin: true,
          isActive: true
        }
      };
      return next();
    }
    
    // Verify user still exists and is active
    let user = session.userId; // This should be the populated user object
    
    // If userId is not populated, fetch it
    if (!user || (typeof user === 'object' && !user._id)) {
      try {
        const userId = session.userId._id || session.userId;
        // Only query if userId is a valid MongoDB ObjectId
        if (mongoose.Types.ObjectId.isValid(userId)) {
          user = await User.findById(userId).select('-password');
        } else {
          return res.status(401).json({ 
            success: false,
            message: "Invalid user ID format",
            code: "USER_NOT_FOUND" 
          });
        }
      } catch (fetchError) {
        console.error('Error fetching user from session:', fetchError);
        return res.status(401).json({ 
          success: false,
          message: "User not found",
          code: "USER_NOT_FOUND" 
        });
      }
    }
    
    if (!user || (user._id && !user._id.toString())) {
      return res.status(401).json({ 
        success: false,
        message: "User not found",
        code: "USER_NOT_FOUND" 
      });
    }
    
    if (user.isActive === false) {
      return res.status(401).json({ 
        success: false,
        message: "Account is deactivated",
        code: "ACCOUNT_DEACTIVATED" 
      });
    }
    
    // Update session activity with timeout handling (non-blocking)
    try {
      await Promise.race([
        session.updateActivity(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session update timeout')), 3000)
        )
      ]);
    } catch (updateError) {
      console.error('Session update error (non-blocking):', updateError);
      // Don't fail the request if session update fails
    }
    
    // Ensure user object is properly formatted
    req.user = {
      userId: user._id || user,
      isAdmin: user.isAdmin || false,
      user: user // Full user object for convenience
    };
    next();
  } catch (err) {
    logger.error('Auth middleware error:', err);
    if (err.message === 'Session lookup timeout' || err.message === 'Session update timeout') {
      return res.status(500).json({ 
        success: false,
        message: "Database connection timeout",
        code: "DB_TIMEOUT" 
      });
    } else {
      return res.status(401).json({ 
        success: false,
        message: "Invalid or expired token",
        code: "AUTH_ERROR" 
      });
    }
  }
};

const adminMiddleware = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ 
      success: false,
      message: "Admin access required",
      code: "ADMIN_REQUIRED"
    });
  }
  next();
};

// Middleware to check if user exists (optional authentication)
const checkUserExistsMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader) {
    const token = authHeader.split(" ")[1];
    if (token && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // Only query if userId is a valid MongoDB ObjectId
        if (mongoose.Types.ObjectId.isValid(decoded.userId)) {
          const user = await User.findById(decoded.userId);
          
          if (user && user.isActive) {
            req.user = {
              ...decoded,
              user: user
            };
          }
        }
      } catch (err) {
        // Token is invalid, but we don't block the request
        logger.debug('Optional auth check failed:', err.message);
      }
    }
  }
  
  next();
};

module.exports = { authMiddleware, adminMiddleware, checkUserExistsMiddleware };
