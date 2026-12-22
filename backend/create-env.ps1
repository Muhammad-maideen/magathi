# PowerShell script to create .env file for Magathi backend
# Run this script from the backend directory

$envContent = @"
# ===========================================
# MAGATHI FINANCIAL SERVICES - ENVIRONMENT VARIABLES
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
JWT_SECRET=magathi-super-secret-jwt-key-2024-make-it-long-and-random-12345

# ===========================================
# EMAIL SERVICE CONFIGURATION (Gmail SMTP)
# ===========================================
EMAIL_USER=smartxoft@gmail.com
EMAIL_PASS=rwqoczwjjcbbtrqk

# ===========================================
# SMS SERVICE CONFIGURATION (Twilio)
# ===========================================
TWILIO_ACCOUNT_SID=your-twilio-account-sid-here
TWILIO_AUTH_TOKEN=your-twilio-auth-token-here
TWILIO_PHONE_NUMBER=+15715563109

# ===========================================
# GEMINI AI CONFIGURATION (Optional)
# ===========================================
GEMINI_API_KEY=your-gemini-api-key-here

# ===========================================
# OTP CONFIGURATION
# ===========================================
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RATE_LIMIT_PER_HOUR=3

# ===========================================
# SECURITY CONFIGURATION
# ===========================================
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# ===========================================
# LOGGING CONFIGURATION
# ===========================================
LOG_LEVEL=info
OTP_DEBUG_LOGS=true
"@

# Write the content to .env file
$envContent | Out-File -FilePath ".env" -Encoding UTF8

Write-Host ".env file created successfully!" -ForegroundColor Green
Write-Host "Location: $(Get-Location)\.env" -ForegroundColor Cyan
Write-Host "You can now run: node .\src\server.js" -ForegroundColor Yellow
