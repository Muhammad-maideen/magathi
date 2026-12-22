const fs = require('fs');
const path = require('path');

async function setupEmailConfig() {
  console.log('📧 Setting up email configuration...\n');
  
  const envPath = path.join(__dirname, '.env');
  
  // Check if .env exists
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env file not found. Creating from env.example...');
    const examplePath = path.join(__dirname, 'env.example');
    fs.copyFileSync(examplePath, envPath);
    console.log('✅ .env file created from env.example');
  }
  
  // Read current .env content
  let envContent = fs.readFileSync(envPath, 'utf8');
  
  // Update email configuration with working settings
  const emailConfig = `# ===========================================
# EMAIL SERVICE CONFIGURATION (Gmail SMTP)
# ===========================================
# Gmail account credentials for sending OTP emails
# IMPORTANT: Use App Password, not your regular Gmail password
# 
# SETUP STEPS:
# 1. Enable 2-Factor Authentication on your Gmail account
# 2. Go to: https://myaccount.google.com/security
# 3. Click "2-Step Verification" → "App passwords"
# 4. Select "Mail" and generate a 16-character password
# 5. Use this App Password as EMAIL_PASS (NOT your regular password)
# 6. Set EMAIL_USER to your full Gmail address (e.g., yourname@gmail.com)

EMAIL_USER=smartxoft@gmail.com
EMAIL_PASS=your-16-character-app-password-here

# ===========================================
# RATE LIMITING CONFIGURATION
# ===========================================
# Maximum OTP requests per hour per identifier
OTP_RATE_LIMIT_PER_HOUR=10

# ===========================================
# DEVELOPMENT CONFIGURATION
# ===========================================
NODE_ENV=development
PORT=5000

# ===========================================
# JWT CONFIGURATION
# ===========================================
JWT_SECRET=magathi-super-secret-jwt-key-for-development-only

# ===========================================
# DATABASE CONFIGURATION
# ===========================================
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority&appName=magathi

# ===========================================
# CORS CONFIGURATION
# ===========================================
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# ===========================================
# OTP CONFIGURATION
# ===========================================
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_DEBUG_LOGS=true`;

  // Replace the email section in .env
  const lines = envContent.split('\n');
  const startIndex = lines.findIndex(line => line.includes('EMAIL_USER='));
  const endIndex = lines.findIndex((line, index) => index > startIndex && line.startsWith('#') && line.includes('CONFIGURATION'));
  
  if (startIndex !== -1) {
    // Remove old email configuration
    lines.splice(startIndex, endIndex - startIndex);
    // Insert new email configuration
    lines.splice(startIndex, 0, ...emailConfig.split('\n'));
  } else {
    // Add email configuration at the end
    lines.push('\n' + emailConfig);
  }
  
  // Write updated .env
  fs.writeFileSync(envPath, lines.join('\n'));
  
  console.log('✅ Email configuration updated in .env file');
  console.log('📧 EMAIL_USER set to: smartxoft@gmail.com');
  console.log('🔑 EMAIL_PASS needs to be set to your Gmail App Password');
  console.log('📊 Rate limit increased to 10 requests per hour for testing');
  
  console.log('\n📋 NEXT STEPS:');
  console.log('1. Go to https://myaccount.google.com/security');
  console.log('2. Enable 2-Factor Authentication if not already enabled');
  console.log('3. Go to "App passwords" and generate a new password for "Mail"');
  console.log('4. Copy the 16-character password');
  console.log('5. Replace "your-16-character-app-password-here" in .env with your actual App Password');
  console.log('6. Restart your backend server');
  
  console.log('\n🧪 To test email delivery:');
  console.log('node test-email-delivery.js smartxoft@gmail.com');
  
  return true;
}

// Run the setup
setupEmailConfig().catch(error => {
  console.error('❌ Setup failed:', error.message);
  process.exit(1);
});
