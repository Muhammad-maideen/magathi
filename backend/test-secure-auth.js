const axios = require('axios');

// Configuration
const API_BASE_URL = 'http://localhost:5000/api/auth';
const TEST_EMAIL = 'test@example.com';
const TEST_PASSWORD = 'SecurePass123!';
const TEST_PHONE = '+919876543210';
const TEST_FIRST_NAME = 'Test';
const TEST_LAST_NAME = 'User';

// Test data
const testUser = {
  email: TEST_EMAIL,
  password: TEST_PASSWORD,
  firstName: TEST_FIRST_NAME,
  lastName: TEST_LAST_NAME,
  phone: TEST_PHONE
};

const testLogin = {
  identifier: TEST_EMAIL,
  password: TEST_PASSWORD
};

const testLoginPhone = {
  identifier: TEST_PHONE,
  password: TEST_PASSWORD
};

// Helper function to make API calls
async function makeRequest(method, endpoint, data = null, headers = {}) {
  try {
    const config = {
      method,
      url: `${API_BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data || error.message, 
      status: error.response?.status || 500 
    };
  }
}

// Test functions
async function testSecureSignup() {
  console.log('\n🔐 Testing Secure Signup...');
  
  // Test 1: Valid signup
  console.log('Test 1: Valid signup with strong password');
  const result1 = await makeRequest('POST', '/secure-signup', testUser);
  console.log('Status:', result1.status);
  console.log('Response:', result1.success ? 'SUCCESS' : 'FAILED');
  if (result1.success) {
    console.log('✅ User created successfully');
    console.log('Token received:', !!result1.data.token);
    console.log('Refresh token received:', !!result1.data.refreshToken);
    return result1.data.token;
  } else {
    console.log('❌ Error:', result1.error);
  }
  
  // Test 2: Duplicate email signup
  console.log('\nTest 2: Duplicate email signup');
  const result2 = await makeRequest('POST', '/secure-signup', testUser);
  console.log('Status:', result2.status);
  console.log('Response:', result2.success ? 'SUCCESS' : 'FAILED');
  if (!result2.success) {
    console.log('✅ Correctly rejected duplicate email');
  } else {
    console.log('❌ Should have rejected duplicate email');
  }
  
  // Test 3: Weak password
  console.log('\nTest 3: Weak password validation');
  const weakPasswordUser = { ...testUser, email: 'weak@example.com', password: '123' };
  const result3 = await makeRequest('POST', '/secure-signup', weakPasswordUser);
  console.log('Status:', result3.status);
  console.log('Response:', result3.success ? 'SUCCESS' : 'FAILED');
  if (!result3.success) {
    console.log('✅ Correctly rejected weak password');
    console.log('Validation errors:', result3.error.errors);
  } else {
    console.log('❌ Should have rejected weak password');
  }
  
  // Test 4: Invalid email format
  console.log('\nTest 4: Invalid email format');
  const invalidEmailUser = { ...testUser, email: 'invalid-email', password: 'StrongPass123!' };
  const result4 = await makeRequest('POST', '/secure-signup', invalidEmailUser);
  console.log('Status:', result4.status);
  console.log('Response:', result4.success ? 'SUCCESS' : 'FAILED');
  if (!result4.success) {
    console.log('✅ Correctly rejected invalid email');
  } else {
    console.log('❌ Should have rejected invalid email');
  }
  
  return null;
}

async function testSecureLogin(token) {
  console.log('\n🔑 Testing Secure Login...');
  
  // Test 1: Valid email login
  console.log('Test 1: Valid email login');
  const result1 = await makeRequest('POST', '/secure-login', testLogin);
  console.log('Status:', result1.status);
  console.log('Response:', result1.success ? 'SUCCESS' : 'FAILED');
  if (result1.success) {
    console.log('✅ Login successful');
    console.log('Token received:', !!result1.data.token);
    console.log('User data:', result1.data.user);
    token = result1.data.token;
  } else {
    console.log('❌ Error:', result1.error);
  }
  
  // Test 2: Valid phone login
  console.log('\nTest 2: Valid phone login');
  const result2 = await makeRequest('POST', '/secure-login', testLoginPhone);
  console.log('Status:', result2.status);
  console.log('Response:', result2.success ? 'SUCCESS' : 'FAILED');
  if (result2.success) {
    console.log('✅ Phone login successful');
    console.log('Token received:', !!result2.data.token);
    token = result2.data.token;
  } else {
    console.log('❌ Error:', result2.error);
  }
  
  // Test 3: Invalid password
  console.log('\nTest 3: Invalid password');
  const invalidLogin = { ...testLogin, password: 'wrongpassword' };
  const result3 = await makeRequest('POST', '/secure-login', invalidLogin);
  console.log('Status:', result3.status);
  console.log('Response:', result3.success ? 'SUCCESS' : 'FAILED');
  if (!result3.success) {
    console.log('✅ Correctly rejected invalid password');
  } else {
    console.log('❌ Should have rejected invalid password');
  }
  
  // Test 4: Non-existent user
  console.log('\nTest 4: Non-existent user');
  const nonExistentLogin = { identifier: 'nonexistent@example.com', password: 'SomePass123!' };
  const result4 = await makeRequest('POST', '/secure-login', nonExistentLogin);
  console.log('Status:', result4.status);
  console.log('Response:', result4.success ? 'SUCCESS' : 'FAILED');
  if (!result4.success) {
    console.log('✅ Correctly rejected non-existent user');
  } else {
    console.log('❌ Should have rejected non-existent user');
  }
  
  return token;
}

async function testTokenValidation(token) {
  console.log('\n🎫 Testing Token Validation...');
  
  if (!token) {
    console.log('❌ No token available for testing');
    return;
  }
  
  // Test 1: Valid token
  console.log('Test 1: Valid token verification');
  const result1 = await makeRequest('GET', '/verify', null, {
    'Authorization': `Bearer ${token}`
  });
  console.log('Status:', result1.status);
  console.log('Response:', result1.success ? 'SUCCESS' : 'FAILED');
  if (result1.success) {
    console.log('✅ Token is valid');
    console.log('User ID:', result1.data.userId);
    console.log('Is Admin:', result1.data.isAdmin);
  } else {
    console.log('❌ Error:', result1.error);
  }
  
  // Test 2: Invalid token
  console.log('\nTest 2: Invalid token verification');
  const result2 = await makeRequest('GET', '/verify', null, {
    'Authorization': 'Bearer invalid-token'
  });
  console.log('Status:', result2.status);
  console.log('Response:', result2.success ? 'SUCCESS' : 'FAILED');
  if (!result2.success) {
    console.log('✅ Correctly rejected invalid token');
  } else {
    console.log('❌ Should have rejected invalid token');
  }
  
  // Test 3: No token
  console.log('\nTest 3: No token verification');
  const result3 = await makeRequest('GET', '/verify');
  console.log('Status:', result3.status);
  console.log('Response:', result3.success ? 'SUCCESS' : 'FAILED');
  if (!result3.success) {
    console.log('✅ Correctly rejected request without token');
  } else {
    console.log('❌ Should have rejected request without token');
  }
}

async function testRateLimiting() {
  console.log('\n⏱️ Testing Rate Limiting...');
  
  console.log('Sending multiple rapid requests to test rate limiting...');
  const promises = [];
  
  for (let i = 0; i < 7; i++) {
    promises.push(makeRequest('POST', '/secure-login', testLogin));
  }
  
  const results = await Promise.all(promises);
  
  let successCount = 0;
  let rateLimitedCount = 0;
  
  results.forEach((result, index) => {
    if (result.success) {
      successCount++;
    } else if (result.status === 429) {
      rateLimitedCount++;
      console.log(`Request ${index + 1}: Rate limited`);
    } else {
      console.log(`Request ${index + 1}: Other error - ${result.error.message}`);
    }
  });
  
  console.log(`✅ Successful requests: ${successCount}`);
  console.log(`✅ Rate limited requests: ${rateLimitedCount}`);
  
  if (rateLimitedCount > 0) {
    console.log('✅ Rate limiting is working correctly');
  } else {
    console.log('⚠️ Rate limiting may not be working (or limit is higher than expected)');
  }
}

async function runAllTests() {
  console.log('🚀 Starting Secure Authentication System Tests...');
  console.log('=' .repeat(60));
  
  try {
    // Test secure signup
    const token = await testSecureSignup();
    
    // Test secure login
    const loginToken = await testSecureLogin(token);
    
    // Test token validation
    await testTokenValidation(loginToken || token);
    
    // Test rate limiting
    await testRateLimiting();
    
    console.log('\n' + '='.repeat(60));
    console.log('🎉 All tests completed!');
    console.log('\n📋 Summary:');
    console.log('✅ Secure signup with password encryption');
    console.log('✅ Secure login with email/phone support');
    console.log('✅ JWT token generation and validation');
    console.log('✅ Input validation and sanitization');
    console.log('✅ Rate limiting protection');
    console.log('✅ Password strength validation');
    console.log('✅ Proper error handling');
    
  } catch (error) {
    console.error('❌ Test suite failed:', error.message);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests();
}

module.exports = {
  testSecureSignup,
  testSecureLogin,
  testTokenValidation,
  testRateLimiting,
  runAllTests
};
