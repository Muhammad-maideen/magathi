const fetch = require('node-fetch');

async function testOTPAPI() {
  console.log('🧪 Testing OTP API...\n');
  
  const baseURL = 'http://localhost:5000';
  const testEmail = 'smartxoft@gmail.com';
  
  try {
    // Test 1: Send OTP
    console.log('📤 Step 1: Sending OTP...');
    const sendResponse = await fetch(`${baseURL}/api/auth/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        identifier: testEmail,
        type: 'email',
        purpose: 'login'
      })
    });
    
    const sendResult = await sendResponse.json();
    console.log('📊 Send OTP Response:');
    console.log(`   Status: ${sendResponse.status}`);
    console.log(`   Success: ${sendResult.success}`);
    console.log(`   Message: ${sendResult.message}`);
    console.log(`   Real Delivery: ${sendResult.realDelivery || 'N/A'}`);
    console.log(`   Service: ${sendResult.service || 'N/A'}`);
    
    if (sendResult.success) {
      console.log('\n✅ OTP sent successfully!');
      
      // Test 2: Verify OTP (using console OTP if available)
      if (sendResult.consoleOTP) {
        console.log(`\n🔑 Console OTP: ${sendResult.consoleOTP}`);
        console.log('📤 Step 2: Verifying OTP...');
        
        const verifyResponse = await fetch(`${baseURL}/api/auth/verify-otp`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            identifier: testEmail,
            otp: sendResult.consoleOTP,
            type: 'email'
          })
        });
        
        const verifyResult = await verifyResponse.json();
        console.log('📊 Verify OTP Response:');
        console.log(`   Status: ${verifyResponse.status}`);
        console.log(`   Success: ${verifyResult.success}`);
        console.log(`   Message: ${verifyResult.message}`);
        
        if (verifyResult.success) {
          console.log('\n🎉 SUCCESS: Complete OTP flow working!');
          console.log('✅ OTP sent and verified successfully');
        } else {
          console.log('\n❌ OTP verification failed');
        }
      } else {
        console.log('\n⚠️  No console OTP available for verification test');
      }
      
    } else {
      console.log('\n❌ OTP send failed');
      if (sendResult.message && sendResult.message.includes('rate limit')) {
        console.log('🔓 Rate limit issue - this should be bypassed in development');
      }
    }
    
  } catch (error) {
    console.error('❌ API test failed:', error.message);
  }
  
  // Test 3: Check service status
  console.log('\n📊 Step 3: Checking service status...');
  try {
    const statusResponse = await fetch(`${baseURL}/api/auth/service-status`);
    const statusResult = await statusResponse.json();
    console.log('📊 Service Status:');
    console.log(`   Email: ${statusResult.email?.configured ? '✅' : '❌'} ${statusResult.email?.service || 'N/A'}`);
    console.log(`   SMS: ${statusResult.sms?.configured ? '✅' : '❌'} ${statusResult.sms?.service || 'N/A'}`);
  } catch (error) {
    console.log('⚠️  Could not check service status:', error.message);
  }
  
  console.log('\n🏁 Test completed');
}

// Run the test
testOTPAPI().catch(error => {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
});
