const mongoose = require('mongoose');

// Use a local MongoDB instance
const MONGODB_URI = 'mongodb://localhost:27017/magathi';

async function setupLocalMongoDB() {
  try {
    console.log('🔍 Setting up local MongoDB...');
    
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
    
    // Check if admin user exists
    let adminUser = await User.findOne({ 
      email: 'admin@magathi.com',
      isAdmin: true 
    });
    
    if (!adminUser) {
      // Create an admin user
      adminUser = new User({
        email: 'admin@magathi.com',
        password: 'admin123',
        firstName: 'Admin',
        lastName: 'User',
        isAdmin: true,
        isActive: true
      });
      
      await adminUser.save();
      console.log('✅ Admin user created successfully!');
    } else {
      console.log('✅ Admin user already exists!');
    }
    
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
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 MongoDB is not running locally. Please:');
      console.log('1. Install MongoDB Community Server from https://www.mongodb.com/try/download/community');
      console.log('2. Start MongoDB service: mongod');
      console.log('3. Or use a free MongoDB Atlas cluster');
    }
  }
}

setupLocalMongoDB();
