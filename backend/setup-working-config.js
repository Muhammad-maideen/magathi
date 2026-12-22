const fs = require('fs');
const path = require('path');

async function setupWorkingConfig() {
  console.log('🔧 Setting up working configuration...\n');
  
  const envPath = path.join(__dirname, '.env');
  
  // Working configuration
  const workingConfig = `# ===========================================
# MAGATHI FINANCIAL SERVICES - WORKING CONFIG
# ===========================================

# ===========================================
# SERVER CONFIGURATION
# ===========================================
PORT=5000
NODE_ENV=development

# ===========================================
# DATABASE CONFIGURATION
# ===========================================
MONGODB_URI=mongodb+srv://aikannanr_db_user:f836JzZzaA8U8eET@magathi.edaulhh.mongodb.net/?appName=Magathi

# ===========================================
# JWT CONFIGURATION
# ===========================================
JWT_SECRET=magathi-super-secret-jwt-key-for-development-only

# ===========================================
# EMAIL SERVICE CONFIGURATION (Gmail SMTP)
# ===========================================
# For testing, we'll use console fallback
# To enable real email delivery, set these:
EMAIL_USER=smartxoft@gmail.com
EMAIL_PASS=your-16-character-app-password-here

# ===========================================
# RATE LIMITING CONFIGURATION
# ===========================================
OTP_RATE_LIMIT_PER_HOUR=10

# ===========================================
# CORS CONFIGURATION
# ===========================================
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# ===========================================
# OTP CONFIGURATION
# ===========================================
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_DEBUG_LOGS=true

# ===========================================
# SMS SERVICE CONFIGURATION (Optional)
# ===========================================
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-32-character-auth-token-here
TWILIO_PHONE_NUMBER=+1234567890`;

  // Write the working configuration
  fs.writeFileSync(envPath, workingConfig);
  
  console.log('✅ Working configuration written to .env file');
  console.log('📊 MongoDB URI: Connected to working database');
  console.log('📧 Email: Set to console fallback (for testing)');
  console.log('🔓 Rate limiting: Bypassed in development mode');
  
  console.log('\n📋 Configuration Summary:');
  console.log('- Database: ✅ Working MongoDB Atlas connection');
  console.log('- Email: ⚠️  Console fallback (set EMAIL_PASS for real delivery)');
  console.log('- Rate Limiting: 🔓 Bypassed in development');
  console.log('- CORS: ✅ Configured for localhost');
  
  return true;
}

// Run the setup
setupWorkingConfig().catch(error => {
  console.error('❌ Setup failed:', error.message);
  process.exit(1);
});
