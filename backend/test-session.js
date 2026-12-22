const mongoose = require('mongoose');
const User = require('./src/models/User');
const Session = require('./src/models/Session');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const testSessionCreation = async () => {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
    await mongoose.connect(MONGODB_URI);

    console.log('Connected to MongoDB');

    // Find admin user
    const user = await User.findOne({ 
      email: 'admin@magathi.com',
      isAdmin: true 
    });
    
    if (!user) {
      console.log('Admin user not found');
      return;
    }

    console.log('Admin user found:', user.email);

    // Generate tokens
    const token = jwt.sign(
      { userId: user._id, isAdmin: user.isAdmin, type: 'admin' }, 
      process.env.JWT_SECRET, 
      { expiresIn: "8h" }
    );
    
    const refreshToken = jwt.sign(
      { userId: user._id, isAdmin: user.isAdmin, type: 'admin_refresh' }, 
      process.env.JWT_SECRET, 
      { expiresIn: "7d" }
    );

    console.log('Tokens generated successfully');

    // Test session creation
    const deviceInfo = {
      userAgent: 'test-agent',
      ipAddress: '127.0.0.1',
      deviceType: 'admin',
      browser: 'test',
      os: 'test'
    };

    try {
      const session = await Session.createSession(user._id, token, refreshToken, deviceInfo);
      console.log('Session created successfully:', session._id);
    } catch (sessionError) {
      console.error('Session creation error:', sessionError);
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the test
testSessionCreation();
