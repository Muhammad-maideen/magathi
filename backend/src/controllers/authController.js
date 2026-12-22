const mongoose = require("mongoose");
const User = require("../models/User");
const Session = require("../models/Session");
const UserLogin = require("../models/UserLogin");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const SendOTPService = require("../services/sendOtp");
const sendOTPService = new SendOTPService();
const OTP = require("../models/OTP");
const unifiedOtpService = require("../services/unifiedOtpService");
const NotificationService = require("../services/notificationService");
const admin = require("firebase-admin");
const { setTwilioPhoneNumber } = require("../services/otpService");

// Helper function to ensure database connection
const { ensureDBConnection: dbEnsureConnection } = require('../utils/dbUtils');

// Export for backward compatibility
exports.ensureDBConnection = dbEnsureConnection;


// Helper function to generate tokens
const generateTokens = (userId, isAdmin) => {
  const token = jwt.sign(
    { userId, isAdmin }, 
    process.env.JWT_SECRET, 
    { expiresIn: "24h" }
  );
  
  const refreshToken = jwt.sign(
    { userId, isAdmin, type: 'refresh' }, 
    process.env.JWT_SECRET, 
    { expiresIn: "30d" }
  );
  
  return { token, refreshToken };
};

// Helper function to get device info from request
const getDeviceInfo = (req) => {
  const userAgent = req.get('User-Agent') || '';
  const ipAddress = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  
  // Simple device detection
  let deviceType = 'unknown';
  if (/Mobile|Android|iPhone|iPad/.test(userAgent)) {
    deviceType = 'mobile';
  } else if (/Tablet|iPad/.test(userAgent)) {
    deviceType = 'tablet';
  } else if (/Windows|Mac|Linux/.test(userAgent)) {
    deviceType = 'desktop';
  }
  
  return {
    userAgent,
    ipAddress,
    deviceType,
    browser: userAgent.split(' ')[0] || 'unknown',
    os: userAgent.split(' ')[1] || 'unknown'
  };
};

// Helper function to create session and return user data
const createUserSession = async (user, req) => {
  const { token, refreshToken } = generateTokens(user._id, user.isAdmin);
  const deviceInfo = getDeviceInfo(req);
  
  // Create session in database
  await Session.createSession(user._id, token, refreshToken, deviceInfo);
  
  // Create user login record for persistent session management
  await UserLogin.createUserLogin(user, token, refreshToken, deviceInfo);
  
  // Update user's last login
  user.lastLogin = new Date();
  user.loginCount = (user.loginCount || 0) + 1;
  await user.save();
  
  // Create login notification (only for non-admin users)
  if (!user.isAdmin) {
    try {
      await NotificationService.createUserLoginNotification(user, deviceInfo);
      console.log('✅ User login notification created');
    } catch (notificationError) {
      console.error('❌ Error creating user login notification:', notificationError);
      // Don't fail the login if notification creation fails
    }
  }
  
  return {
    token,
    refreshToken,
    user: {
      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      panCard: user.panCard,
      isAdmin: user.isAdmin,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified
    }
  };
};

exports.signup = async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;
    
    // Create new user with secure password hashing
    const userData = {
      email,
      password, // Will be hashed by the pre-save middleware
      firstName,
      lastName,
      phone: phone || undefined, // Only include if provided
      authProvider: 'local',
      isEmailVerified: false,
      isPhoneVerified: false
    };

    const user = new User(userData);
    await user.save();
    
    // Create notification for new user registration
    try {
      await NotificationService.createUserRegistrationNotification(user);
      console.log('✅ User registration notification created');
    } catch (notificationError) {
      console.error('❌ Error creating user registration notification:', notificationError);
      // Don't fail the signup if notification creation fails
    }
    
    // Create session and get tokens
    const sessionData = await createUserSession(user, req);
    
    res.status(201).json({ 
      success: true,
      message: "User created successfully",
      token: sessionData.token,
      refreshToken: sessionData.refreshToken,
      user: sessionData.user
    });
  } catch (error) {
    console.error("Signup error:", error);
    
    // Handle specific MongoDB errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ 
        success: false,
        message: `User already exists with this ${field}` 
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false,
        message: "Validation failed",
        errors: errors
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: "Server error during signup" 
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user by email (include password field for comparison)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid email or password" 
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ 
        success: false,
        message: "Account is deactivated. Please contact support." 
      });
    }

    // Check if user has a password (not a Google-only user)
    if (!user.hasPassword()) {
      return res.status(401).json({ 
        success: false,
        message: "Please use Google sign-in for this account" 
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid email or password" 
      });
    }

    // Create session and get tokens
    const sessionData = await createUserSession(user, req);
    
    // Create notification for user login
    try {
      await NotificationService.createUserLoginNotification(user);
      console.log('✅ User login notification created');
    } catch (notificationError) {
      console.error('❌ Error creating user login notification:', notificationError);
      // Don't fail the login if notification creation fails
    }
    
    res.json({ 
      success: true,
      message: "Login successful",
      token: sessionData.token,
      refreshToken: sessionData.refreshToken,
      user: sessionData.user
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error during login" 
    });
  }
};

// Secure login with email or phone
exports.secureLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    
    if (!identifier || !password) {
      return res.status(400).json({ 
        success: false,
        message: "Email/phone and password are required" 
      });
    }

    // Determine if identifier is email or phone
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    
    let user;
    if (isEmail) {
      user = await User.findOne({ email: identifier.toLowerCase() }).select('+password');
    } else {
      // Format phone number for search
      const formattedPhone = identifier.startsWith('+') ? identifier : `+91${identifier}`;
      user = await User.findOne({ phone: formattedPhone }).select('+password');
    }

    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid credentials" 
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ 
        success: false,
        message: "Account is deactivated. Please contact support." 
      });
    }

    // Check if user has a password (not a Google-only user)
    if (!user.hasPassword()) {
      return res.status(401).json({ 
        success: false,
        message: "Please use Google sign-in for this account" 
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid credentials" 
      });
    }

    // Create session and get tokens
    const sessionData = await createUserSession(user, req);
    
    // Create notification for user login
    try {
      await NotificationService.createUserLoginNotification(user);
      console.log('✅ User login notification created');
    } catch (notificationError) {
      console.error('❌ Error creating user login notification:', notificationError);
      // Don't fail the login if notification creation fails
    }
    
    res.json({ 
      success: true,
      message: "Login successful",
      token: sessionData.token,
      refreshToken: sessionData.refreshToken,
      user: sessionData.user
    });
  } catch (error) {
    console.error("Secure login error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error during login" 
    });
  }
};

exports.verify = async (req, res) => {
  try {
    // Ensure database connection
    try {
      await exports.ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      // Still try to return user data from token if available
      if (req.user && req.user.userId) {
        const userData = req.user.user || {
          _id: req.user.userId,
          isAdmin: req.user.isAdmin || false
        };
        return res.json({ 
          success: true,
          message: "Token is valid (limited data - database unavailable)", 
          user: {
            id: userData._id,
            _id: userData._id,
            email: userData.email || '',
            phone: userData.phone || '',
            firstName: userData.firstName || '',
            lastName: userData.lastName || '',
            displayName: userData.displayName || userData.name || '',
            name: userData.name || '',
            isAdmin: userData.isAdmin || false,
            isEmailVerified: userData.isEmailVerified || false,
            isPhoneVerified: userData.isPhoneVerified || false,
            authProvider: userData.authProvider || 'local',
            profileImage: userData.profileImage || '',
            isActive: userData.isActive !== false
          }
        });
      }
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        code: "DB_UNAVAILABLE" 
      });
    }

    // Get the complete user data from the session
    let user = req.user.user || req.user;
    
    // If user is not populated, fetch it from database
    if (!user || !user._id) {
      try {
        const userId = req.user.userId || req.user._id;
        if (!userId) {
          return res.status(401).json({ 
            success: false,
            message: "User ID not found in token",
            code: "USER_ID_MISSING" 
          });
        }
        user = await User.findById(userId).select('-password');
        if (!user) {
          return res.status(404).json({ 
            success: false,
            message: "User not found",
            code: "USER_NOT_FOUND" 
          });
        }
      } catch (fetchError) {
        console.error("Error fetching user:", fetchError);
        return res.status(500).json({ 
          success: false,
          message: "Error fetching user data",
          code: "USER_FETCH_ERROR" 
        });
      }
    }
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "User not found",
        code: "USER_NOT_FOUND" 
      });
    }

    // Return complete user data for frontend
    res.json({ 
      success: true,
      message: "Token is valid", 
      user: {
        id: user._id,
        _id: user._id,
        email: user.email || '',
        phone: user.phone || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        displayName: user.displayName || user.name || '',
        name: user.name || '',
        isAdmin: user.isAdmin || false,
        isEmailVerified: user.isEmailVerified || false,
        isPhoneVerified: user.isPhoneVerified || false,
        authProvider: user.authProvider || 'local',
        profileImage: user.profileImage || '',
        isActive: user.isActive !== false
      }
    });
  } catch (error) {
    console.error("Verify token error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error during token verification",
      code: "VERIFY_ERROR",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ user });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Logout endpoint - deactivate session
exports.logout = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (token) {
      await Session.deactivateSession(token);
      await UserLogin.deactivateUserLogin(token);
    }
    
    res.json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ message: "Server error during logout" });
  }
};

// Logout from all devices
exports.logoutAll = async (req, res) => {
  try {
    await Session.deactivateUserSessions(req.user.userId);
    await UserLogin.deactivateUserLogins(req.user.userId);
    res.json({ message: "Logged out from all devices successfully" });
  } catch (error) {
    console.error("Logout all error:", error);
    res.status(500).json({ message: "Server error during logout" });
  }
};

// Refresh token endpoint
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ 
        success: false,
        message: "Refresh token is required",
        code: "REFRESH_TOKEN_MISSING" 
      });
    }

    // Check database connection first
    try {
      await exports.ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        code: "DB_UNAVAILABLE",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    // Verify refresh token
    let decoded;
    try {
      if (!process.env.JWT_SECRET) {
        return res.status(500).json({ 
          success: false,
          message: "Server configuration error",
          code: "JWT_SECRET_MISSING" 
        });
      }
      decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false,
          message: "Refresh token expired",
          code: "REFRESH_TOKEN_EXPIRED" 
        });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({ 
          success: false,
          message: "Invalid refresh token",
          code: "INVALID_REFRESH_TOKEN" 
        });
      }
      return res.status(401).json({ 
        success: false,
        message: "Invalid or expired refresh token",
        code: "REFRESH_TOKEN_ERROR" 
      });
    }
    
    // Handle admin refresh tokens (they might not have Session/UserLogin records)
    if (decoded.type === 'admin_refresh' || (decoded.isAdmin && decoded.type === 'refresh')) {
      // Generate new admin tokens
      const adminToken = jwt.sign(
        { userId: decoded.userId, isAdmin: true, type: 'admin' }, 
        process.env.JWT_SECRET, 
        { expiresIn: "8h" }
      );
      const newRefreshToken = jwt.sign(
        { userId: decoded.userId, isAdmin: true, type: 'admin_refresh' }, 
        process.env.JWT_SECRET, 
        { expiresIn: "7d" }
      );
      
      return res.json({
        success: true,
        token: adminToken,
        refreshToken: newRefreshToken,
        user: {
          id: decoded.userId,
          _id: decoded.userId,
          email: 'admin@magathi.com',
          firstName: 'Admin',
          lastName: 'User',
          isAdmin: true,
          isEmailVerified: true,
          isPhoneVerified: false,
          authProvider: 'local',
          isActive: true
        }
      });
    }
    
    if (decoded.type !== 'refresh') {
      return res.status(400).json({ 
        success: false,
        message: "Invalid refresh token type",
        code: "INVALID_TOKEN_TYPE" 
      });
    }
    
    // Find active session with timeout handling
    let session;
    try {
      session = await Promise.race([
        Session.findActiveSessionByRefreshToken(refreshToken),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session lookup timeout')), 5000)
        )
      ]);
    } catch (sessionError) {
      console.error('Session lookup error:', sessionError);
      // Continue even if session lookup fails - try UserLogin or fallback
    }
    
    // Find active user login with timeout handling
    let userLogin;
    try {
      userLogin = await Promise.race([
        UserLogin.findActiveUserLoginByRefreshToken(refreshToken),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('UserLogin lookup timeout')), 5000)
        )
      ]);
    } catch (userLoginError) {
      console.error('UserLogin lookup error:', userLoginError);
      // Try fallback if both session and userLogin lookups fail
      if (!session && decoded.userId) {
        // Fallback: verify user exists and generate new tokens
        if (mongoose.Types.ObjectId.isValid(decoded.userId)) {
          try {
            const user = await User.findById(decoded.userId).select('-password');
            if (user && user.isActive) {
              const { token, refreshToken: newRefreshToken } = generateTokens(user._id, user.isAdmin || false);
              return res.json({
                success: true,
                token: token,
                refreshToken: newRefreshToken,
                user: {
                  id: user._id,
                  _id: user._id,
                  email: user.email || '',
                  firstName: user.firstName || '',
                  lastName: user.lastName || '',
                  phone: user.phone || '',
                  panCard: user.panCard || '',
                  profileImage: user.profileImage || '',
                  isAdmin: user.isAdmin || false,
                  isEmailVerified: user.isEmailVerified || false,
                  isPhoneVerified: user.isPhoneVerified || false,
                  authProvider: user.authProvider || 'local',
                  isActive: user.isActive !== false
                }
              });
            }
          } catch (fallbackError) {
            console.error('Fallback token generation error:', fallbackError);
          }
        }
      }
      return res.status(500).json({ 
        success: false,
        message: "Database connection timeout",
        code: "DB_TIMEOUT" 
      });
    }

    // If neither session nor userLogin found, return error
    if (!session && !userLogin) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid or expired refresh token - session not found",
        code: "SESSION_NOT_FOUND" 
      });
    }
    
    // Verify the user still exists and is active
    let user;
    try {
      const userId = session.userId?._id || session.userId || decoded.userId;
      if (!userId) {
        return res.status(401).json({ 
          success: false,
          message: "User ID not found in session",
          code: "USER_ID_MISSING" 
        });
      }
      user = await Promise.race([
        User.findById(userId).select('-password'),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('User lookup timeout')), 5000)
        )
      ]);
    } catch (userError) {
      console.error('User lookup error:', userError);
      return res.status(500).json({ 
        success: false,
        message: "Database connection timeout",
        code: "DB_TIMEOUT" 
      });
    }

    if (!user || !user.isActive) {
      // Deactivate sessions if user no longer exists or is inactive
      try {
        session.isActive = false;
        session.updatedAt = new Date();
        await Promise.race([
          session.save(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Session deactivate timeout')), 5000)
          )
        ]);
      } catch (sessionDeactivateError) {
        console.error('Error deactivating session:', sessionDeactivateError);
        // Continue
      }
      try {
        userLogin.isActive = false;
        userLogin.updatedAt = new Date();
        await Promise.race([
          userLogin.save(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('UserLogin deactivate timeout')), 5000)
          )
        ]);
      } catch (userLoginDeactivateError) {
        console.error('Error deactivating user login:', userLoginDeactivateError);
        // Continue
      }
      return res.status(401).json({ 
        success: false,
        message: "User not found or inactive",
        code: "USER_NOT_FOUND_OR_INACTIVE" 
      });
    }
    
    // Generate new tokens
    const { token: newToken, refreshToken: newRefreshToken } = generateTokens(
      user._id, 
      user.isAdmin
    );
    
    // Update session with new tokens
    try {
      session.token = newToken;
      session.refreshToken = newRefreshToken;
      session.lastActivity = new Date();
      await Promise.race([
        session.save(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session save timeout')), 5000)
        )
      ]);
    } catch (saveError) {
      console.error('Session save error:', saveError);
      return res.status(500).json({ 
        success: false,
        message: "Failed to update session",
        code: "SESSION_UPDATE_ERROR" 
      });
    }
    
    // Update user login with new tokens
    try {
      userLogin.sessionToken = newToken;
      userLogin.refreshToken = newRefreshToken;
      userLogin.lastActivity = new Date();
      userLogin.updatedAt = new Date();
      await Promise.race([
        userLogin.save(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('UserLogin save timeout')), 5000)
        )
      ]);
    } catch (saveError) {
      console.error('UserLogin save error:', saveError);
      // Continue even if save fails - tokens are still generated
      // The user can still use the new tokens even if we couldn't update the database
    }
    
    res.json({
      success: true,
      message: "Token refreshed successfully",
      token: newToken,
      refreshToken: newRefreshToken,
      user: {
        id: user._id,
        _id: user._id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        name: user.name,
        panCard: user.panCard,
        isAdmin: user.isAdmin,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        authProvider: user.authProvider || 'local',
        profileImage: user.profileImage,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error during token refresh",
      code: "REFRESH_TOKEN_SERVER_ERROR",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Send OTP for login/signup
exports.sendOTP = async (req, res) => {
  try {
    console.log('📨 Received OTP request:', req.body);
    console.log('📨 Request headers:', req.headers);
    
    const { identifier, type, purpose = 'login' } = req.body;
    console.log('📨 Parsed values:', { identifier, type, purpose });
    
    if (!identifier || !type) {
      console.log('❌ Missing required fields');
      return res.status(400).json({ 
        success: false,
        message: "Identifier and type are required" 
      });
    }
    
    if (!['email', 'sms', 'phone'].includes(type)) {
      console.log('❌ Invalid type:', type);
      return res.status(400).json({ 
        success: false,
        message: "Type must be 'email', 'sms', or 'phone'" 
      });
    }
    
    if (!['login', 'registration', 'password_reset', 'verification'].includes(purpose)) {
      console.log('❌ Invalid purpose:', purpose);
      return res.status(400).json({ 
        success: false,
        message: "Purpose must be 'login', 'registration', 'password_reset', or 'verification'" 
      });
    }
    
    // Validate email format
    if (type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(identifier)) {
        console.log('❌ Invalid email format:', identifier);
        return res.status(400).json({ 
          success: false,
          message: "Invalid email format" 
        });
      }
    }
    
    // Validate phone format (Indian phone numbers)
    if (type === 'sms' || type === 'phone') {
      const phoneRegex = /^[6-9]\d{9}$/;
      if (!phoneRegex.test(identifier)) {
        console.log('❌ Invalid phone format:', identifier);
        return res.status(400).json({ 
          success: false,
          message: "Invalid phone number format. Use 10-digit Indian mobile number" 
        });
      }
    }
    
    console.log('✅ Validation passed, calling robust OTP service');
    
    // Use robust OTP service with timeout wrapper
    const otpType = (type === 'sms' || type === 'phone') ? 'phone' : type;
    let result;
    
    try {
      // Add timeout wrapper for extra safety
      const otpPromise = unifiedOtpService.createAndSendOTP(identifier, otpType, purpose);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('OTP service timeout')), 15000); // 15 second timeout
      });
      
      result = await Promise.race([otpPromise, timeoutPromise]);
    } catch (timeoutError) {
      console.error('❌ OTP service timeout:', timeoutError.message);
      const fallbackOTP = Math.floor(100000 + Math.random() * 900000).toString();
      console.log('📧 FALLBACK OTP:');
      console.log('═══════════════════════════════════════');
      console.log(`📧 To: ${identifier}`);
      console.log(`🔑 OTP: ${fallbackOTP}`);
      console.log(`⏰ Valid for: 10 minutes`);
      console.log('═══════════════════════════════════════');
      
      result = {
        success: true, // Still return success but with fallback
        message: 'OTP generated successfully (check console for OTP)',
        realDelivery: false,
        consoleOTP: fallbackOTP,
        service: 'Console',
        error: timeoutError.message
      };
    }
    
    console.log('📤 OTP service result:', result);
    
    // Always respond with JSON - never leave the request hanging
    if (result && result.success) {
      return res.json({ 
        success: true,
        message: result.message,
        expiresAt: result.expiresAt || new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        service: result.service,
        realDelivery: result.realDelivery || false,
        demoMode: result.demoMode || false,
        consoleOtp: result.consoleOtp || null
      });
    } else {
      return res.status(500).json({ 
        success: false,
        message: result?.message || 'OTP generation failed',
        error: result?.error || 'Unknown error'
      });
    }
    
  } catch (error) {
    console.error("❌ Send OTP error:", error);
    console.error("❌ Error details:", error.message);
    console.error("❌ Error stack:", error.stack);
    
    // Always respond with JSON - never leave the request hanging
    return res.status(500).json({ 
      success: false,
      message: "Server error: " + error.message 
    });
  }
};

// Verify OTP and login/signup
exports.verifyOTP = async (req, res) => {
  try {
    console.log('🔐 Received OTP verification request:', req.body);
    
    const { identifier, otp, type, purpose = 'login', firstName, lastName, panCard } = req.body;
    
    if (!identifier || !otp || !type) {
      return res.status(400).json({ 
        success: false,
        message: "Identifier, OTP, and type are required" 
      });
    }
    
    // Validate OTP format
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ 
        success: false,
        message: "OTP must be exactly 6 digits" 
      });
    }
    
    // Verify OTP using robust service
    const otpType = (type === 'sms' || type === 'phone') ? 'phone' : type;
    const verifyResult = await unifiedOtpService.verifyOTP(identifier, otp, otpType);
    
    if (!verifyResult.success) {
      console.log('❌ OTP verification failed:', verifyResult.message);
      return res.status(400).json({ 
        success: false,
        message: verifyResult.message
      });
    }
    
    console.log('✅ OTP verified successfully');
    
    if (purpose === 'login') {
      // Find user by email or phone
      let user;
      if (type === 'email') {
        user = await User.findOne({ email: identifier });
      } else {
        user = await User.findOne({ phone: identifier });
      }
      
      if (!user) {
        return res.status(404).json({ 
          success: false,
          message: "User not found. Please register first." 
        });
      }
      
      // Update verification status
      if (type === 'email') {
        user.isEmailVerified = true;
      } else {
        user.isPhoneVerified = true;
      }
      await user.save();
      
      // Create session and get tokens
      const sessionData = await createUserSession(user, req);
      
      res.json({ 
        success: true,
        message: "Login successful",
        token: sessionData.token,
        refreshToken: sessionData.refreshToken,
        user: sessionData.user
      });
    } else if (purpose === 'registration') {
      // Check if user already exists
      let existingUser;
      if (type === 'email') {
        existingUser = await User.findOne({ email: identifier });
      } else {
        existingUser = await User.findOne({ phone: identifier });
      }
      
      if (existingUser) {
        return res.status(400).json({ 
          success: false,
          message: "User already exists with this " + (type === 'email' ? 'email' : 'phone number') 
        });
      }
      
      // Create new user
      const userData = {
        email: type === 'email' ? identifier : '',
        phone: type === 'sms' ? identifier : '',
        firstName: firstName || 'User',
        lastName: lastName || 'User',
        displayName: `${firstName || 'User'} ${lastName || 'User'}`.trim(),
        password: 'temp_password_' + Date.now(), // Temporary password
        panCard: panCard || '',
        isEmailVerified: type === 'email',
        isPhoneVerified: type === 'sms'
      };
      
      const user = new User(userData);
      await user.save();
      
      const token = jwt.sign(
        { userId: user._id, isAdmin: user.isAdmin }, 
        process.env.JWT_SECRET, 
        { expiresIn: "24h" }
      );
      
      res.status(201).json({ 
        success: true,
        message: "Account created successfully",
        token,
        user: {
          id: user._id,
          email: user.email,
          phone: user.phone,
          firstName: user.firstName,
          lastName: user.lastName,
          displayName: user.displayName,
          panCard: user.panCard,
          isAdmin: user.isAdmin
        }
      });
    } else {
      // For other purposes (verification, password_reset), just verify OTP
      res.json({ 
        success: true,
        message: "OTP verified successfully",
        verified: true
      });
    }
  } catch (error) {
    console.error("❌ Verify OTP error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error during OTP verification" 
    });
  }
};

// Update PAN card
exports.updatePanCard = async (req, res) => {
  try {
    const { panCard } = req.body;
    const userId = req.user.userId;
    
    if (!panCard) {
      return res.status(400).json({ message: "PAN card number is required" });
    }
    
    // Validate PAN card format
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(panCard)) {
      return res.status(400).json({ message: "Invalid PAN card format" });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Check if PAN card is already used by another user
    const existingUser = await User.findOne({ panCard, _id: { $ne: userId } });
    if (existingUser) {
      return res.status(400).json({ message: "PAN card already registered with another account" });
    }
    
    user.panCard = panCard;
    await user.save();
    
    res.json({ 
      message: "PAN card updated successfully",
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        panCard: user.panCard
      }
    });
  } catch (error) {
    console.error("Update PAN card error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Resend OTP
exports.resendOTP = async (req, res) => {
  try {
    const { identifier, type, purpose = 'login' } = req.body;
    
    if (!identifier || !type) {
      return res.status(400).json({ 
        success: false,
        message: "Identifier and type are required" 
      });
    }
    
    // Clear existing OTPs for this identifier
    await OTP.deleteMany({ identifier, type, purpose });
    
    // Send new OTP using robust service
    const otpType = (type === 'sms' || type === 'phone') ? 'phone' : type;
    const result = await unifiedOtpService.createAndSendOTP(identifier, otpType, purpose);
    
    if (result.success) {
      res.json({ 
        success: true,
        message: result.message,
        expiresAt: result.expiresAt || new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        service: result.service,
        realDelivery: result.realDelivery || false,
        demoMode: result.demoMode || false,
        consoleOtp: result.consoleOtp || null
      });
    } else {
      res.status(500).json({ 
        success: false,
        message: result.message,
        error: result.error
      });
    }
  } catch (error) {
    console.error("❌ Resend OTP error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error during OTP resend" 
    });
  }
};

// Get OTP status
exports.getOTPStatus = async (req, res) => {
  try {
    const { identifier, type, purpose = 'login' } = req.query;
    
    if (!identifier || !type) {
      return res.status(400).json({ 
        success: false,
        message: "Identifier and type are required" 
      });
    }
    
    const otpDoc = await OTP.findOne({ 
      identifier, 
      type, 
      purpose,
      verified: false,
      createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) } // 5 minutes ago
    }).sort({ createdAt: -1 });
    
    if (otpDoc) {
      res.json({
        success: true,
        exists: true,
        attempts: otpDoc.attempts,
        createdAt: otpDoc.createdAt,
        expiresAt: new Date(otpDoc.createdAt.getTime() + 5 * 60 * 1000),
        timeRemaining: Math.max(0, Math.floor((otpDoc.createdAt.getTime() + 5 * 60 * 1000 - Date.now()) / 1000))
      });
    } else {
      res.json({
        success: true,
        exists: false,
        message: "No valid OTP found"
      });
    }
  } catch (error) {
    console.error("❌ Get OTP status error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error" 
    });
  }
};

// Clear OTP
exports.clearOTPs = async (req, res) => {
  try {
    const { identifier, type, purpose = 'login' } = req.body;
    
    if (!identifier || !type) {
      return res.status(400).json({ 
        success: false,
        message: "Identifier and type are required" 
      });
    }
    
    const result = await OTP.deleteMany({ identifier, type, purpose });
    
    res.json({ 
      success: true,
      message: result.deletedCount > 0 ? "OTP cleared successfully" : "No OTP found to clear",
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error("❌ Clear OTP error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error" 
    });
  }
};

// Register user with email and phone (multi-step registration)
exports.registerUser = async (req, res) => {
  try {
    const { email, phone, firstName, lastName, isEmailVerified, isPhoneVerified } = req.body;
    
    // Validation
    if (!email || !phone || !firstName || !lastName) {
      return res.status(400).json({ message: "Email, phone, first name, and last name are required" });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // Validate phone format (Indian phone numbers)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ message: "Invalid phone number format" });
    }

    // Check if user already exists with email or phone
    const existingUserByEmail = await User.findOne({ email });
    if (existingUserByEmail) {
      return res.status(400).json({ message: "User already exists with this email" });
    }

    const existingUserByPhone = await User.findOne({ phone });
    if (existingUserByPhone) {
      return res.status(400).json({ message: "User already exists with this phone number" });
    }

    // Create new user
    const userData = {
      email: email,
      phone: phone,
      firstName: firstName,
      lastName: lastName,
      displayName: `${firstName} ${lastName}`.trim(),
      password: 'temp_password_' + Date.now(), // Temporary password
      isEmailVerified: isEmailVerified || false,
      isPhoneVerified: isPhoneVerified || false
    };
    
    const user = new User(userData);
    await user.save();
    
    const token = jwt.sign(
      { userId: user._id, isAdmin: user.isAdmin }, 
      process.env.JWT_SECRET, 
      { expiresIn: "24h" }
    );
    
    res.status(201).json({ 
      message: "Account created successfully",
      token,
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        displayName: user.displayName,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error("Register user error:", error);
    res.status(500).json({ message: "Server error during registration" });
  }
};

// Generate real-time OTP for testing
exports.generateTestOTP = async (req, res) => {
  try {
    const { type = 'numeric', length = 6 } = req.query;
    
    let otp;
    if (type === 'alphanumeric') {
      // Generate alphanumeric OTP
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      otp = '';
      for (let i = 0; i < parseInt(length); i++) {
        otp += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } else {
      // Generate numeric OTP
      otp = OTP.generateOTP();
    }
    
    res.json({
      success: true,
      otp: otp,
      type: type,
      length: otp.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("❌ Generate test OTP error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error" 
    });
  }
};

// Google Authentication - Verify ID Token
exports.googleAuth = async (req, res) => {
  try {
    const { idToken, userData } = req.body;
    
    if (!idToken && !userData) {
      return res.status(400).json({ 
        success: false,
        message: "ID token or user data is required" 
      });
    }

    let uid, email, name, picture;

    // Check if Firebase is properly initialized
    if (admin.apps.length > 0) {
      try {
        // Verify the Firebase ID token
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        uid = decodedToken.uid;
        email = decodedToken.email;
        name = decodedToken.name;
        picture = decodedToken.picture;
      } catch (firebaseError) {
        console.error("Firebase token verification failed:", firebaseError.message);
        // Fall through to development mode
      }
    }

    // Development fallback - use provided user data
    if (!uid && userData) {
      console.log("Using development mode Google auth with provided user data");
      uid = userData.uid || `dev_${Date.now()}`;
      email = userData.email;
      name = userData.name;
      picture = userData.picture;
    }

    // If still no uid, try to extract from idToken (basic validation)
    if (!uid && idToken) {
      try {
        // Basic JWT decode without verification (development only)
        const base64Url = idToken.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const tokenData = JSON.parse(jsonPayload);
        uid = tokenData.sub || tokenData.user_id;
        email = tokenData.email;
        name = tokenData.name;
        picture = tokenData.picture;
        
        console.log("Extracted user data from JWT token (development mode)");
      } catch (jwtError) {
        console.error("Failed to decode JWT token:", jwtError.message);
      }
    }

    if (!uid || !email) {
      return res.status(400).json({ 
        success: false,
        message: "Unable to verify Google authentication. Please try again." 
      });
    }
    
    // Check if user already exists
    let user = await User.findOne({ 
      $or: [
        { googleId: uid },
        { email: email }
      ]
    });

    if (user) {
      // Update Google ID if user exists but doesn't have it
      if (!user.googleId) {
        user.googleId = uid;
        user.authProvider = 'google';
        user.profileImage = picture;
        await user.save();
      }

      // Update last login
      user.lastLogin = new Date();
      user.loginCount = (user.loginCount || 0) + 1;
      await user.save();

      // Generate JWT token
      const token = jwt.sign(
        { userId: user._id, isAdmin: user.isAdmin }, 
        process.env.JWT_SECRET, 
        { expiresIn: "24h" }
      );

      return res.json({
        success: true,
        message: "Login successful",
        token,
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          profileImage: user.profileImage,
          authProvider: user.authProvider,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified,
          isAdmin: user.isAdmin
        }
      });
    } else {
      // Create new user
      const nameParts = name ? name.split(' ') : ['User', 'User'];
      const firstName = nameParts[0] || 'User';
      const lastName = nameParts.slice(1).join(' ') || 'User';

      const newUser = new User({
        googleId: uid,
        email: email,
        firstName: firstName,
        lastName: lastName,
        profileImage: picture,
        authProvider: 'google',
        isEmailVerified: true, // Google emails are pre-verified
        lastLogin: new Date(),
        loginCount: 1
      });

      await newUser.save();

      // Generate JWT token
      const token = jwt.sign(
        { userId: newUser._id, isAdmin: newUser.isAdmin }, 
        process.env.JWT_SECRET, 
        { expiresIn: "24h" }
      );

      return res.status(201).json({
        success: true,
        message: "Account created successfully",
        token,
        user: {
          id: newUser._id,
          email: newUser.email,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          phone: newUser.phone,
          profileImage: newUser.profileImage,
          authProvider: newUser.authProvider,
          isEmailVerified: newUser.isEmailVerified,
          isPhoneVerified: newUser.isPhoneVerified,
          isAdmin: newUser.isAdmin
        }
      });
    }
  } catch (error) {
    console.error("Google auth error:", error);
    
    // Provide more specific error messages
    let errorMessage = "Authentication failed";
    
    if (error.code === 'auth/invalid-token') {
      errorMessage = "Invalid Google token";
    } else if (error.code === 'auth/token-expired') {
      errorMessage = "Google token has expired";
    } else if (error.code === 'auth/user-disabled') {
      errorMessage = "Google account is disabled";
    } else if (error.message && error.message.includes('Firebase')) {
      errorMessage = "Firebase configuration error";
    } else if (error.message && error.message.includes('MongoDB')) {
      errorMessage = "Database connection error";
    }
    
    res.status(500).json({ 
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Test Google auth endpoint
exports.testGoogleAuth = async (req, res) => {
  try {
    res.json({
      success: true,
      message: "Google auth endpoint is working",
      firebaseInitialized: admin.apps.length > 0,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Test Google auth error:", error);
    res.status(500).json({ 
      success: false,
      message: "Test failed" 
    });
  }
};

// Set Twilio phone number
exports.setTwilioPhone = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }

    // Validate phone number format
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number format. Use E.164 format (+1234567890)'
      });
    }

    setTwilioPhoneNumber(phoneNumber);
    
    res.json({
      success: true,
      message: 'Twilio phone number updated successfully',
      phoneNumber: phoneNumber
    });
    
  } catch (error) {
    console.error('Set Twilio phone error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update Twilio phone number',
      error: error.message
    });
  }
};

// Check if user exists (for JWT validation)
exports.checkUserExists = async (req, res) => {
  try {
    const { email, phone } = req.query;
    
    if (!email && !phone) {
      return res.status(400).json({ 
        success: false,
        message: "Email or phone is required" 
      });
    }

    let user = null;
    if (email) {
      user = await User.findOne({ email });
    } else if (phone) {
      user = await User.findOne({ phone });
    }

    if (user) {
      return res.json({
        success: true,
        exists: true,
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          authProvider: user.authProvider,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified
        }
      });
    } else {
      return res.json({
        success: true,
        exists: false,
        message: "User not found"
      });
    }
  } catch (error) {
    console.error("Check user exists error:", error);
    res.status(500).json({ 
      success: false,
      message: "Server error" 
    });
  }
};

// Track user login for admin notifications
exports.trackLogin = async (req, res) => {
  try {
    const { userId, userEmail, userName, loginTime, deviceInfo } = req.body;
    
    if (!userId || !userEmail || !userName) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: userId, userEmail, userName"
      });
    }

    // Find the user to get their details
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Create login notification
    try {
      await NotificationService.createUserLoginNotification(user, deviceInfo);
      console.log('✅ User login notification created via track-login endpoint');
    } catch (notificationError) {
      console.error('❌ Error creating user login notification:', notificationError);
      // Don't fail the request if notification creation fails
    }

    res.json({
      success: true,
      message: "Login tracked successfully"
    });
  } catch (error) {
    console.error("Track login error:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// Get user login details from database for session restoration
exports.getUserLoginDetails = async (req, res) => {
  try {
    const { sessionToken } = req.query;
    
    if (!sessionToken) {
      return res.status(400).json({
        success: false,
        message: "Session token is required",
        code: "SESSION_TOKEN_MISSING"
      });
    }

    // Check database connection first
    try {
      await exports.ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({
        success: false,
        message: "Database service unavailable",
        code: "DB_UNAVAILABLE",
        error: "Unable to connect to database. Please try again later."
      });
    }

    // Find active user login by session token with timeout handling
    let userLogin;
    try {
      userLogin = await Promise.race([
        UserLogin.findActiveUserLogin(sessionToken),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('UserLogin lookup timeout')), 5000)
        )
      ]);
    } catch (lookupError) {
      console.error('UserLogin lookup error:', lookupError);
      return res.status(500).json({
        success: false,
        message: "Database connection timeout",
        code: "DB_TIMEOUT"
      });
    }
    
    // If UserLogin not found, try to verify JWT token directly (fallback for admin tokens or expired sessions)
    if (!userLogin) {
      try {
        // Try to decode and verify the JWT token
        const jwt = require('jsonwebtoken');
        if (!process.env.JWT_SECRET) {
          return res.status(404).json({
            success: false,
            message: "No active session found",
            code: "SESSION_NOT_FOUND"
          });
        }
        
        let decoded;
        try {
          decoded = jwt.verify(sessionToken, process.env.JWT_SECRET);
        } catch (jwtError) {
          // Token is invalid or expired
          return res.status(404).json({
            success: false,
            message: "No active session found",
            code: "SESSION_NOT_FOUND"
          });
        }
        
        // For admin tokens, return admin user data directly
        if (decoded.isAdmin && decoded.type === 'admin') {
          return res.json({
            success: true,
            user: {
              id: decoded.userId,
              _id: decoded.userId,
              email: 'admin@magathi.com',
              firstName: 'Admin',
              lastName: 'User',
              isAdmin: true,
              isEmailVerified: true,
              isPhoneVerified: false,
              authProvider: 'local',
              isActive: true
            },
            sessionToken: sessionToken,
            refreshToken: null, // Admin tokens don't have refresh tokens in UserLogin
            lastActivity: new Date()
          });
        }
        
        // For regular users, try to fetch from User model
        if (decoded.userId && mongoose.Types.ObjectId.isValid(decoded.userId)) {
          const user = await User.findById(decoded.userId).select('-password');
          if (user && user.isActive) {
            return res.json({
              success: true,
              user: {
                id: user._id,
                _id: user._id,
                email: user.email || '',
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                phone: user.phone || '',
                panCard: user.panCard || '',
                profileImage: user.profileImage || '',
                isAdmin: user.isAdmin || false,
                isEmailVerified: user.isEmailVerified || false,
                isPhoneVerified: user.isPhoneVerified || false,
                authProvider: user.authProvider || 'local',
                isActive: user.isActive !== false
              },
              sessionToken: sessionToken,
              refreshToken: null,
              lastActivity: new Date()
            });
          }
        }
        
        // If we can't verify or find user, return 404
        return res.status(404).json({
          success: false,
          message: "No active session found",
          code: "SESSION_NOT_FOUND"
        });
      } catch (fallbackError) {
        console.error('Fallback JWT verification error:', fallbackError);
        return res.status(404).json({
          success: false,
          message: "No active session found",
          code: "SESSION_NOT_FOUND"
        });
      }
    }

    // Verify the user still exists in the database
    let user;
    try {
      const userId = userLogin.userId?._id || userLogin.userId;
      if (!userId) {
        return res.status(404).json({
          success: false,
          message: "User ID not found in session",
          code: "USER_ID_MISSING"
        });
      }
      
      user = await Promise.race([
        User.findById(userId).select('-password'),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('User lookup timeout')), 5000)
        )
      ]);
    } catch (userError) {
      console.error('User lookup error:', userError);
      return res.status(500).json({
        success: false,
        message: "Database connection timeout",
        code: "DB_TIMEOUT"
      });
    }

    if (!user || !user.isActive) {
      // Deactivate the user login if user no longer exists or is inactive
      try {
        userLogin.isActive = false;
        userLogin.updatedAt = new Date();
        await Promise.race([
          userLogin.save(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Deactivate timeout')), 5000)
          )
        ]);
      } catch (deactivateError) {
        console.error('Error deactivating user login:', deactivateError);
        // Continue even if deactivation fails
      }
      return res.status(404).json({
        success: false,
        message: "User not found or inactive",
        code: "USER_NOT_FOUND_OR_INACTIVE"
      });
    }

    // Update last activity (non-blocking)
    try {
      userLogin.lastActivity = new Date();
      await Promise.race([
        userLogin.save(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Update activity timeout')), 5000)
        )
      ]);
    } catch (updateError) {
      console.error('Error updating activity (non-blocking):', updateError);
      // Don't fail the request if activity update fails
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        _id: user._id,
        email: user.email || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        panCard: user.panCard || '',
        profileImage: user.profileImage || '',
        isAdmin: user.isAdmin || false,
        isEmailVerified: user.isEmailVerified || false,
        isPhoneVerified: user.isPhoneVerified || false,
        authProvider: user.authProvider || 'local',
        isActive: user.isActive !== false
      },
      sessionToken: userLogin.sessionToken,
      refreshToken: userLogin.refreshToken,
      lastActivity: userLogin.lastActivity
    });
  } catch (error) {
    console.error("Get user login details error:", error);
    res.status(500).json({
      success: false,
      message: "Server error: " + error.message,
      code: "SERVER_ERROR",
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};
