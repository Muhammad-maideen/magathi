const mongoose = require('mongoose');
const User = require('./src/models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const testAdminLogin = async () => {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
    await mongoose.connect(MONGODB_URI);

    console.log('Connected to MongoDB');

    // Find admin user
    const user = await User.findOne({ 
      email: 'admin@magathi.com',
      isAdmin: true 
    }).select('+password');
    
    if (!user) {
      console.log('Admin user not found');
      return;
    }

    console.log('Admin user found:', user.email);
    console.log('Has password:', user.hasPassword());
    console.log('Is active:', user.isActive);

    // Test password comparison
    const isMatch = await user.comparePassword('Admin123!');
    console.log('Password match:', isMatch);

    if (isMatch) {
      // Test token generation
      try {
        const token = jwt.sign(
          { userId: user._id, isAdmin: user.isAdmin, type: 'admin' }, 
          process.env.JWT_SECRET, 
          { expiresIn: "8h" }
        );
        console.log('Token generated successfully');
        console.log('Token length:', token.length);
      } catch (tokenError) {
        console.error('Token generation error:', tokenError);
      }
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the test
testAdminLogin();
