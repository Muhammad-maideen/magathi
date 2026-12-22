const mongoose = require('mongoose');
const NotificationService = require('./src/services/notificationService');
const User = require('./src/models/User');
require('dotenv').config();

async function testNotifications() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/magathi');
    console.log('✅ Connected to MongoDB');

    // Create a test user
    const testUser = new User({
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      phone: '+919876543210',
      isEmailVerified: true,
      isPhoneVerified: true,
      authProvider: 'local'
    });
    await testUser.save();
    console.log('✅ Test user created');

    // Test user registration notification
    await NotificationService.createUserRegistrationNotification(testUser);
    console.log('✅ User registration notification created');

    // Test user login notification
    const deviceInfo = {
      browser: 'Chrome',
      os: 'Windows',
      deviceType: 'desktop',
      ipAddress: '127.0.0.1'
    };
    await NotificationService.createUserLoginNotification(testUser, deviceInfo);
    console.log('✅ User login notification created');

    // Test contact enquiry notification
    const contactData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '+919876543210',
      subject: 'Test Contact Form',
      message: 'This is a test contact form submission',
      createdAt: new Date()
    };
    await NotificationService.createContactEnquiryNotification(contactData);
    console.log('✅ Contact enquiry notification created');

    // Test plan subscription notification
    const planData = {
      name: 'Test Equity Fund',
      schemeName: 'Test Equity Fund',
      category: 'Equity'
    };
    await NotificationService.createPlanSubscriptionNotification(testUser, planData);
    console.log('✅ Plan subscription notification created');

    // Get all notifications
    const notifications = await NotificationService.getAdminNotifications();
    console.log('✅ Total notifications:', notifications.total);
    console.log('✅ Unread notifications:', notifications.unreadCount);

    // Test mark as read
    if (notifications.notifications.length > 0) {
      await NotificationService.markAsRead(notifications.notifications[0]._id);
      console.log('✅ Marked first notification as read');
    }

    // Test mark all as read
    await NotificationService.markAllAsRead();
    console.log('✅ Marked all notifications as read');

    // Get notification stats
    const stats = await NotificationService.getNotificationStats();
    console.log('✅ Notification stats:', stats);

    console.log('🎉 All notification tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  }
}

// Run the test
testNotifications();
