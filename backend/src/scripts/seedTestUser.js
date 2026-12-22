const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

const seedTestUser = async () => {
  try {
    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Check if test user already exists
    const existingUser = await User.findById('68f2618a8034ce0abbbbf996');
    if (existingUser) {
      console.log('Test user already exists');
      console.log('Email:', existingUser.email);
      console.log('Name:', existingUser.firstName, existingUser.lastName);
      return;
    }

    // Create test user with specific ID
    const testUser = new User({
      _id: '68f2618a8034ce0abbbbf996',
      email: 'test@magathi.com',
      password: 'test123',
      firstName: 'Test',
      lastName: 'User',
      phone: '+919876543210',
      isEmailVerified: true,
      isPhoneVerified: true,
      isAdmin: false,
      isActive: true
    });

    await testUser.save();
    console.log('Test user created successfully');
    console.log('ID: 68f2618a8034ce0abbbbf996');
    console.log('Email: test@magathi.com');
    console.log('Password: test123');

  } catch (error) {
    console.error('Error seeding test user:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
};

// Run the seed function
seedTestUser();
