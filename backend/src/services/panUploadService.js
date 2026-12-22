const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');
const User = require('../models/User');

class PANUploadService {
  constructor() {
    this.storageType = process.env.STORAGE_TYPE || 'local';
    this.uploadDir = process.env.UPLOAD_DIR || 'uploads/pan-cards';
    this.maxFileSize = 5 * 1024 * 1024; // 5MB
    this.allowedMimeTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'application/pdf'
    ];
    
    this.initializeStorage();
  }

  initializeStorage() {
    if (this.storageType === 'local') {
      // Ensure upload directory exists
      this.ensureUploadDir();
    }
  }

  async ensureUploadDir() {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      console.log(`✅ Upload directory created: ${this.uploadDir}`);
    } catch (error) {
      console.error('❌ Failed to create upload directory:', error.message);
    }
  }

  // Configure multer for file upload
  getMulterConfig() {
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, this.uploadDir);
      },
      filename: (req, file, cb) => {
        // Generate unique filename with timestamp and random string
        const timestamp = Date.now();
        const randomString = crypto.randomBytes(8).toString('hex');
        const extension = path.extname(file.originalname);
        const filename = `pan_${req.user.userId}_${timestamp}_${randomString}${extension}`;
        cb(null, filename);
      }
    });

    const fileFilter = (req, file, cb) => {
      if (this.allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error(`Invalid file type. Allowed types: ${this.allowedMimeTypes.join(', ')}`), false);
      }
    };

    return multer({
      storage: storage,
      fileFilter: fileFilter,
      limits: {
        fileSize: this.maxFileSize,
        files: 1 // Only one file at a time
      }
    });
  }

  // Validate file
  validateFile(file) {
    if (!file) {
      throw new Error('No file uploaded');
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new Error(`Invalid file type. Allowed types: ${this.allowedMimeTypes.join(', ')}`);
    }

    if (file.size > this.maxFileSize) {
      throw new Error(`File too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`);
    }

    return true;
  }

  // Upload PAN card file
  async uploadPANCard(userId, file) {
    try {
      console.log(`📄 Uploading PAN card for user: ${userId}`);
      
      // Validate file
      this.validateFile(file);
      
      // Get file path
      const filePath = path.join(this.uploadDir, file.filename);
      const relativePath = `/uploads/pan-cards/${file.filename}`;
      
      // Update user record with PAN URL
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      // Delete old PAN file if exists
      if (user.panUrl) {
        try {
          const oldFilePath = path.join(process.cwd(), user.panUrl);
          await fs.unlink(oldFilePath);
          console.log('🗑️ Deleted old PAN file');
        } catch (error) {
          console.log('⚠️ Could not delete old PAN file:', error.message);
        }
      }
      
      // Update user with new PAN URL
      user.panUrl = relativePath;
      await user.save();
      
      console.log(`✅ PAN card uploaded successfully: ${filePath}`);
      
      return {
        success: true,
        message: 'PAN card uploaded successfully',
        panUrl: relativePath,
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype
      };
      
    } catch (error) {
      console.error('❌ PAN card upload error:', error.message);
      
      // Clean up uploaded file if user update failed
      if (file && file.path) {
        try {
          await fs.unlink(file.path);
          console.log('🗑️ Cleaned up uploaded file after error');
        } catch (cleanupError) {
          console.error('❌ Failed to clean up file:', cleanupError.message);
        }
      }
      
      return {
        success: false,
        message: `Failed to upload PAN card: ${error.message}`
      };
    }
  }

  // Get PAN card file
  async getPANCard(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      if (!user.panUrl) {
        return {
          success: false,
          message: 'No PAN card uploaded'
        };
      }
      
      const filePath = path.join(process.cwd(), user.panUrl);
      
      // Check if file exists
      try {
        await fs.access(filePath);
      } catch (error) {
        return {
          success: false,
          message: 'PAN card file not found'
        };
      }
      
      return {
        success: true,
        panUrl: user.panUrl,
        filePath: filePath
      };
      
    } catch (error) {
      console.error('❌ Get PAN card error:', error.message);
      return {
        success: false,
        message: `Failed to get PAN card: ${error.message}`
      };
    }
  }

  // Delete PAN card
  async deletePANCard(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      if (!user.panUrl) {
        return {
          success: false,
          message: 'No PAN card to delete'
        };
      }
      
      // Delete file from filesystem
      const filePath = path.join(process.cwd(), user.panUrl);
      try {
        await fs.unlink(filePath);
        console.log('🗑️ Deleted PAN card file');
      } catch (error) {
        console.log('⚠️ Could not delete PAN card file:', error.message);
      }
      
      // Update user record
      user.panUrl = null;
      await user.save();
      
      return {
        success: true,
        message: 'PAN card deleted successfully'
      };
      
    } catch (error) {
      console.error('❌ Delete PAN card error:', error.message);
      return {
        success: false,
        message: `Failed to delete PAN card: ${error.message}`
      };
    }
  }
}

// Create and export a singleton instance
const panUploadService = new PANUploadService();
module.exports = panUploadService;
