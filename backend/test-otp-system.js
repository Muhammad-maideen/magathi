#!/usr/bin/env node

/**
 * OTP System Test Script
 * 
 * This script tests the unified OTP authentication system
 * Run with: node test-otp-system.js
 */

const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:5000';

// Test configuration
const TEST_EMAIL = 'test@example.com';
const TEST_PHONE = '+1234567890';
const TEST_OTP = '123456';

// Helper function to make API calls
async function makeRequest(endpoint, data) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();
    return { success: response.ok, status: response.status, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Test functions
async function testEmailOTP() {
  console.log('\n📧 Testing Email OTP...');
  
  // Send email OTP
  const sendResult = await makeRequest('/api/auth/send-otp', {
    identifier: TEST_EMAIL,
    type: 'email',
    purpose: 'login'
  });

  if (sendResult.success) {
    console.log('✅ Email OTP sent successfully');
    console.log('📧 Message:', sendResult.data.message);
    console.log('📧 Real Delivery:', sendResult.data.realDelivery);
    console.log('📧 Service:', sendResult.data.service);
  } else {
    console.log('❌ Email OTP failed');
    console.log('📧 Error:', sendResult.data?.message || sendResult.error);
  }

  return sendResult.success;
}

async function testPhoneOTP() {
  console.log('\n📱 Testing Phone OTP...');
  
  // Send phone OTP
  const sendResult = await makeRequest('/api/auth/send-otp', {
    identifier: TEST_PHONE,
    type: 'phone',
    purpose: 'login'
  });

  if (sendResult.success) {
    console.log('✅ Phone OTP sent successfully');
    console.log('📱 Message:', sendResult.data.message);
    console.log('📱 Real Delivery:', sendResult.data.realDelivery);
    console.log('📱 Service:', sendResult.data.service);
  } else {
    console.log('❌ Phone OTP failed');
    console.log('📱 Error:', sendResult.data?.message || sendResult.error);
  }

  return sendResult.success;
}

async function testOTPVerification(identifier, type) {
  console.log(`\n🔐 Testing OTP Verification (${type})...`);
  
  // Verify OTP
  const verifyResult = await makeRequest('/api/auth/verify-otp', {
    identifier: identifier,
    otp: TEST_OTP,
    type: type
  });

  if (verifyResult.success) {
    console.log('✅ OTP verification successful');
    console.log('🔐 Message:', verifyResult.data.message);
  } else {
    console.log('❌ OTP verification failed');
    console.log('🔐 Error:', verifyResult.data?.message || verifyResult.error);
  }

  return verifyResult.success;
}

async function testOTPStatus(identifier, type) {
  console.log(`\n📊 Testing OTP Status (${type})...`);
  
  // Get OTP status
  const statusResult = await makeRequest('/api/auth/otp-status', {
    identifier: identifier,
    type: type
  });

  if (statusResult.success) {
    console.log('✅ OTP status retrieved');
    console.log('📊 Exists:', statusResult.data.exists);
    console.log('📊 Time Left:', statusResult.data.timeLeft);
    console.log('📊 Message:', statusResult.data.message);
  } else {
    console.log('❌ OTP status failed');
    console.log('📊 Error:', statusResult.data?.message || statusResult.error);
  }

  return statusResult.success;
}

async function testRateLimiting() {
  console.log('\n🚦 Testing Rate Limiting...');
  
  // Send multiple OTPs quickly to trigger rate limiting
  const promises = [];
  for (let i = 0; i < 5; i++) {
    promises.push(makeRequest('/api/auth/send-otp', {
      identifier: TEST_EMAIL,
      type: 'email',
      purpose: 'login'
    }));
  }

  const results = await Promise.all(promises);
  const rateLimited = results.some(result => 
    result.data?.message?.includes('Too many OTP requests')
  );

  if (rateLimited) {
    console.log('✅ Rate limiting working correctly');
  } else {
    console.log('⚠️ Rate limiting may not be working');
  }

  return rateLimited;
}

// Main test function
async function runTests() {
  console.log('🧪 Starting OTP System Tests...');
  console.log('=' .repeat(50));

  // Check if server is running
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'test', type: 'email' })
    });
  } catch (error) {
    console.log('❌ Server is not running. Please start the backend server first.');
    console.log('Run: cd backend && npm start');
    process.exit(1);
  }

  const results = {
    emailOTP: false,
    phoneOTP: false,
    emailVerification: false,
    phoneVerification: false,
    emailStatus: false,
    phoneStatus: false,
    rateLimiting: false
  };

  // Run tests
  results.emailOTP = await testEmailOTP();
  results.phoneOTP = await testPhoneOTP();
  
  if (results.emailOTP) {
    results.emailVerification = await testOTPVerification(TEST_EMAIL, 'email');
    results.emailStatus = await testOTPStatus(TEST_EMAIL, 'email');
  }
  
  if (results.phoneOTP) {
    results.phoneVerification = await testOTPVerification(TEST_PHONE, 'phone');
    results.phoneStatus = await testOTPStatus(TEST_PHONE, 'phone');
  }

  results.rateLimiting = await testRateLimiting();

  // Print summary
  console.log('\n📋 Test Results Summary:');
  console.log('=' .repeat(50));
  console.log(`📧 Email OTP: ${results.emailOTP ? '✅' : '❌'}`);
  console.log(`📱 Phone OTP: ${results.phoneOTP ? '✅' : '❌'}`);
  console.log(`🔐 Email Verification: ${results.emailVerification ? '✅' : '❌'}`);
  console.log(`🔐 Phone Verification: ${results.phoneVerification ? '✅' : '❌'}`);
  console.log(`📊 Email Status: ${results.emailStatus ? '✅' : '❌'}`);
  console.log(`📊 Phone Status: ${results.phoneStatus ? '✅' : '❌'}`);
  console.log(`🚦 Rate Limiting: ${results.rateLimiting ? '✅' : '❌'}`);

  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;

  console.log(`\n🎯 Overall: ${passedTests}/${totalTests} tests passed`);

  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! OTP system is working correctly.');
  } else {
    console.log('⚠️ Some tests failed. Check the configuration and try again.');
  }
}

// Run the tests
runTests().catch(console.error);
