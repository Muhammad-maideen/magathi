const express = require("express");
const fetch = require("node-fetch");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const twilio = require("twilio");
const helmet = require("helmet");
const sessionCleanupService = require("./services/sessionCleanupService");
const otpCleanupService = require("./services/otpCleanupService");
const { logger, requestLogger, errorLogger } = require("./utils/logger");

dotenv.config();

const requiredEnvVars = {
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET
};

// Check for missing critical environment variables
const missingVars = Object.entries(requiredEnvVars)
  .filter(([key, value]) => !value)
  .map(([key]) => key);

if (missingVars.length > 0) {
  logger.error('CRITICAL: Missing required environment variables:', { missing: missingVars });
  process.exit(1);
}

// Warn if using development defaults in production
if (process.env.NODE_ENV === 'production') {
  if (process.env.JWT_SECRET && (process.env.JWT_SECRET.includes('development') || 
      process.env.JWT_SECRET.includes('magathi-super-secret'))) {
    logger.error('SECURITY WARNING: Using development JWT_SECRET in production is UNSAFE');
    logger.error('Please generate a strong random secret for production');
    process.exit(1);
  }
  
  // Enforce minimum JWT secret length in production
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 64) {
    logger.error('SECURITY WARNING: JWT_SECRET must be at least 64 characters in production');
    process.exit(1);
  }
}
if (!process.env.CORS_ORIGINS) {
  process.env.CORS_ORIGINS = 'http://localhost:3000,http://localhost:5173';
}
if (!process.env.OTP_EXPIRY_MINUTES) {
  process.env.OTP_EXPIRY_MINUTES = '5';
}
if (!process.env.OTP_MAX_ATTEMPTS) {
  process.env.OTP_MAX_ATTEMPTS = '5';
}
if (!process.env.OTP_RATE_LIMIT_PER_HOUR) {
  process.env.OTP_RATE_LIMIT_PER_HOUR = '10';
}
if (!process.env.OTP_DEBUG_LOGS) {
  process.env.OTP_DEBUG_LOGS = 'true';
}
if (!process.env.LOG_LEVEL) {
  process.env.LOG_LEVEL = 'info';
}
if (!process.env.RATE_LIMIT_REQUESTS) {
  process.env.RATE_LIMIT_REQUESTS = '100';
}
// Twilio credentials will be loaded from .env file

const app = express();

// Security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://apis.google.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "https://api.twilio.com", "https://generativelanguage.googleapis.com"],
      frameSrc: ["'self'", "https://accounts.google.com"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// Enhanced CORS configuration for production
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.CORS_ORIGINS?.split(',') || ['https://yourdomain.com']
    : ['http://localhost:3000', 'http://localhost:5173'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-requested-with'],
  credentials: true
};

app.use(cors(corsOptions));

// Handle preflight requests
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-requested-with');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.sendStatus(204);
});

// Request logging middleware
app.use(requestLogger);

// Database connection monitoring middleware - wait for connection before processing requests
let connectionPromise = null;
let lastConnectionAttempt = 0;
const CONNECTION_RETRY_DELAY = 5000; // Wait 5 seconds between retry attempts

app.use(async (req, res, next) => {
  // If already connected, proceed immediately
  if (mongoose.connection.readyState === 1) {
    return next();
  }

  // If connection is in progress, wait for it
  if (mongoose.connection.readyState === 2 || connectionPromise) {
    try {
      await connectionPromise;
      return next();
    } catch (error) {
      // Connection failed, continue with request but auth middleware will handle fallback
      logger.warn("Connection attempt pending, proceeding with request");
      return next();
    }
  }

  // If disconnected, attempt reconnection (but don't block if recently attempted)
  const now = Date.now();
  if (now - lastConnectionAttempt < CONNECTION_RETRY_DELAY) {
    // Too soon to retry, proceed with request
    return next();
  }

  // Start new connection attempt
  lastConnectionAttempt = now;
  connectionPromise = connectToMongoDB().catch((error) => {
    logger.debug("Connection attempt in middleware failed:", error.message);
    // Don't throw, let request proceed - auth middleware will handle fallback
  }).finally(() => {
    // Clear promise after a delay to allow reuse
    setTimeout(() => {
      if (mongoose.connection.readyState !== 1) {
        connectionPromise = null;
      }
    }, 1000);
  });

  try {
    await connectionPromise;
  } catch (error) {
    // Ignore connection errors in middleware, auth will handle fallback
  }
  
  next();
});

// Request size limiting and parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Database connection with latest recommended options
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  logger.error("CRITICAL: MONGODB_URI environment variable is required");
  process.exit(1);
}

// MongoDB connection options (updated to remove deprecated options)
// Note: mongodb+srv:// automatically enforces TLS/SSL
const mongooseOptions = {
  maxPoolSize: 10, // Maintain up to 10 socket connections
  serverSelectionTimeoutMS: 60000, // Keep trying to send operations for 60 seconds
  socketTimeoutMS: 60000, // Close sockets after 60 seconds of inactivity
  retryWrites: true,
  retryReads: true,
  connectTimeoutMS: 60000, // Give up initial connection after 60 seconds
  bufferCommands: false, // Disable buffering to prevent timeout issues
  maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
  heartbeatFrequencyMS: 10000, // Send heartbeat every 10 seconds
  // TLS configuration - mongodb+srv:// requires TLS
  // Explicitly configure TLS for better compatibility on Windows
  compressors: ['zlib'], // Enable compression
  zlibCompressionLevel: 6
};

// Initialize services
let emailTransporter = null;
// twilioClient is now managed by unifiedOtpService.js

// Initialize Nodemailer with Gmail
function initializeEmailService() {
  try {
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    
    if (!emailUser || !emailPass) {
      console.log("❌ EMAIL_USER or EMAIL_PASS not configured in .env");
      console.log("📧 Email service will use console fallback");
      return;
    }
    
    // Clean password (remove spaces from Gmail App Passwords)
    const cleanPassword = emailPass.replace(/\s/g, '');
    
    // Validate Gmail App Password format (16 characters)
    if (cleanPassword.length !== 16 || cleanPassword.includes('your-')) {
      console.log('❌ Invalid Gmail App Password format');
      console.log('📧 App Password must be 16 characters long');
      console.log('📧 Generate at: https://myaccount.google.com/apppasswords');
      return;
    }
    
    emailTransporter = nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: emailUser,
        pass: cleanPassword
      },
      tls: {
        rejectUnauthorized: false,
        ciphers: 'SSLv3'
      },
      connectionTimeout: 60000, // 60 seconds
      greetingTimeout: 30000, // 30 seconds
      socketTimeout: 60000 // 60 seconds
    });
    
    // Verify connection with timeout
    emailTransporter.verify((error, success) => {
      if (error) {
      logger.error('Gmail SMTP verification failed:', { error: error.message });
      logger.info('Gmail Setup: Enable 2FA, generate App Password at https://myaccount.google.com/apppasswords');
      } else {
        logger.info('Gmail transporter initialized and verified successfully');
      }
    });
    
    logger.info("Nodemailer configured with Gmail", { emailUser: emailUser.replace(/(.{2})(.*)(@.*)/, '$1***$3') });
  } catch (error) {
    logger.error("Failed to initialize Nodemailer:", { error: error.message });
    logger.info("Email service will use console fallback");
  }
}

// Twilio initialization is handled by unifiedOtpService.js


// MongoDB connection state
let isConnectingMongoDB = false;
let connectionRetryCount = 0;
const MAX_CONNECTION_RETRIES = 3;

async function connectToMongoDB() {
  // Prevent concurrent connection attempts
  if (isConnectingMongoDB) {
    logger.debug("MongoDB connection already in progress, waiting...");
    // Return existing promise if connection is in progress
    return new Promise((resolve, reject) => {
      const checkConnection = setInterval(() => {
        if (!isConnectingMongoDB) {
          clearInterval(checkConnection);
          if (mongoose.connection.readyState === 1) {
            resolve();
          } else {
            reject(new Error("Connection attempt completed but not connected"));
          }
        }
      }, 100);
      
      // Timeout after 60 seconds
      setTimeout(() => {
        clearInterval(checkConnection);
        reject(new Error("Connection wait timeout"));
      }, 60000);
    });
  }
  
  isConnectingMongoDB = true;
  
  // Declare connectionUri outside try block so it's accessible in catch
  let connectionUri = MONGODB_URI;
  
  try {
    // Ensure we're not already connected
    if (mongoose.connection.readyState === 1) {
      // Verify connection with ping
      try {
        await mongoose.connection.db.admin().ping();
        logger.debug("MongoDB already connected and responsive");
        isConnectingMongoDB = false;
        connectionRetryCount = 0; // Reset retry count on successful connection
        return;
      } catch (pingError) {
        logger.warn("MongoDB connection appears stale, reconnecting...", { error: pingError.message });
        // Force disconnect to ensure clean reconnection
        try {
          await mongoose.connection.close();
        } catch (closeError) {
          // Ignore close errors
        }
      }
    }
    
    connectionRetryCount++;
    logger.info(`Connecting to MongoDB... (Attempt ${connectionRetryCount}/${MAX_CONNECTION_RETRIES})`, { 
      uri: MONGODB_URI.replace(/\/\/.*@/, '//***:***@'),
      readyState: mongoose.connection.readyState 
    });
    
    // Validate connection string format
    if (!MONGODB_URI.startsWith('mongodb://') && !MONGODB_URI.startsWith('mongodb+srv://')) {
      throw new Error('Invalid MongoDB URI format. Must start with mongodb:// or mongodb+srv://');
    }
    
    // For mongodb+srv://, ensure connection string is properly formatted
    if (connectionUri.startsWith('mongodb+srv://')) {
      // Clean up any whitespace or line breaks in the URI
      connectionUri = connectionUri.trim().replace(/\s+/g, '').replace(/\n/g, '');
      
      // Ensure required parameters are present
      const hasParams = connectionUri.includes('?');
      const params = hasParams ? connectionUri.split('?')[1] : '';
      
      // Build query parameters array
      const queryParams = [];
      if (params) {
        // Preserve existing parameters
        queryParams.push(...params.split('&').filter(p => p));
      }
      
      // Ensure retryWrites is present
      if (!params.includes('retryWrites')) {
        queryParams.push('retryWrites=true');
      }
      if (!params.includes('w=majority')) {
        queryParams.push('w=majority');
      }
      
      // Reconstruct URI with proper query string
      const baseUri = connectionUri.split('?')[0];
      connectionUri = baseUri + '?' + queryParams.join('&');
    }
    
    // Use the full timeout options for better reliability
    const connectOptions = {
      ...mongooseOptions
    };
    
    await mongoose.connect(connectionUri, connectOptions);
    
    // Wait for connection to be fully established
    await new Promise((resolve, reject) => {
      if (mongoose.connection.readyState === 1) {
        resolve();
      } else {
        const timeout = setTimeout(() => {
          cleanup();
          reject(new Error('Connection timeout'));
        }, 30000);
        
        const cleanup = () => {
          mongoose.connection.removeListener('connected', onConnected);
          mongoose.connection.removeListener('error', onError);
          clearTimeout(timeout);
        };
        
        const onConnected = () => {
          cleanup();
          resolve();
        };
        
        const onError = (err) => {
          cleanup();
          reject(err);
        };
        
        mongoose.connection.once('connected', onConnected);
        mongoose.connection.once('error', onError);
      }
    });
    
    // Verify connection with ping before declaring success
    try {
      await mongoose.connection.db.admin().ping();
      logger.info("Successfully connected to MongoDB Atlas", {
        database: mongoose.connection.db?.databaseName || 'unknown',
        readyState: mongoose.connection.readyState,
        host: mongoose.connection.host,
        port: mongoose.connection.port
      });
      connectionRetryCount = 0; // Reset retry count on successful connection
    } catch (pingError) {
      throw new Error(`Connection established but ping failed: ${pingError.message}`);
    }
    
    // Connection event handlers (only set once)
    if (!mongoose.connection._magathiHandlersSet) {
      mongoose.connection.on('connected', () => {
        logger.info("Mongoose connected to MongoDB");
      });
      
      mongoose.connection.on('error', (err) => {
        logger.error("Mongoose connection error:", { error: err.message, stack: err.stack });
      });
      
      mongoose.connection.on('disconnected', () => {
        logger.warn("Mongoose disconnected from MongoDB - attempting reconnection...");
        connectionRetryCount = 0; // Reset retry count on disconnect
        // Don't attempt immediate reconnection here - let middleware handle it
      });
      
      // Graceful shutdown
      process.on('SIGINT', async () => {
        try {
          await mongoose.connection.close();
          logger.info("MongoDB connection closed through app termination");
          process.exit(0);
        } catch (error) {
          logger.error("Error closing MongoDB connection:", error);
          process.exit(1);
        }
      });
      
      mongoose.connection._magathiHandlersSet = true;
    }
    
  } catch (error) {
    logger.error("MongoDB connection error:", {
      error: error.message,
      stack: error.stack,
      uri: (connectionUri || MONGODB_URI).replace(/\/\/.*@/, '//***:***@'),
      attempt: connectionRetryCount,
      maxRetries: MAX_CONNECTION_RETRIES
    });
    
    // Provide specific error messages for common issues
    if (error.message.includes('SSL') || error.message.includes('TLS') || error.message.includes('tlsv1') || error.message.includes('SSL routines')) {
      logger.error("SSL/TLS Error detected. Common causes:");
      logger.error("1. IP address not whitelisted in MongoDB Atlas Network Access (check https://cloud.mongodb.com)");
      logger.error("2. Authentication failed - verify username and password are correct in MongoDB Atlas");
      logger.error("3. Connection string format issue - ensure special characters in password are URL-encoded (@=%40, #=%23, !=%21)");
      logger.error("4. Firewall/antivirus blocking the connection");
      logger.error("5. MongoDB Atlas cluster may be paused or unavailable");
    } else if (error.message.includes('authentication') || error.message.includes('Authentication') || error.message.includes('bad auth')) {
      logger.error("Authentication Error detected:");
      logger.error("1. Verify username and password are correct in MongoDB Atlas Database Access");
      logger.error("2. Check if the database user has proper permissions (at least read/write to target database)");
      logger.error("3. Ensure special characters in password are properly URL-encoded");
      logger.error("4. Verify the user exists and is active in MongoDB Atlas");
    } else if (error.message.includes('timeout')) {
      logger.error("Connection timeout. Common causes:");
      logger.error("1. Network connectivity issues");
      logger.error("2. IP address not whitelisted in MongoDB Atlas (add 0.0.0.0/0 to allow all IPs for testing)");
      logger.error("3. MongoDB Atlas cluster is overloaded or unavailable");
      logger.error("4. Firewall blocking outgoing connections");
      logger.error("5. Free tier cluster may be paused - check MongoDB Atlas dashboard");
    } else {
      logger.error("Troubleshooting tips:");
      logger.error("1. Check internet connectivity");
      logger.error("2. Verify Atlas cluster is running (free tier may be paused)");
      logger.error("3. Check IP whitelist in MongoDB Atlas Network Access");
      logger.error("4. Verify connection string and credentials in .env file");
      logger.error("5. Ensure .env file exists in backend/ directory");
    }
    
    isConnectingMongoDB = false;
    
    // Only throw error on server startup, not on middleware retries
    // This allows server to start even if initial connection fails
    if (connectionRetryCount >= MAX_CONNECTION_RETRIES) {
      logger.error(`Failed to connect after ${MAX_CONNECTION_RETRIES} attempts. Server will continue but database operations may fail.`);
      connectionRetryCount = 0; // Reset for future attempts
      throw error; // Re-throw during initial startup only
    }
    
    throw error;
  } finally {
    isConnectingMongoDB = false;
  }
}

// Initialize all services
async function initializeServices() {
  logger.info("Initializing services...");
  
  // Initialize email service
  initializeEmailService();
  
  // Twilio service is initialized by unifiedOtpService.js
  
  // Connect to MongoDB (blocking - wait for connection with retries)
  let mongoConnected = false;
  let retryAttempt = 0;
  const maxStartupRetries = 3;
  const startupRetryDelay = 5000; // 5 seconds between startup retries

  while (!mongoConnected && retryAttempt < maxStartupRetries) {
    try {
      retryAttempt++;
      logger.info(`Attempting MongoDB connection (startup attempt ${retryAttempt}/${maxStartupRetries})...`);
      await connectToMongoDB();
      mongoConnected = true;
      logger.info("MongoDB connection established successfully");
      
      // Start cleanup services only after MongoDB is connected
      sessionCleanupService.start();
      otpCleanupService.start();
      
      logger.info("All services initialized", {
        email: emailTransporter ? 'Gmail SMTP' : 'Not configured',
        sms: process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN ? 'Twilio' : 'Not configured',
        otp: 'Real-time delivery enabled',
        database: 'Connected'
      });
    } catch (error) {
      logger.error(`MongoDB connection failed (attempt ${retryAttempt}/${maxStartupRetries}):`, { 
        error: error.message,
        retryInSeconds: startupRetryDelay / 1000
      });
      
      if (retryAttempt < maxStartupRetries) {
        logger.info(`Retrying MongoDB connection in ${startupRetryDelay / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, startupRetryDelay));
      } else {
        logger.warn("⚠️  MongoDB connection failed after all startup attempts");
        logger.warn("⚠️  Server will continue but database operations may not work");
        logger.warn("⚠️  Please check your MONGODB_URI in .env file and MongoDB Atlas settings");
        logger.warn("⚠️  Connection will be retried automatically when requests are made");
      }
    }
  }
}

// Load Gemini API key from .env
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Import routes
const authRoutes = require("./routes/authRoutes");
const blogRoutes = require("./routes/blogRoutes");
const questionRoutes = require("./routes/questionRoutes");
const adminRoutes = require("./routes/adminRoutes");
const planRoutes = require("./routes/planRoutes");
const phoneAuthRoutes = require("./routes/phoneAuth");
const twilioWebhookRoutes = require("./routes/twilioWebhook");
const fixedSmsRoutes = require("./routes/fixedSmsRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const contactRoutes = require("./routes/contactRoutes");
const profileRoutes = require("./routes/profileRoutes");
const healthInsuranceRoutes = require("./routes/healthInsuranceRoutes");

// Health check routes
app.get("/", (req, res) => {
  logger.info("Health check endpoint accessed");
  res.send("✅ Magathi Backend Server is running");
});

app.get("/api/health", async (req, res) => {
  const healthData = {
    status: "OK",
    message: "Magathi Backend Server is running",
    timestamp: new Date().toISOString(),
    services: {
      database: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
      email: emailTransporter ? "Configured" : "Not configured",
      sms: process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN ? "Configured" : "Not configured"
    }
  };
  
  // Test database connection
  if (mongoose.connection.readyState === 1) {
    try {
      await mongoose.connection.db.admin().ping();
      healthData.services.database = "Connected & Responsive";
    } catch (error) {
      healthData.services.database = "Connected but Unresponsive";
      healthData.status = "DEGRADED";
    }
  } else {
    healthData.status = "DEGRADED";
  }
  
  logger.info("Health check completed", healthData);
  res.json(healthData);
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/phone", phoneAuthRoutes);
app.use("/api/webhooks/twilio", twilioWebhookRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/fixed-sms", fixedSmsRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/health-insurance", healthInsuranceRoutes);

// Chatbot route
app.post("/api/chat", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string") {
      return res.status(400).json({ error: "Invalid question" });
    }

    if (!GEMINI_API_KEY) {
      console.error("❌ Missing GEMINI_API_KEY in environment variables");
      return res.status(500).json({ error: "API key not configured" });
    }

    console.log("📩 Received question:", question);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a helpful financial advisor specializing in mutual funds, investments, and financial planning. Please provide a clear, helpful response to: ${question}`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 1024,
          },
          safetySettings: [
            {
              category: "HARM_CATEGORY_HARASSMENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_HATE_SPEECH",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_DANGEROUS_CONTENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            }
          ]
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Gemini API Error:", errorText);
      return res
        .status(response.status)
        .json({ error: "Gemini API request failed", details: errorText });
    }

    const data = await response.json();
    console.log("📦 Gemini API Response:", JSON.stringify(data, null, 2));

    // Extract answer from response - updated for current Gemini API format
    let answer = "I couldn't find an answer.";
    if (
      data?.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text
    ) {
      answer = data.candidates[0].content.parts[0].text;
    }

    console.log("✅ Sending answer:", answer);
    res.json({ answer });
  } catch (error) {
    console.error("❌ Server Error:", error);
    res.status(500).json({ error: "Server error", details: error.message });
  }
});

// Error handling middleware
app.use(errorLogger);

// Start server
const PORT = parseInt(process.env.PORT) || 5000;

// Function to find available port
const findAvailablePort = async (startPort) => {
  const net = require('net');
  
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    
    server.listen(startPort, () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        findAvailablePort(startPort + 1).then(resolve).catch(reject);
      } else {
        reject(err);
      }
    });
  });
};

// Initialize services and start server
initializeServices().then(async () => {
  try {
    const availablePort = await findAvailablePort(PORT);
    
    app.listen(availablePort, () => {
      logger.info("=".repeat(60));
      logger.info(`🚀 Server running on port ${availablePort}`);
      logger.info(`🔑 Gemini API Key configured: ${GEMINI_API_KEY ? 'Yes' : 'No'}`);
      logger.info(`📧 Email service: ${emailTransporter ? 'Gmail SMTP' : 'Not configured'}`);
      logger.info(`📱 SMS service: ${process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN ? 'Twilio' : 'Not configured'}`);
      logger.info(`📊 Database: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
      logger.info(`🔐 OTP System: Real-time delivery enabled`);
      logger.info(`🧹 Session Cleanup: Active`);
      logger.info(`🧹 OTP Cleanup: Active`);
      logger.info("=".repeat(60));
      logger.info("📋 Available OTP Endpoints:");
    logger.info("   POST /api/auth/send-otp - Send OTP via email/SMS");
    logger.info("   POST /api/auth/verify-otp - Verify OTP");
    logger.info("   POST /api/auth/resend-otp - Resend OTP");
    logger.info("   GET  /api/auth/otp-status - Check OTP status");
    logger.info("   DELETE /api/auth/clear-otp - Clear OTP");
    logger.info("📱 Phone OTP Endpoints:");
    logger.info("   POST /api/phone/send-phone-otp - Send phone OTP via SMS");
    logger.info("   POST /api/phone/verify-phone-otp - Verify phone OTP");
    logger.info("   POST /api/phone/complete-phone-verification - Complete phone verification");
    logger.info("   POST /api/phone/upload-pan - Upload PAN card");
    logger.info("   GET  /api/phone/me - Get user profile");
    logger.info("   GET  /api/phone/pan-card - Get PAN card file");
    logger.info("   DELETE /api/phone/pan-card - Delete PAN card");
    logger.info("👤 Profile Endpoints:");
    logger.info("   POST /api/profile/upload-image - Upload profile image");
    logger.info("   GET  /api/profile/image - Get profile image");
    logger.info("   DELETE /api/profile/image - Delete profile image");
    logger.info("   GET  /api/profile/me - Get user profile with image");
    logger.info("🔗 Twilio Webhooks:");
    logger.info("   POST /api/webhooks/twilio/status - Twilio status webhook");
    logger.info("   POST /api/webhooks/twilio/message-status - Twilio message status callback");
    logger.info("=".repeat(60));
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      logger.error(`❌ Port ${availablePort} is already in use. Trying next available port...`);
      findAvailablePort(availablePort + 1).then(newPort => {
        app.listen(newPort, () => {
          logger.info(`🚀 Server successfully started on port ${newPort}`);
        });
      }).catch(error => {
        logger.error("❌ Failed to find available port:", error);
        process.exit(1);
      });
    } else {
      logger.error("❌ Server startup error:", err);
      process.exit(1);
    }
  });
  } catch (error) {
    logger.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}).catch((error) => {
  logger.error("❌ Failed to initialize services:", error);
  process.exit(1);
});
