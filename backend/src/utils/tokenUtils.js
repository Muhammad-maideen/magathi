const jwt = require('jsonwebtoken');

const generateTokens = (userId, isAdmin = false) => {
  // Use fallback secret for development
  const secret = process.env.JWT_SECRET || 'fallback-secret-for-development';
  
  // Only enforce strong secret in production
  if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'fallback-secret')) {
    throw new Error('JWT_SECRET environment variable must be set with a strong secret for production');
  }
  
  const token = jwt.sign(
    { userId, isAdmin },
    secret,
    { expiresIn: '24h' }
  );
  
  const refreshToken = jwt.sign(
    { userId, isAdmin, type: 'refresh' },
    secret,
    { expiresIn: '30d' }
  );
  
  return { token, refreshToken };
};

module.exports = { generateTokens };
