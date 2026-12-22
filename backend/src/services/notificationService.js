const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { ensureDBConnection } = require('../utils/dbUtils');

class NotificationService {
  // Create a notification
  static async createNotification(notificationData) {
    try {
      const notification = new Notification({
        type: notificationData.type,
        title: notificationData.title,
        message: notificationData.message,
        userId: notificationData.userId || null,
        data: notificationData.data || {},
        priority: notificationData.priority || 'medium',
        read: false
      });

      await notification.save();
      console.log(`✅ Notification created: ${notificationData.type} - ${notificationData.title}`);
      return notification;
    } catch (error) {
      console.error('❌ Error creating notification:', error);
      throw error;
    }
  }

  // Create user registration notification
  static async createUserRegistrationNotification(user) {
    try {
      const notificationData = {
        type: 'user_registration',
        title: 'New User Registration',
        message: `${user.firstName} ${user.lastName} (${user.email}) has registered on the platform`,
        userId: user._id,
        data: {
          userEmail: user.email,
          userName: `${user.firstName} ${user.lastName}`,
          registrationDate: user.createdAt,
          verificationStatus: {
            email: user.isEmailVerified,
            phone: user.isPhoneVerified
          }
        },
        priority: 'medium'
      };

      return await this.createNotification(notificationData);
    } catch (error) {
      console.error('❌ Error creating user registration notification:', error);
      throw error;
    }
  }

  // Create user login notification
  static async createUserLoginNotification(user, deviceInfo = {}) {
    try {
      const notificationData = {
        type: 'user_login',
        title: 'User Login',
        message: `${user.firstName} ${user.lastName} logged in from ${deviceInfo.browser || 'Unknown Browser'}`,
        userId: user._id,
        data: {
          userEmail: user.email,
          userName: `${user.firstName} ${user.lastName}`,
          loginTime: new Date(),
          deviceInfo: deviceInfo,
          loginCount: user.loginCount || 0
        },
        priority: 'low'
      };

      return await this.createNotification(notificationData);
    } catch (error) {
      console.error('❌ Error creating user login notification:', error);
      throw error;
    }
  }

  // Create plan subscription notification
  static async createPlanSubscriptionNotification(user, plan) {
    try {
      const notificationData = {
        type: 'plan_subscription',
        title: 'New Plan Subscription',
        message: `${user.firstName} ${user.lastName} subscribed to ${plan.name || plan.schemeName}`,
        userId: user._id,
        data: {
          userEmail: user.email,
          userName: `${user.firstName} ${user.lastName}`,
          planName: plan.name || plan.schemeName,
          planCategory: plan.category,
          subscriptionDate: new Date()
        },
        priority: 'medium'
      };

      return await this.createNotification(notificationData);
    } catch (error) {
      console.error('❌ Error creating plan subscription notification:', error);
      throw error;
    }
  }

  // Create contact enquiry notification
  static async createContactEnquiryNotification(contact) {
    try {
      const notificationData = {
        type: 'contact_enquiry',
        title: 'New Contact Enquiry',
        message: `${contact.firstName} ${contact.lastName} submitted a contact form: ${contact.subject}`,
        data: {
          contactEmail: contact.email,
          contactName: `${contact.firstName} ${contact.lastName}`,
          contactPhone: contact.phone,
          subject: contact.subject,
          message: contact.message,
          enquiryDate: contact.createdAt
        },
        priority: 'medium'
      };

      return await this.createNotification(notificationData);
    } catch (error) {
      console.error('❌ Error creating contact enquiry notification:', error);
      throw error;
    }
  }

  // Create blog published notification
  static async createBlogPublishedNotification(blog) {
    try {
      const notificationData = {
        type: 'blog_published',
        title: 'New Blog Published',
        message: `New blog post "${blog.title}" has been published`,
        data: {
          blogTitle: blog.title,
          blogAuthor: blog.author,
          blogCategory: blog.category,
          publishDate: blog.publishedAt || new Date(),
          blogSlug: blog.slug
        },
        priority: 'low'
      };

      return await this.createNotification(notificationData);
    } catch (error) {
      console.error('❌ Error creating blog published notification:', error);
      throw error;
    }
  }

  // Get all notifications for admin
  static async getAdminNotifications(options = {}) {
    try {
      // Check database connection first
      await ensureDBConnection();

      const { page = 1, limit = 20, unreadOnly = false } = options;
      const query = unreadOnly ? { read: false } : {};

      let notifications, total, unreadCount;
      
      try {
        notifications = await Promise.race([
          Notification.find(query)
            .populate('userId', 'firstName lastName email')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .maxTimeMS(30000),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Notification query timeout')), 30000)
          )
        ]);

        total = await Promise.race([
          Notification.countDocuments(query).maxTimeMS(30000),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Count query timeout')), 30000)
          )
        ]);

        unreadCount = await Promise.race([
          Notification.countDocuments({ read: false }).maxTimeMS(30000),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Unread count query timeout')), 30000)
          )
        ]);
      } catch (queryError) {
        // Check if it's a MongoDB connection error
        if (queryError.name === 'MongooseServerSelectionError' || 
            queryError.name === 'MongoNetworkError' ||
            queryError.message.includes('connection') ||
            queryError.message.includes('timeout') ||
            queryError.message.includes('not connected') ||
            queryError.message.includes('Database connection')) {
          console.error('❌ Database connection error in notifications:', queryError.message);
          throw new Error('Database connection unavailable');
        }
        throw queryError; // Re-throw other errors
      }

      return {
        notifications,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total,
        unreadCount
      };
    } catch (error) {
      console.error('❌ Error fetching admin notifications:', error);
      throw error;
    }
  }

  // Mark notification as read
  static async markAsRead(notificationId) {
    try {
      const notification = await Notification.findById(notificationId);
      if (!notification) {
        throw new Error('Notification not found');
      }

      notification.read = true;
      notification.readAt = new Date();
      await notification.save();

      return notification;
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      throw error;
    }
  }

  // Mark all notifications as read
  static async markAllAsRead() {
    try {
      const result = await Notification.updateMany(
        { read: false },
        { read: true, readAt: new Date() }
      );

      return result;
    } catch (error) {
      console.error('❌ Error marking all notifications as read:', error);
      throw error;
    }
  }

  // Get notification statistics
  static async getNotificationStats() {
    try {
      const total = await Notification.countDocuments();
      const unread = await Notification.countDocuments({ read: false });
      const today = await Notification.countDocuments({
        createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
      });
      const thisWeek = await Notification.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      });

      return {
        total,
        unread,
        today,
        thisWeek
      };
    } catch (error) {
      console.error('❌ Error getting notification stats:', error);
      throw error;
    }
  }
}

module.exports = NotificationService;
