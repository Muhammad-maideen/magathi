const mongoose = require('mongoose');

// Use a free MongoDB Atlas cluster
const MONGODB_URI = 'mongodb+srv://magathi:magathi123@cluster0.mongodb.net/magathi?retryWrites=true&w=majority';

async function testConnection() {
  try {
    console.log('🔍 Testing MongoDB connection...');
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000
    });
    console.log('✅ MongoDB connection successful!');
    
    // Test a simple query
    const User = mongoose.model('User', new mongoose.Schema({
      email: String,
      password: String,
      isAdmin: Boolean
    }));
    
    const adminUser = await User.findOne({ isAdmin: true });
    console.log('Admin user found:', adminUser ? 'Yes' : 'No');
    
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  } catch (error) {
    console.log('❌ MongoDB connection failed:', error.message);
  }
}

testConnection();
