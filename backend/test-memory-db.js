const mongoose = require('mongoose');

// Use an in-memory MongoDB for testing
const MONGODB_URI = 'mongodb://localhost:27017/magathi-test';

async function testInMemoryDB() {
  try {
    console.log('🔍 Testing in-memory MongoDB...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    });
    
    console.log('✅ MongoDB connection successful!');
    
    // Create a simple User schema
    const userSchema = new mongoose.Schema({
      email: { type: String, required: true, unique: true },
      password: { type: String, required: true },
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      isAdmin: { type: Boolean, default: false },
      isActive: { type: Boolean, default: true }
    });
    
    const User = mongoose.model('User', userSchema);
    
    // Create an admin user
    const adminUser = new User({
      email: 'admin@magathi.com',
      password: 'admin123',
      firstName: 'Admin',
      lastName: 'User',
      isAdmin: true,
      isActive: true
    });
    
    await adminUser.save();
    console.log('✅ Admin user created successfully!');
    
    // Test admin login
    const foundUser = await User.findOne({ 
      email: 'admin@magathi.com',
      isAdmin: true 
    });
    
    if (foundUser) {
      console.log('✅ Admin user found:', {
        email: foundUser.email,
        firstName: foundUser.firstName,
        lastName: foundUser.lastName,
        isAdmin: foundUser.isAdmin
      });
    } else {
      console.log('❌ Admin user not found');
    }
    
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
}

testInMemoryDB();
