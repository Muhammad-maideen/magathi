# 🔐 OTP Authentication Setup Guide

This guide will help you configure the unified OTP authentication system for Magathi Financial Services.

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB database
- Gmail account with 2FA enabled
- Twilio account (trial or paid)

## 🚀 Quick Setup

### 1. Environment Configuration

Create a `.env` file in the `backend` directory with the following variables:

```bash
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority&appName=magathi

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random

# Email Service Configuration (Gmail SMTP)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-character-app-password-here

# SMS Service Configuration (Twilio)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-32-character-auth-token-here
TWILIO_PHONE_NUMBER=+1234567890

# OTP Configuration
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RATE_LIMIT_PER_HOUR=3

# Security Configuration
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
RATE_LIMIT_REQUESTS=100

# Logging Configuration
LOG_LEVEL=info
OTP_DEBUG_LOGS=true
```

### 2. Gmail SMTP Setup

#### Step 1: Enable 2-Factor Authentication
1. Go to your Google Account settings: https://myaccount.google.com/security
2. Click on "2-Step Verification"
3. Follow the setup process to enable 2FA

#### Step 2: Generate App Password
1. Go to: https://myaccount.google.com/apppasswords
2. Select "Mail" from the dropdown
3. Generate a 16-character password
4. Copy this password and use it as `EMAIL_PASS` in your `.env` file

#### Step 3: Configure Environment
```bash
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-character-app-password-here
```

### 3. Twilio SMS Setup

#### Step 1: Create Twilio Account
1. Sign up at: https://console.twilio.com/
2. Verify your phone number
3. Get your Account SID and Auth Token from the dashboard

#### Step 2: Get Phone Number
- **Trial Account**: Use the provided trial number
- **Paid Account**: Purchase a phone number from Twilio

#### Step 3: Verify Phone Numbers (Trial Only)
For trial accounts, you can only send SMS to verified numbers:
1. Go to: https://console.twilio.com/us1/develop/phone-numbers/manage/verified
2. Add the phone numbers you want to test with

#### Step 4: Configure Environment
```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-32-character-auth-token-here
TWILIO_PHONE_NUMBER=+1234567890
```

### 4. MongoDB Setup

#### Option 1: MongoDB Atlas (Recommended)
1. Create account at: https://www.mongodb.com/atlas
2. Create a new cluster
3. Get connection string
4. Update `MONGODB_URI` in `.env`

#### Option 2: Local MongoDB
1. Install MongoDB locally
2. Start MongoDB service
3. Use: `MONGODB_URI=mongodb://localhost:27017/magathi`

## 🔧 Testing the Setup

### 1. Start the Backend
```bash
cd backend
npm install
npm start
```

### 2. Check Service Status
Look for these messages in the console:
```
✅ Gmail SMTP service initialized successfully
✅ Twilio SMS service initialized successfully
🧹 OTP Cleanup: Active
```

### 3. Test OTP Endpoints

#### Send Email OTP
```bash
curl -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"identifier": "test@example.com", "type": "email", "purpose": "login"}'
```

#### Send SMS OTP
```bash
curl -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"identifier": "+1234567890", "type": "phone", "purpose": "login"}'
```

#### Verify OTP
```bash
curl -X POST http://localhost:5000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"identifier": "test@example.com", "otp": "123456", "type": "email"}'
```

## 🎯 Features

### ✅ Unified OTP Service
- Single service for both email and SMS OTPs
- Consistent API across frontend and backend
- Proper error handling and validation

### ✅ Phone Number Normalization
- Automatic E.164 format conversion
- Support for Indian (+91) and international numbers
- Consistent formatting across frontend and backend

### ✅ Rate Limiting
- 3 OTPs per hour per user (configurable)
- Clear error messages with retry time
- In-memory rate limiting for performance

### ✅ Security Features
- OTPs hashed with bcrypt before storage
- 5-minute expiry time
- Maximum 5 verification attempts
- Automatic cleanup of expired OTPs

### ✅ Real-time Delivery
- Gmail SMTP for email delivery
- Twilio for SMS delivery
- Console fallback for development
- Detailed delivery status logging

## 🐛 Troubleshooting

### Gmail Issues
- **Error**: "Authentication failed"
  - **Solution**: Use App Password, not regular password
  - **Check**: 2FA is enabled and App Password is 16 characters

### Twilio Issues
- **Error**: "Phone number not verified"
  - **Solution**: Verify the number in Twilio console (trial accounts only)
  - **Alternative**: Upgrade to paid account

### Phone Number Issues
- **Error**: "Invalid phone number format"
  - **Solution**: Use E.164 format (+91XXXXXXXXXX)
  - **Check**: Phone number validation in frontend

### Rate Limiting Issues
- **Error**: "Too many OTP requests"
  - **Solution**: Wait for the rate limit to reset
  - **Config**: Adjust `OTP_RATE_LIMIT_PER_HOUR` in `.env`

## 📊 Monitoring

### Logs
- OTP delivery status
- Error messages with specific guidance
- Rate limiting information
- Cleanup service activity

### Database
- OTP records with expiry times
- Verification attempts tracking
- Automatic cleanup every 5 minutes

## 🔄 Migration from Old System

The unified OTP service replaces all previous OTP implementations:
- `robustOtpService.js` ❌ (removed)
- `fixedSmsOtpService.js` ❌ (removed)
- `fastOtpService.js` ❌ (removed)
- `phoneOtpService.js` ❌ (removed)
- `demoOtpService.js` ❌ (removed)

All functionality is now consolidated in `unifiedOtpService.js` ✅

## 📞 Support

For issues or questions:
1. Check the console logs for detailed error messages
2. Verify your environment configuration
3. Test with the provided curl commands
4. Check the troubleshooting section above

---

**Note**: This system is production-ready and includes proper error handling, rate limiting, and security measures. Make sure to use strong, unique credentials and keep your `.env` file secure.
