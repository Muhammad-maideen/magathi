/**
 * Quick MongoDB Connection Test
 * Run this to verify MongoDB is connected successfully right now
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ ERROR: MONGODB_URI not found in .env file');
  process.exit(1);
}

console.log('🔍 Testing MongoDB Connection...');
console.log('📍 URI:', MONGODB_URI.replace(/\/\/.*@/, '//***:***@'));

async function testConnection() {
  try {
    // Connect with the same options as the server
    await mongoose.connect(MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      retryReads: true,
      connectTimeoutMS: 30000,
      bufferCommands: false,
      maxIdleTimeMS: 30000,
      heartbeatFrequencyMS: 10000
    });

    console.log('✅ MongoDB Connection: SUCCESS');
    console.log('📊 Connection State:', mongoose.connection.readyState === 1 ? 'Connected (1)' : 'Not Connected');
    
    // Test database ping
    await mongoose.connection.db.admin().ping();
    console.log('✅ Database Ping: SUCCESS');
    
    // Get database info
    const dbName = mongoose.connection.db.databaseName;
    console.log('📁 Database Name:', dbName || 'Not specified in URI');
    
    // Test a simple query
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('📚 Collections Found:', collections.length);
    if (collections.length > 0) {
      console.log('   Collections:', collections.map(c => c.name).join(', '));
    }
    
    // Close connection
    await mongoose.disconnect();
    console.log('✅ Connection closed successfully');
    console.log('\n🎉 MongoDB is working correctly!');
    
  } catch (error) {
    console.error('❌ MongoDB Connection: FAILED');
    console.error('Error:', error.message);
    console.error('\n💡 Troubleshooting:');
    console.error('   1. Check your internet connection');
    console.error('   2. Verify MongoDB Atlas cluster is running');
    console.error('   3. Check if your IP is whitelisted in MongoDB Atlas');
    console.error('   4. Verify the connection string is correct');
    console.error('   5. Check username/password are correct');
    process.exit(1);
  }
}

testConnection();

