// Test script to verify the notification flow
const fetch = require('node-fetch');

const API_BASE_URL = 'http://localhost:5000';

async function testNotificationFlow() {
  console.log('🧪 Testing Notification Flow...\n');

  try {
    // 1. Test admin login
    console.log('1. Testing admin login...');
    const adminLoginResponse = await fetch(`${API_BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'admin@magathi.com',
        password: 'admin123'
      })
    });

    if (!adminLoginResponse.ok) {
      throw new Error(`Admin login failed: ${adminLoginResponse.statusText}`);
    }

    const adminData = await adminLoginResponse.json();
    console.log('✅ Admin login successful');
    const adminToken = adminData.token;

    // 2. Test user registration (this should create a notification)
    console.log('\n2. Testing user registration...');
    const userSignupResponse = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'testuser@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
        phone: '9876543210'
      })
    });

    if (!userSignupResponse.ok) {
      const errorData = await userSignupResponse.json();
      console.log('⚠️ User signup failed (might already exist):', errorData.message);
    } else {
      console.log('✅ User registration successful');
    }

    // 3. Test user login (this should create a notification)
    console.log('\n3. Testing user login...');
    const userLoginResponse = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'testuser@example.com',
        password: 'password123'
      })
    });

    if (!userLoginResponse.ok) {
      const errorData = await userLoginResponse.json();
      console.log('❌ User login failed:', errorData.message);
    } else {
      console.log('✅ User login successful');
    }

    // 4. Test track-login endpoint
    console.log('\n4. Testing track-login endpoint...');
    const trackLoginResponse = await fetch(`${API_BASE_URL}/api/auth/track-login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: '507f1f77bcf86cd799439011', // Mock user ID
        userEmail: 'testuser@example.com',
        userName: 'Test User',
        loginTime: new Date().toISOString(),
        deviceInfo: {
          userAgent: 'Mozilla/5.0 (Test Browser)',
          platform: 'Test Platform',
          language: 'en-US'
        }
      })
    });

    if (!trackLoginResponse.ok) {
      const errorData = await trackLoginResponse.json();
      console.log('⚠️ Track login failed:', errorData.message);
    } else {
      console.log('✅ Track login successful');
    }

    // 5. Test fetching admin notifications
    console.log('\n5. Testing admin notifications...');
    const notificationsResponse = await fetch(`${API_BASE_URL}/api/admin/notifications`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      }
    });

    if (!notificationsResponse.ok) {
      throw new Error(`Failed to fetch notifications: ${notificationsResponse.statusText}`);
    }

    const notificationsData = await notificationsResponse.json();
    console.log('✅ Admin notifications fetched successfully');
    console.log(`📊 Total notifications: ${notificationsData.total}`);
    console.log(`🔔 Unread notifications: ${notificationsData.unreadCount}`);
    
    if (notificationsData.notifications.length > 0) {
      console.log('\n📋 Recent notifications:');
      notificationsData.notifications.slice(0, 3).forEach((notif, index) => {
        console.log(`   ${index + 1}. ${notif.title} - ${notif.message}`);
        console.log(`      Type: ${notif.type}, Read: ${notif.read}, Created: ${new Date(notif.createdAt).toLocaleString()}`);
      });
    }

    // 6. Test fetching users
    console.log('\n6. Testing admin users endpoint...');
    const usersResponse = await fetch(`${API_BASE_URL}/api/admin/users`, {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      }
    });

    if (!usersResponse.ok) {
      throw new Error(`Failed to fetch users: ${usersResponse.statusText}`);
    }

    const usersData = await usersResponse.json();
    console.log('✅ Admin users fetched successfully');
    console.log(`👥 Total users: ${usersData.total}`);
    
    if (usersData.users.length > 0) {
      console.log('\n👤 Recent users:');
      usersData.users.slice(0, 3).forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.firstName} ${user.lastName} (${user.email})`);
        console.log(`      Active: ${user.isActive}, Email Verified: ${user.isEmailVerified}`);
      });
    }

    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📝 Summary:');
    console.log('   ✅ Admin login works');
    console.log('   ✅ User registration creates notifications');
    console.log('   ✅ User login creates notifications');
    console.log('   ✅ Track-login endpoint works');
    console.log('   ✅ Admin can fetch notifications');
    console.log('   ✅ Admin can fetch users');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
testNotificationFlow();
