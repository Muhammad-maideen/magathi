const mongoose = require('mongoose');
const UserContact = require('../models/UserContact');
const NotificationService = require('../services/notificationService');
const nodemailer = require('nodemailer');

// Helper function to ensure database connection with timeout
async function ensureDBConnection() {
  if (mongoose.connection.readyState !== 1) {
    console.log("🔄 Database not connected, attempting to reconnect...");
    try {
      const atlasURI = process.env.MONGODB_URI || "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
      await Promise.race([
        mongoose.connect(atlasURI, {
          maxPoolSize: 10,
          serverSelectionTimeoutMS: 5000,
          socketTimeoutMS: 10000,
          retryWrites: true,
          retryReads: true,
          connectTimeoutMS: 5000,
          bufferCommands: true
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Database connection timeout')), 5000)
        )
      ]);
      console.log("✅ Database reconnected successfully");
    } catch (error) {
      console.error("❌ Failed to reconnect to database:", error.message);
      throw new Error("Database connection failed");
    }
  }
}
// End of removed old function

// Create contact form submission
const submitContactForm = async (req, res) => {
  try {
    await ensureDBConnection();
    const { firstName, lastName, email, phone, subject, message } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !phone || !subject) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled'
      });
    }

    // Create new contact entry
    const contactData = new UserContact({
      firstName,
      lastName,
      email,
      phone,
      subject,
      message: message || ''
    });

    const savedContact = await contactData.save();

    // Create notification for contact enquiry
    try {
      await NotificationService.createContactEnquiryNotification(savedContact);
      console.log('✅ Contact enquiry notification created');
    } catch (notificationError) {
      console.error('❌ Error creating contact enquiry notification:', notificationError);
      // Don't fail the request if notification creation fails
    }

    // Send email notification to admin
    try {
      await sendContactEmailNotification(savedContact);
    } catch (emailError) {
      console.error('Email notification failed:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      success: true,
      message: 'Contact form submitted successfully! We will get back to you soon.',
      data: {
        id: savedContact._id,
        submittedAt: savedContact.createdAt
      }
    });

  } catch (error) {
    console.error('Contact form submission error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.'
    });
  }
};

// Get all contact submissions (admin only)
const getAllContacts = async (req, res) => {
  try {
    // Check if database is connected first
    if (mongoose.connection.readyState !== 1) {
      // Return empty data if database is not connected
      return res.json({
        success: true,
        data: {
          contacts: [],
          pagination: {
            currentPage: 1,
            totalPages: 0,
            totalContacts: 0,
            hasNext: false,
            hasPrev: false
          }
        }
      });
    }

    const { page = 1, limit = 10, status = 'all' } = req.query;
    const skip = (page - 1) * limit;

    let filter = {};
    if (status !== 'all') {
      filter.status = status;
    }

    // Add timeout to database queries
    let contacts, total;
    try {
      contacts = await Promise.race([
        UserContact.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit))
          .maxTimeMS(30000),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Query timeout')), 30000)
        )
      ]);

      total = await Promise.race([
        UserContact.countDocuments(filter).maxTimeMS(30000),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Count timeout')), 30000)
        )
      ]);
    } catch (queryError) {
      // Check if it's a MongoDB connection error
      if (queryError.name === 'MongooseServerSelectionError' || 
          queryError.name === 'MongoNetworkError' ||
          queryError.message.includes('connection') ||
          queryError.message.includes('timeout') ||
          queryError.message.includes('not connected')) {
        console.warn('Get contacts database error, returning empty data:', queryError.message);
        return res.json({
          success: true,
          data: {
            contacts: [],
            pagination: {
              currentPage: 1,
              totalPages: 0,
              totalContacts: 0,
              hasNext: false,
              hasPrev: false
            }
          }
        });
      }
      throw queryError; // Re-throw if not a connection error
    }

    res.json({
      success: true,
      data: {
        contacts,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalContacts: total,
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    // If timeout or connection error, return empty data instead of 500
    if (error.name === 'MongooseServerSelectionError' || 
        error.name === 'MongoNetworkError' ||
        error.message.includes('timeout') || 
        error.message.includes('Database connection') ||
        error.message.includes('Query timeout') ||
        error.message.includes('Count timeout') ||
        error.message.includes('connection') ||
        error.message.includes('not connected')) {
      console.warn('Get contacts database error, returning empty data:', error.message);
      return res.json({
        success: true,
        data: {
          contacts: [],
          pagination: {
            currentPage: 1,
            totalPages: 0,
            totalContacts: 0,
            hasNext: false,
            hasPrev: false
          }
        }
      });
    }
    
    console.error('Get contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contacts'
    });
  }
};

// Update contact status (admin only)
const updateContactStatus = async (req, res) => {
  try {
    await ensureDBConnection();
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const contact = await UserContact.findByIdAndUpdate(
      id,
      { 
        status: status || 'in_progress',
        adminNotes: adminNotes || '',
        updatedAt: Date.now()
      },
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    res.json({
      success: true,
      message: 'Contact status updated successfully',
      data: contact
    });

  } catch (error) {
    console.error('Update contact status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update contact status'
    });
  }
};

// Delete contact (admin only)
const deleteContact = async (req, res) => {
  try {
    await ensureDBConnection();
    const { id } = req.params;

    const contact = await UserContact.findByIdAndDelete(id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    res.json({
      success: true,
      message: 'Contact deleted successfully',
      data: {
        id: contact._id,
        deletedAt: new Date()
      }
    });

  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete contact'
    });
  }
};

// Send email notification to admin
const sendContactEmailNotification = async (contactData) => {
  try {
    // Create transporter (you may need to configure this based on your email setup)
    const transporter = nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER || 'smartxoft@gmail.com',
        pass: process.env.EMAIL_PASS
      }
    });

    const mailOptions = {
      from: process.env.EMAIL_USER || 'smartxoft@gmail.com',
      to: 'smartxoft@gmail.com', // Admin email
      subject: `New Contact Form Submission - ${contactData.subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #53755d;">New Contact Form Submission</h2>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${contactData.firstName} ${contactData.lastName}</p>
            <p><strong>Email:</strong> ${contactData.email}</p>
            <p><strong>Phone:</strong> ${contactData.phone}</p>
            <p><strong>Subject:</strong> ${contactData.subject}</p>
            ${contactData.message ? `<p><strong>Message:</strong> ${contactData.message}</p>` : ''}
            <p><strong>Submitted:</strong> ${new Date(contactData.createdAt).toLocaleString()}</p>
          </div>
          <p style="color: #666;">Please respond to this inquiry as soon as possible.</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('Contact email notification sent successfully');

  } catch (error) {
    console.error('Email notification error:', error);
    throw error;
  }
};

module.exports = {
  submitContactForm,
  getAllContacts,
  updateContactStatus,
  deleteContact
};

