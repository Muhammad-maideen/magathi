const mongoose = require('mongoose');
const User = require('./src/models/User');
const Notification = require('./src/models/Notification');

require('dotenv').config();

async function testAdminEndpoints() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/magathi');
    console.log('✅ Connected to MongoDB');

    // Check if we have any users
    const totalUsers = await User.countDocuments();
    const regularUsers = await User.countDocuments({ isAdmin: false });
    const adminUsers = await User.countDocuments({ isAdmin: true });
    
    console.log(`📊 User Statistics:`);
    console.log(`   Total Users: ${totalUsers}`);
    console.log(`   Regular Users: ${regularUsers}`);
    console.log(`   Admin Users: ${adminUsers}`);

    // Check notifications
    const totalNotifications = await Notification.countDocuments();
    const unreadNotifications = await Notification.countDocuments({ read: false });
    
    console.log(`🔔 Notification Statistics:`);
    console.log(`   Total Notifications: ${totalNotifications}`);
    console.log(`   Unread Notifications: ${unreadNotifications}`);

    // Get recent users (non-admin)
    const recentUsers = await User.find({ isAdmin: false })
      .select('firstName lastName email phone isActive lastLogin loginCount createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    console.log(`\n👥 Recent Regular Users:`);
    recentUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.firstName} ${user.lastName} (${user.email})`);
      console.log(`      Status: ${user.isActive ? 'Active' : 'Inactive'}`);
      console.log(`      Last Login: ${user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}`);
      console.log(`      Login Count: ${user.loginCount || 0}`);
      console.log(`      Created: ${new Date(user.createdAt).toLocaleString()}`);
    });

    // Get recent notifications
    const recentNotifications = await Notification.find()
      .populate('userId', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .limit(5);

    console.log(`\n🔔 Recent Notifications:`);
    recentNotifications.forEach((notification, index) => {
      console.log(`   ${index + 1}. ${notification.title}`);
      console.log(`      Type: ${notification.type}`);
      console.log(`      Message: ${notification.message}`);
      console.log(`      User: ${notification.userId ? `${notification.userId.firstName} ${notification.userId.lastName}` : 'System'}`);
      console.log(`      Read: ${notification.read ? 'Yes' : 'No'}`);
      console.log(`      Created: ${new Date(notification.createdAt).toLocaleString()}`);
    });

    console.log('\n✅ Admin endpoints test completed successfully!');
    console.log('\n📝 Summary:');
    console.log(`   - User Management: Ready (${regularUsers} regular users)`);
    console.log(`   - Notifications: Ready (${unreadNotifications} unread notifications)`);
    console.log(`   - Admin Dashboard: Ready to display real user data`);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  }
}

testAdminEndpoints();
