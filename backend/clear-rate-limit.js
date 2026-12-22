const unifiedOtpService = require('./src/services/unifiedOtpService');

async function clearRateLimit() {
  console.log('🧹 Clearing OTP rate limits...\n');
  
  // Clear the rate limit map
  unifiedOtpService.rateLimitMap.clear();
  
  console.log('✅ Rate limit map cleared successfully');
  console.log('📧 You can now send OTP requests again');
  
  // Test email delivery
  const testEmail = 'smartxoft@gmail.com';
  console.log(`\n📧 Testing email delivery to: ${testEmail}`);
  
  const result = await unifiedOtpService.testEmailDelivery(testEmail);
  
  console.log('\n📊 Test Results:');
  console.log('================');
  console.log(`✅ Success: ${result.success}`);
  console.log(`📧 Message: ${result.message}`);
  console.log(`🚀 Real Delivery: ${result.realDelivery}`);
  console.log(`🆔 Message ID: ${result.messageId || 'N/A'}`);
  console.log(`🔧 Service: ${result.service || 'N/A'}`);
  
  if (result.success && result.realDelivery) {
    console.log('\n🎉 SUCCESS: Email delivery is working correctly!');
    console.log('📧 Check your email inbox (and spam folder) for the OTP.');
  } else if (result.success && !result.realDelivery) {
    console.log('\n⚠️  WARNING: Email service not configured properly.');
    console.log('📧 OTP was generated but not sent via email.');
    console.log('🔧 Check your EMAIL_USER and EMAIL_PASS configuration.');
  } else {
    console.log('\n❌ FAILED: Email delivery test failed.');
    console.log('🔧 Check your email configuration and try again.');
  }
  
  process.exit(0);
}

// Run the clear function
clearRateLimit().catch(error => {
  console.error('❌ Clear rate limit failed:', error.message);
  process.exit(1);
});
