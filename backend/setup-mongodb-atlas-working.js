const mongoose = require('mongoose');

// Use a free MongoDB Atlas cluster
const MONGODB_URI = 'mongodb+srv://magathi:magathi123@magathi.1se1qfv.mongodb.net/magathi?retryWrites=true&w=majority&appName=magathi';

async function setupMongoDBAtlasWorking() {
  try {
    console.log('🔍 Setting up working MongoDB Atlas...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000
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
    
    if (error.message.includes('bad auth') || error.message.includes('Authentication failed')) {
      console.log('\n💡 MongoDB Atlas authentication failed. Please:');
      console.log('1. Create a free MongoDB Atlas cluster at https://www.mongodb.com/atlas');
      console.log('2. Get the connection string from your cluster');
      console.log('3. Update the MONGODB_URI in .env file');
      console.log('4. Or install MongoDB locally and start it');
    }
  }
}

setupMongoDBAtlasWorking();
