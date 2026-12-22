const Settings = require('../models/Settings');
const User = require('../models/User');

// Get all settings
const getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne({ isActive: true });
    
    if (!settings) {
      // Create default settings if none exist
      settings = new Settings({});
      await settings.save();
    }
    
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching settings',
      error: error.message
    });
  }
};

// Update settings
const updateSettings = async (req, res) => {
  try {
    const { category, settings } = req.body;
    const userId = req.user?.id;
    
    if (!category || !settings) {
      return res.status(400).json({
        success: false,
        message: 'Category and settings data are required'
      });
    }
    
    // Validate category
    const validCategories = [
      'general', 'security', 'notifications', 'investment', 
      'userManagement', 'reporting', 'performance', 'integrations',
      'compliance', 'features', 'admin'
    ];
    
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category'
      });
    }
    
    let settingsDoc = await Settings.findOne({ isActive: true });
    
    if (!settingsDoc) {
      settingsDoc = new Settings({});
    }
    
    // Update the specific category
    settingsDoc[category] = { ...settingsDoc[category], ...settings };
    settingsDoc.lastModifiedBy = userId;
    settingsDoc.version = incrementVersion(settingsDoc.version);
    
    await settingsDoc.save();
    
    res.json({
      success: true,
      message: `${category} settings updated successfully`,
      data: settingsDoc
    });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating settings',
      error: error.message
    });
  }
};

// Update specific setting field
const updateSettingField = async (req, res) => {
  try {
    const { category, field, value } = req.body;
    const userId = req.user?.id;
    
    if (!category || !field || value === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Category, field, and value are required'
      });
    }
    
    let settingsDoc = await Settings.findOne({ isActive: true });
    
    if (!settingsDoc) {
      settingsDoc = new Settings({});
    }
    
    // Update the specific field
    if (!settingsDoc[category]) {
      settingsDoc[category] = {};
    }
    
    settingsDoc[category][field] = value;
    settingsDoc.lastModifiedBy = userId;
    settingsDoc.version = incrementVersion(settingsDoc.version);
    
    await settingsDoc.save();
    
    res.json({
      success: true,
      message: `${category}.${field} updated successfully`,
      data: settingsDoc
    });
  } catch (error) {
    console.error('Error updating setting field:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating setting field',
      error: error.message
    });
  }
};

// Reset settings to default
const resetSettings = async (req, res) => {
  try {
    const userId = req.user?.id;
    
    // Deactivate current settings
    await Settings.updateMany({ isActive: true }, { isActive: false });
    
    // Create new default settings
    const defaultSettings = new Settings({});
    defaultSettings.lastModifiedBy = userId;
    await defaultSettings.save();
    
    res.json({
      success: true,
      message: 'Settings reset to default successfully',
      data: defaultSettings
    });
  } catch (error) {
    console.error('Error resetting settings:', error);
    res.status(500).json({
      success: false,
      message: 'Error resetting settings',
      error: error.message
    });
  }
};

// Get settings history
const getSettingsHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const settings = await Settings.find({ isActive: false })
      .populate('lastModifiedBy', 'firstName lastName email')
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Settings.countDocuments({ isActive: false });
    
    res.json({
      success: true,
      data: settings,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Error fetching settings history:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching settings history',
      error: error.message
    });
  }
};

// Validate settings
const validateSettings = async (req, res) => {
  try {
    const { category, settings } = req.body;
    
    if (!category || !settings) {
      return res.status(400).json({
        success: false,
        message: 'Category and settings data are required'
      });
    }
    
    const validationErrors = validateSettingsData(category, settings);
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors found',
        errors: validationErrors
      });
    }
    
    res.json({
      success: true,
      message: 'Settings validation passed'
    });
  } catch (error) {
    console.error('Error validating settings:', error);
    res.status(500).json({
      success: false,
      message: 'Error validating settings',
      error: error.message
    });
  }
};

// Get settings by category
const getSettingsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    
    const validCategories = [
      'general', 'security', 'notifications', 'investment', 
      'userManagement', 'reporting', 'performance', 'integrations',
      'compliance', 'features', 'admin'
    ];
    
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category'
      });
    }
    
    const settings = await Settings.findOne({ isActive: true });
    
    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'Settings not found'
      });
    }
    
    res.json({
      success: true,
      data: settings[category] || {}
    });
  } catch (error) {
    console.error('Error fetching settings by category:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching settings by category',
      error: error.message
    });
  }
};

// Helper function to increment version
function incrementVersion(version) {
  const parts = version.split('.');
  const patch = parseInt(parts[2]) + 1;
  return `${parts[0]}.${parts[1]}.${patch}`;
}

// Helper function to validate settings data
function validateSettingsData(category, settings) {
  const errors = [];
  
  switch (category) {
    case 'general':
      if (settings.siteName && settings.siteName.length < 3) {
        errors.push('Site name must be at least 3 characters long');
      }
      if (settings.contactEmail && !isValidEmail(settings.contactEmail)) {
        errors.push('Contact email must be a valid email address');
      }
      if (settings.contactPhone && !isValidPhone(settings.contactPhone)) {
        errors.push('Contact phone must be a valid phone number');
      }
      break;
      
    case 'security':
      if (settings.passwordPolicy) {
        const policy = settings.passwordPolicy;
        if (policy.minLength && policy.minLength < 6) {
          errors.push('Minimum password length must be at least 6');
        }
        if (policy.maxAttempts && policy.maxAttempts < 3) {
          errors.push('Maximum login attempts must be at least 3');
        }
        if (policy.lockoutDuration && policy.lockoutDuration < 5) {
          errors.push('Lockout duration must be at least 5 minutes');
        }
      }
      break;
      
    case 'notifications':
      if (settings.email) {
        const email = settings.email;
        if (email.smtpPort && (email.smtpPort < 1 || email.smtpPort > 65535)) {
          errors.push('SMTP port must be between 1 and 65535');
        }
        if (email.fromEmail && !isValidEmail(email.fromEmail)) {
          errors.push('From email must be a valid email address');
        }
      }
      break;
      
    case 'investment':
      if (settings.minInvestmentAmount && settings.minInvestmentAmount < 100) {
        errors.push('Minimum investment amount must be at least ₹100');
      }
      if (settings.maxInvestmentAmount && settings.maxInvestmentAmount < settings.minInvestmentAmount) {
        errors.push('Maximum investment amount must be greater than minimum investment amount');
      }
      break;
      
    case 'performance':
      if (settings.caching && settings.caching.cacheDuration && settings.caching.cacheDuration < 60) {
        errors.push('Cache duration must be at least 60 seconds');
      }
      if (settings.rateLimiting) {
        const rateLimit = settings.rateLimiting;
        if (rateLimit.requestsPerMinute && rateLimit.requestsPerMinute < 10) {
          errors.push('Requests per minute must be at least 10');
        }
        if (rateLimit.requestsPerHour && rateLimit.requestsPerHour < rateLimit.requestsPerMinute) {
          errors.push('Requests per hour must be greater than requests per minute');
        }
      }
      break;
  }
  
  return errors;
}

// Helper function to validate email
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Helper function to validate phone
function isValidPhone(phone) {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}

module.exports = {
  getSettings,
  updateSettings,
  updateSettingField,
  resetSettings,
  getSettingsHistory,
  validateSettings,
  getSettingsByCategory
};
