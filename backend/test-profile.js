const mongoose = require('mongoose');
const User = require('./src/models/User');
require('dotenv').config();

const testProfile = async () => {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Check if test user exists
    const user = await User.findById('68f2618a8034ce0abbbbf996');
    if (user) {
      console.log('✅ Test user found:');
      console.log('ID:', user._id);
      console.log('Email:', user.email);
      console.log('Name:', user.firstName, user.lastName);
      console.log('Is Active:', user.isActive);
    } else {
      console.log('❌ Test user not found');
    }

    // Test the profile endpoint
    const axios = require('axios');
    try {
      const response = await axios.get('http://localhost:5000/api/profile/me', {
        headers: {
          'Authorization': 'Bearer mock-admin-token'
        }
      });
      console.log('✅ Profile endpoint response:', response.data);
    } catch (error) {
      console.log('❌ Profile endpoint error:', error.response?.data || error.message);
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the test
testProfile();
