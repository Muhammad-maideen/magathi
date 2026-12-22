const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  // General Settings
  general: {
    siteName: { type: String, default: 'Magathi Mutual Funds' },
    siteDescription: { type: String, default: 'Your trusted partner for mutual fund investments' },
    siteLogo: { type: String },
    siteFavicon: { type: String },
    contactEmail: { type: String, default: 'support@magathi.com' },
    contactPhone: { type: String, default: '+91-9876543210' },
    address: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      pincode: { type: String },
      country: { type: String, default: 'India' }
    },
    timezone: { type: String, default: 'Asia/Kolkata' },
    currency: { type: String, default: 'INR' },
    dateFormat: { type: String, default: 'DD/MM/YYYY' },
    language: { type: String, default: 'en' },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: { type: String, default: 'We are currently under maintenance. Please try again later.' }
  },

  // Security Settings
  security: {
    passwordPolicy: {
      minLength: { type: Number, default: 8 },
      requireUppercase: { type: Boolean, default: true },
      requireLowercase: { type: Boolean, default: true },
      requireNumbers: { type: Boolean, default: true },
      requireSpecialChars: { type: Boolean, default: true },
      maxAttempts: { type: Number, default: 5 },
      lockoutDuration: { type: Number, default: 30 } // minutes
    },
    sessionSettings: {
      sessionTimeout: { type: Number, default: 24 }, // hours
      maxConcurrentSessions: { type: Number, default: 3 },
      requireReauthForSensitive: { type: Boolean, default: true }
    },
    twoFactorAuth: {
      enabled: { type: Boolean, default: false },
      requiredForAdmins: { type: Boolean, default: true },
      requiredForUsers: { type: Boolean, default: false }
    },
    ipWhitelist: {
      enabled: { type: Boolean, default: false },
      allowedIPs: [{ type: String }]
    },
    dataRetention: {
      userDataRetentionDays: { type: Number, default: 2555 }, // 7 years
      activityLogRetentionDays: { type: Number, default: 365 },
      otpRetentionDays: { type: Number, default: 7 }
    }
  },

  // Notification Settings
  notifications: {
    email: {
      enabled: { type: Boolean, default: true },
      smtpHost: { type: String },
      smtpPort: { type: Number, default: 587 },
      smtpSecure: { type: Boolean, default: false },
      smtpUser: { type: String },
      smtpPassword: { type: String },
      fromEmail: { type: String, default: 'noreply@magathi.com' },
      fromName: { type: String, default: 'Magathi Mutual Funds' }
    },
    sms: {
      enabled: { type: Boolean, default: true },
      provider: { type: String, enum: ['twilio', 'msg91', 'textlocal'], default: 'twilio' },
      apiKey: { type: String },
      apiSecret: { type: String },
      senderId: { type: String },
      phoneNumber: { type: String }
    },
    push: {
      enabled: { type: Boolean, default: false },
      firebaseConfig: { type: mongoose.Schema.Types.Mixed }
    },
    notificationTypes: {
      userRegistration: { type: Boolean, default: true },
      userLogin: { type: Boolean, default: false },
      planSubscription: { type: Boolean, default: true },
      blogPublish: { type: Boolean, default: true },
      systemAlerts: { type: Boolean, default: true },
      maintenanceMode: { type: Boolean, default: true },
      securityAlerts: { type: Boolean, default: true }
    }
  },

  // Investment & Plan Settings
  investment: {
    minInvestmentAmount: { type: Number, default: 500 },
    maxInvestmentAmount: { type: Number, default: 10000000 },
    allowedInvestmentMethods: [{ 
      type: String, 
      enum: ['bank_transfer', 'upi', 'credit_card', 'debit_card', 'net_banking', 'wallet'],
      default: ['bank_transfer', 'upi', 'net_banking']
    }],
    planCategories: [{ 
      type: String,
      enum: ['Equity', 'Debt', 'Hybrid', 'Large Cap', 'Small Cap', 'Liquid', 'ELSS', 'Index', 'Sectoral'],
      default: ['Equity', 'Debt', 'Hybrid', 'Large Cap', 'Small Cap', 'Liquid']
    }],
    riskLevels: [{ 
      type: String,
      enum: ['Very Low', 'Low', 'Medium', 'High', 'Very High'],
      default: ['Very Low', 'Low', 'Medium', 'High', 'Very High']
    }],
    autoApproval: {
      enabled: { type: Boolean, default: false },
      maxAmount: { type: Number, default: 10000 },
      requireKYC: { type: Boolean, default: true }
    },
    kycRequirements: {
      panCardRequired: { type: Boolean, default: true },
      aadhaarRequired: { type: Boolean, default: false },
      bankAccountRequired: { type: Boolean, default: true },
      addressProofRequired: { type: Boolean, default: false }
    }
  },

  // User Management Settings
  userManagement: {
    registration: {
      enabled: { type: Boolean, default: true },
      requireEmailVerification: { type: Boolean, default: true },
      requirePhoneVerification: { type: Boolean, default: true },
      allowGoogleAuth: { type: Boolean, default: true },
      allowGuestAccess: { type: Boolean, default: false },
      autoApproveUsers: { type: Boolean, default: false }
    },
    profile: {
      allowProfileUpdates: { type: Boolean, default: true },
      requireProfileCompletion: { type: Boolean, default: true },
      allowProfileImageUpload: { type: Boolean, default: true },
      maxProfileImageSize: { type: Number, default: 5 }, // MB
      allowedImageFormats: [{ type: String, default: ['jpg', 'jpeg', 'png', 'gif'] }]
    },
    userRoles: {
      defaultRole: { type: String, default: 'user' },
      availableRoles: [{ 
        type: String,
        enum: ['user', 'premium_user', 'advisor', 'admin', 'super_admin'],
        default: ['user', 'premium_user', 'admin']
      }]
    }
  },

  // Data & Reporting Settings
  reporting: {
    analytics: {
      enabled: { type: Boolean, default: true },
      trackUserBehavior: { type: Boolean, default: true },
      trackPageViews: { type: Boolean, default: true },
      trackClicks: { type: Boolean, default: true },
      dataRetentionDays: { type: Number, default: 365 }
    },
    reports: {
      generateDailyReports: { type: Boolean, default: true },
      generateWeeklyReports: { type: Boolean, default: true },
      generateMonthlyReports: { type: Boolean, default: true },
      emailReportsToAdmins: { type: Boolean, default: true },
      reportRecipients: [{ type: String }]
    },
    dataExport: {
      allowDataExport: { type: Boolean, default: true },
      exportFormats: [{ 
        type: String,
        enum: ['csv', 'xlsx', 'pdf', 'json'],
        default: ['csv', 'xlsx', 'pdf']
      }],
      requireApprovalForExport: { type: Boolean, default: false }
    }
  },

  // System Performance Settings
  performance: {
    caching: {
      enabled: { type: Boolean, default: true },
      cacheDuration: { type: Number, default: 300 }, // seconds
      cacheTypes: [{ 
        type: String,
        enum: ['plans', 'blogs', 'users', 'analytics'],
        default: ['plans', 'blogs']
      }]
    },
    rateLimiting: {
      enabled: { type: Boolean, default: true },
      requestsPerMinute: { type: Number, default: 100 },
      requestsPerHour: { type: Number, default: 1000 },
      requestsPerDay: { type: Number, default: 10000 }
    },
    fileUpload: {
      maxFileSize: { type: Number, default: 10 }, // MB
      allowedFileTypes: [{ 
        type: String,
        default: ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx']
      }],
      storageProvider: { 
        type: String,
        enum: ['local', 'aws_s3', 'cloudinary', 'azure'],
        default: 'local'
      }
    }
  },

  // API & Integration Settings
  integrations: {
    paymentGateway: {
      provider: { 
        type: String,
        enum: ['razorpay', 'payu', 'paytm', 'stripe', 'square'],
        default: 'razorpay'
      },
      apiKey: { type: String },
      apiSecret: { type: String },
      webhookSecret: { type: String },
      testMode: { type: Boolean, default: true }
    },
    marketData: {
      provider: { 
        type: String,
        enum: ['alpha_vantage', 'quandl', 'yahoo_finance', 'custom'],
        default: 'yahoo_finance'
      },
      apiKey: { type: String },
      updateFrequency: { type: Number, default: 60 }, // minutes
      enabled: { type: Boolean, default: false }
    },
    socialLogin: {
      google: {
        enabled: { type: Boolean, default: true },
        clientId: { type: String },
        clientSecret: { type: String }
      },
      facebook: {
        enabled: { type: Boolean, default: false },
        appId: { type: String },
        appSecret: { type: String }
      }
    }
  },

  // Compliance & Legal Settings
  compliance: {
    gdpr: {
      enabled: { type: Boolean, default: false },
      dataProcessingBasis: { type: String, enum: ['consent', 'legitimate_interest', 'contract'], default: 'consent' },
      cookieConsentRequired: { type: Boolean, default: true },
      rightToErasure: { type: Boolean, default: true }
    },
    termsAndConditions: {
      version: { type: String, default: '1.0' },
      lastUpdated: { type: Date, default: Date.now },
      requireAcceptance: { type: Boolean, default: true }
    },
    privacyPolicy: {
      version: { type: String, default: '1.0' },
      lastUpdated: { type: Date, default: Date.now },
      requireAcceptance: { type: Boolean, default: true }
    },
    auditLogging: {
      enabled: { type: Boolean, default: true },
      logLevel: { 
        type: String,
        enum: ['error', 'warn', 'info', 'debug'],
        default: 'info'
      },
      logRetentionDays: { type: Number, default: 90 }
    }
  },

  // Feature Flags
  features: {
    blogSystem: { type: Boolean, default: true },
    calculatorTools: { type: Boolean, default: true },
    portfolioTracking: { type: Boolean, default: false },
    goalPlanning: { type: Boolean, default: false },
    roboAdvisor: { type: Boolean, default: false },
    socialFeatures: { type: Boolean, default: false },
    mobileApp: { type: Boolean, default: false },
    apiAccess: { type: Boolean, default: false }
  },

  // Admin Settings
  admin: {
    dashboardRefreshInterval: { type: Number, default: 30 }, // seconds
    maxLoginAttempts: { type: Number, default: 5 },
    sessionTimeout: { type: Number, default: 8 }, // hours
    requireTwoFactor: { type: Boolean, default: true },
    allowBulkOperations: { type: Boolean, default: true },
    enableAuditTrail: { type: Boolean, default: true }
  },

  // Version and metadata
  version: { type: String, default: '1.0.0' },
  lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

// Index for efficient queries
settingsSchema.index({ 'general.siteName': 1 });

// Ensure only one active settings document
settingsSchema.index({ isActive: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

module.exports = mongoose.model('Settings', settingsSchema);
