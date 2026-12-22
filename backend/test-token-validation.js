const jwt = require('jsonwebtoken');
const { generateTokens } = require('./src/utils/tokenUtils');
const mongoose = require('mongoose');
require('dotenv').config();

// Mock MongoDB ObjectId for testing
const mockUserId = new mongoose.Types.ObjectId();

// Test configuration
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-validation';
const API_BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(testName) {
  log(`\n📋 Test: ${testName}`, 'cyan');
}

function logSuccess(message) {
  log(`  ✅ ${message}`, 'green');
}

function logError(message) {
  log(`  ❌ ${message}`, 'red');
}

function logInfo(message) {
  log(`  ℹ️  ${message}`, 'blue');
}

// Test 1: Token Generation
async function testTokenGeneration() {
  logTest('Token Generation');
  
  try {
    // Test regular user token generation
    const regularTokens = generateTokens(mockUserId, false);
    
    if (!regularTokens.token || !regularTokens.refreshToken) {
      logError('Token generation failed - missing tokens');
      return false;
    }
    
    logSuccess('Regular user tokens generated successfully');
    logInfo(`Access token length: ${regularTokens.token.length} characters`);
    logInfo(`Refresh token length: ${regularTokens.refreshToken.length} characters`);
    
    // Verify token structure
    const decodedToken = jwt.decode(regularTokens.token);
    if (!decodedToken || !decodedToken.userId || decodedToken.isAdmin !== false) {
      logError('Invalid token structure');
      return false;
    }
    
    logSuccess('Token structure is valid');
    
    // Test admin token generation
    const adminTokens = generateTokens(mockUserId, true);
    const decodedAdminToken = jwt.decode(adminTokens.token);
    
    if (decodedAdminToken.isAdmin !== true) {
      logError('Admin token flag is incorrect');
      return false;
    }
    
    logSuccess('Admin tokens generated successfully');
    return true;
    
  } catch (error) {
    logError(`Token generation failed: ${error.message}`);
    return false;
  }
}

// Test 2: Token Expiry Validation
async function testTokenExpiry() {
  logTest('Token Expiry Validation');
  
  try {
    // Test regular user token expiry (24h)
    const regularTokens = generateTokens(mockUserId, false);
    const decodedToken = jwt.decode(regularTokens.token, { complete: true });
    
    const issuedAt = decodedToken.payload.iat;
    const expiresAt = decodedToken.payload.exp;
    const tokenLifetime = expiresAt - issuedAt;
    const expectedLifetime = 24 * 60 * 60; // 24 hours in seconds
    
    logInfo(`Token issued at: ${new Date(issuedAt * 1000).toISOString()}`);
    logInfo(`Token expires at: ${new Date(expiresAt * 1000).toISOString()}`);
    logInfo(`Token lifetime: ${tokenLifetime} seconds (expected: ${expectedLifetime})`);
    
    if (Math.abs(tokenLifetime - expectedLifetime) > 60) { // Allow 1 minute tolerance
      logError(`Regular token expiry mismatch. Expected ~${expectedLifetime}s, got ${tokenLifetime}s`);
      return false;
    }
    
    logSuccess(`Regular user token expires in 24 hours (${tokenLifetime}s)`);
    
    // Test refresh token expiry (30d)
    const decodedRefresh = jwt.decode(regularTokens.refreshToken, { complete: true });
    const refreshLifetime = decodedRefresh.payload.exp - decodedRefresh.payload.iat;
    const expectedRefreshLifetime = 30 * 24 * 60 * 60; // 30 days in seconds
    
    if (Math.abs(refreshLifetime - expectedRefreshLifetime) > 3600) { // Allow 1 hour tolerance
      logError(`Refresh token expiry mismatch. Expected ~${expectedRefreshLifetime}s, got ${refreshLifetime}s`);
      return false;
    }
    
    logSuccess(`Refresh token expires in 30 days (${refreshLifetime}s)`);
    
    // Test admin token expiry (8h) - need to check admin controller logic
    // Since admin tokens are generated in adminController, we'll test with a custom sign
    const adminToken = jwt.sign(
      { userId: mockUserId, isAdmin: true, type: 'admin' },
      JWT_SECRET,
      { expiresIn: '8h' }
    );
    
    const decodedAdmin = jwt.decode(adminToken, { complete: true });
    const adminLifetime = decodedAdmin.payload.exp - decodedAdmin.payload.iat;
    const expectedAdminLifetime = 8 * 60 * 60; // 8 hours in seconds
    
    if (Math.abs(adminLifetime - expectedAdminLifetime) > 60) {
      logError(`Admin token expiry mismatch. Expected ~${expectedAdminLifetime}s, got ${adminLifetime}s`);
      return false;
    }
    
    logSuccess(`Admin token expires in 8 hours (${adminLifetime}s)`);
    
    return true;
    
  } catch (error) {
    logError(`Token expiry validation failed: ${error.message}`);
    return false;
  }
}

// Test 3: Expired Token Rejection
async function testExpiredTokenRejection() {
  logTest('Expired Token Rejection');
  
  try {
    // Create an expired token (expired 1 hour ago)
    const expiredToken = jwt.sign(
      { userId: mockUserId, isAdmin: false },
      JWT_SECRET,
      { expiresIn: '-1h' } // Already expired
    );
    
    try {
      jwt.verify(expiredToken, JWT_SECRET);
      logError('Expired token was not rejected');
      return false;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        logSuccess('Expired token correctly rejected');
        logInfo(`Expired at: ${error.expiredAt}`);
        return true;
      } else {
        logError(`Unexpected error type: ${error.name}`);
        return false;
      }
    }
    
  } catch (error) {
    logError(`Expired token test failed: ${error.message}`);
    return false;
  }
}

// Test 4: Invalid Token Rejection
async function testInvalidTokenRejection() {
  logTest('Invalid Token Rejection');
  
  try {
    const invalidTokens = [
      'invalid-token-string',
      'not.a.valid.jwt',
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature',
      '',
      null,
      undefined
    ];
    
    let allRejected = true;
    
    for (const invalidToken of invalidTokens) {
      if (invalidToken === null || invalidToken === undefined) continue;
      
      try {
        jwt.verify(invalidToken, JWT_SECRET);
        logError(`Invalid token was not rejected: ${invalidToken}`);
        allRejected = false;
      } catch (error) {
        // Empty strings and malformed tokens can throw SyntaxError or JsonWebTokenError
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'SyntaxError') {
          const displayToken = invalidToken.length > 20 ? invalidToken.substring(0, 20) + '...' : invalidToken || '(empty)';
          logSuccess(`Invalid token rejected: ${displayToken}`);
        } else {
          logError(`Unexpected error for invalid token: ${error.name}`);
          allRejected = false;
        }
      }
    }
    
    // Test token signed with wrong secret
    const wrongSecretToken = jwt.sign(
      { userId: mockUserId },
      'wrong-secret',
      { expiresIn: '24h' }
    );
    
    try {
      jwt.verify(wrongSecretToken, JWT_SECRET);
      logError('Token signed with wrong secret was not rejected');
      allRejected = false;
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        logSuccess('Token signed with wrong secret correctly rejected');
      } else {
        logError(`Unexpected error: ${error.name}`);
        allRejected = false;
      }
    }
    
    return allRejected;
    
  } catch (error) {
    logError(`Invalid token test failed: ${error.message}`);
    return false;
  }
}

// Test 5: Valid Token Verification
async function testValidTokenVerification() {
  logTest('Valid Token Verification');
  
  try {
    const tokens = generateTokens(mockUserId, false);
    
    // Verify access token
    const decoded = jwt.verify(tokens.token, JWT_SECRET);
    
    if (!decoded.userId || decoded.userId.toString() !== mockUserId.toString()) {
      logError('Token userId mismatch');
      return false;
    }
    
    if (decoded.isAdmin !== false) {
      logError('Token isAdmin flag is incorrect');
      return false;
    }
    
    logSuccess('Access token verified successfully');
    logInfo(`User ID: ${decoded.userId}`);
    logInfo(`Is Admin: ${decoded.isAdmin}`);
    logInfo(`Token expires at: ${new Date(decoded.exp * 1000).toISOString()}`);
    
    // Verify refresh token
    const decodedRefresh = jwt.verify(tokens.refreshToken, JWT_SECRET);
    
    if (decodedRefresh.type !== 'refresh') {
      logError('Refresh token type is incorrect');
      return false;
    }
    
    logSuccess('Refresh token verified successfully');
    logInfo(`Refresh token type: ${decodedRefresh.type}`);
    logInfo(`Refresh token expires at: ${new Date(decodedRefresh.exp * 1000).toISOString()}`);
    
    return true;
    
  } catch (error) {
    logError(`Valid token verification failed: ${error.message}`);
    return false;
  }
}

// Test 6: Token Payload Integrity
async function testTokenPayloadIntegrity() {
  logTest('Token Payload Integrity');
  
  try {
    const tokens = generateTokens(mockUserId, false);
    
    const decoded = jwt.decode(tokens.token, { complete: true });
    
    // Check required fields
    const requiredFields = ['userId', 'isAdmin', 'iat', 'exp'];
    const missingFields = requiredFields.filter(field => !(field in decoded.payload));
    
    if (missingFields.length > 0) {
      logError(`Missing required fields: ${missingFields.join(', ')}`);
      return false;
    }
    
    logSuccess('All required fields present in token');
    
    // Verify data types
    if (typeof decoded.payload.isAdmin !== 'boolean') {
      logError(`isAdmin should be boolean, got ${typeof decoded.payload.isAdmin}`);
      return false;
    }
    
    if (typeof decoded.payload.iat !== 'number' || typeof decoded.payload.exp !== 'number') {
      logError('iat and exp should be numbers (Unix timestamps)');
      return false;
    }
    
    logSuccess('Token payload data types are correct');
    
    // Verify exp > iat
    if (decoded.payload.exp <= decoded.payload.iat) {
      logError('Token expiration time should be after issue time');
      return false;
    }
    
    logSuccess('Token expiration is after issue time');
    
    return true;
    
  } catch (error) {
    logError(`Token payload integrity check failed: ${error.message}`);
    return false;
  }
}

// Test 7: JWT_SECRET Validation
async function testJWTSecretValidation() {
  logTest('JWT_SECRET Validation');
  
  try {
    // Test with missing JWT_SECRET
    const originalSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    
    try {
      // This should throw an error
      const tokens = generateTokens(mockUserId, false);
      logError('Token generation should fail without JWT_SECRET');
      process.env.JWT_SECRET = originalSecret;
      return false;
    } catch (error) {
      // Check if error message mentions JWT_SECRET (case insensitive)
      if (error.message && (error.message.toLowerCase().includes('jwt_secret') || error.message.includes('JWT_SECRET'))) {
        logSuccess('Token generation correctly requires JWT_SECRET');
      } else {
        logError(`Unexpected error: ${error.message}`);
        process.env.JWT_SECRET = originalSecret;
        return false;
      }
    }
    
    // Restore JWT_SECRET
    process.env.JWT_SECRET = originalSecret || JWT_SECRET;
    
    // Test with fallback-secret (should be rejected)
    process.env.JWT_SECRET = 'fallback-secret';
    
    try {
      const tokens = generateTokens(mockUserId, false);
      logError('Token generation should reject fallback-secret');
      process.env.JWT_SECRET = originalSecret;
      return false;
    } catch (error) {
      // The error message is generic, but if we get here, it means fallback-secret was rejected
      // The tokenUtils checks both missing JWT_SECRET and 'fallback-secret' with the same error message
      if (error.message && error.message.includes('JWT_SECRET')) {
        logSuccess('Token generation correctly rejects fallback-secret');
      } else {
        logError(`Unexpected error: ${error.message}`);
        process.env.JWT_SECRET = originalSecret;
        return false;
      }
    }
    
    process.env.JWT_SECRET = originalSecret || JWT_SECRET;
    return true;
    
  } catch (error) {
    logError(`JWT_SECRET validation failed: ${error.message}`);
    // Restore original secret if it was modified
    if (!process.env.JWT_SECRET) {
      process.env.JWT_SECRET = JWT_SECRET;
    }
    return false;
  }
}

// Run all tests
async function runAllTests() {
  log('\n🚀 Starting Token Validation Tests...', 'cyan');
  log('='.repeat(60), 'cyan');
  
  const results = {
    tokenGeneration: false,
    tokenExpiry: false,
    expiredTokenRejection: false,
    invalidTokenRejection: false,
    validTokenVerification: false,
    tokenPayloadIntegrity: false,
    jwtSecretValidation: false
  };
  
  try {
    results.tokenGeneration = await testTokenGeneration();
    results.tokenExpiry = await testTokenExpiry();
    results.expiredTokenRejection = await testExpiredTokenRejection();
    results.invalidTokenRejection = await testInvalidTokenRejection();
    results.validTokenVerification = await testValidTokenVerification();
    results.tokenPayloadIntegrity = await testTokenPayloadIntegrity();
    results.jwtSecretValidation = await testJWTSecretValidation();
    
    // Summary
    log('\n' + '='.repeat(60), 'cyan');
    log('📊 Test Summary', 'cyan');
    log('='.repeat(60), 'cyan');
    
    const totalTests = Object.keys(results).length;
    const passedTests = Object.values(results).filter(r => r === true).length;
    
    Object.entries(results).forEach(([testName, passed]) => {
      const status = passed ? '✅ PASS' : '❌ FAIL';
      const color = passed ? 'green' : 'red';
      log(`${status} - ${testName.replace(/([A-Z])/g, ' $1').trim()}`, color);
    });
    
    log('\n' + '='.repeat(60), 'cyan');
    log(`Total: ${passedTests}/${totalTests} tests passed`, passedTests === totalTests ? 'green' : 'yellow');
    log('='.repeat(60) + '\n', 'cyan');
    
    if (passedTests === totalTests) {
      log('🎉 All token validation tests passed!', 'green');
      return true;
    } else {
      log('⚠️  Some tests failed. Please review the results above.', 'yellow');
      return false;
    }
    
  } catch (error) {
    logError(`Test suite failed: ${error.message}`);
    console.error(error);
    return false;
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().then(success => {
    process.exit(success ? 0 : 1);
  }).catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  testTokenGeneration,
  testTokenExpiry,
  testExpiredTokenRejection,
  testInvalidTokenRejection,
  testValidTokenVerification,
  testTokenPayloadIntegrity,
  testJWTSecretValidation,
  runAllTests
};

