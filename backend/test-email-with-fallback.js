const unifiedOtpService = require('./src/services/unifiedOtpService');

async function testEmailWithFallback() {
  console.log('🧪 Testing Email Delivery with Fallback...\n');
  
  // Test email
  const testEmail = 'smartxoft@gmail.com';
  
  console.log(`📧 Testing email delivery to: ${testEmail}`);
  console.log('⏳ Initializing services...\n');
  
  // Wait for services to initialize
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Clear any existing rate limits
  unifiedOtpService.rateLimitMap.clear();
  console.log('🧹 Cleared rate limits for testing');
  
  // Test OTP creation and sending
  console.log('📤 Creating and sending OTP...');
  const result = await unifiedOtpService.createAndSendOTP(testEmail, 'email', 'login');
  
  console.log('\n📊 Test Results:');
  console.log('================');
  console.log(`✅ Success: ${result.success}`);
  console.log(`📧 Message: ${result.message}`);
  console.log(`🚀 Real Delivery: ${result.realDelivery}`);
  console.log(`🆔 Message ID: ${result.messageId || 'N/A'}`);
  console.log(`🔧 Service: ${result.service || 'N/A'}`);
  console.log(`🔑 OTP Length: ${result.otpLength || 'N/A'}`);
  console.log(`⏰ Expires In: ${result.expiresIn || 'N/A'} seconds`);
  
  if (result.success && result.realDelivery) {
    console.log('\n🎉 SUCCESS: Email delivery is working correctly!');
    console.log('📧 Check your email inbox (and spam folder) for the OTP.');
  } else if (result.success && !result.realDelivery) {
    console.log('\n⚠️  WARNING: Email service not configured properly.');
    console.log('📧 OTP was generated but not sent via email.');
    console.log('🔧 This is expected if EMAIL_PASS is not set in .env');
    console.log('📝 OTP is available in console for testing purposes');
  } else {
    console.log('\n❌ FAILED: OTP creation failed.');
    console.log('🔧 Check your configuration and try again.');
  }
  
  // Get service status
  console.log('\n📊 Service Status:');
  console.log('==================');
  const status = unifiedOtpService.getServiceStatus();
  console.log(`📧 Email Service: ${status.email.configured ? '✅ Configured' : '❌ Not Configured'} (${status.email.service})`);
  console.log(`📱 SMS Service: ${status.sms.configured ? '✅ Configured' : '❌ Not Configured'} (${status.sms.service})`);
  
  // Show console OTP if available
  if (result.consoleOTP) {
    console.log('\n🔑 Console OTP for Testing:');
    console.log('============================');
    console.log(`📧 Email: ${testEmail}`);
    console.log(`🔑 OTP: ${result.consoleOTP}`);
    console.log('⏰ Valid for: 5 minutes');
    console.log('📝 Use this OTP to test the verification process');
  }
  
  process.exit(0);
}

// Run the test
testEmailWithFallback().catch(error => {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
});
