const mongoose = require('mongoose');
const HealthInsurancePolicy = require('../models/HealthInsurancePolicy');
const { ensureDBConnection } = require('../utils/dbUtils');

// Get all health insurance policies
const getAllPolicies = async (req, res) => {
  try {
    console.log('Fetching health insurance policies...');
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { page = 1, limit = 10, status, policyType, search } = req.query;
    
    const query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (policyType) {
      query.policyType = policyType;
    }
    
    if (search) {
      query.$or = [
        { policyName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'provider.name': { $regex: search, $options: 'i' } }
      ];
    }
    
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { createdAt: -1 }
    };
    
    console.log('Query:', query);
    let policies, total;
    try {
      policies = await HealthInsurancePolicy.find(query)
        .limit(options.limit * 1)
        .skip((options.page - 1) * options.limit)
        .sort(options.sort)
        .maxTimeMS(30000);
      
      total = await HealthInsurancePolicy.countDocuments(query).maxTimeMS(30000);
    } catch (queryError) {
      console.error('Database query error:', queryError);
      // Check if it's a MongoDB connection error
      if (queryError.name === 'MongooseServerSelectionError' || 
          queryError.name === 'MongoNetworkError' ||
          queryError.message.includes('connection') ||
          queryError.message.includes('timeout') ||
          queryError.message.includes('not connected')) {
        return res.status(503).json({
          success: false,
          message: "Database service unavailable",
          error: "Unable to connect to database. Please try again later.",
          data: {
            policies: [],
            totalPages: 0,
            currentPage: options.page,
            total: 0
          }
        });
      }
      throw queryError; // Re-throw if not a connection error
    }
    
    console.log('Found policies:', policies.length);
    res.json({
      success: true,
      data: {
        policies: policies || [],
        totalPages: Math.ceil(total / options.limit),
        currentPage: options.page,
        total: total || 0
      }
    });
  } catch (error) {
    console.error('Error fetching health insurance policies:', error);
    // Check if it's a database connection error
    if (error.name === 'MongooseServerSelectionError' || 
        error.name === 'MongoNetworkError' ||
        (error.message && (error.message.includes('Database') || error.message.includes('connection') || error.message.includes('timeout') || error.message.includes('not connected')))) {
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        code: "DB_UNAVAILABLE",
        data: {
          policies: [],
          totalPages: 0,
          currentPage: parseInt(req.query.page) || 1,
          total: 0
        }
      });
    }
    res.status(500).json({
      success: false,
      message: 'Error fetching health insurance policies',
      code: "SERVER_ERROR",
      data: {
        policies: [],
        totalPages: 0,
        currentPage: parseInt(req.query.page) || 1,
        total: 0
      },
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get single health insurance policy
const getPolicyById = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { id } = req.params;
    
    const policy = await HealthInsurancePolicy.findById(id).maxTimeMS(30000);
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Health insurance policy not found'
      });
    }
    
    // Increment view count
    policy.viewCount += 1;
    await policy.save({ maxTimeMS: 30000 });
    
    res.json({
      success: true,
      data: policy
    });
  } catch (error) {
    console.error('Error fetching health insurance policy:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching health insurance policy',
      error: error.message
    });
  }
};

// Create new health insurance policy
const createPolicy = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    console.log('Health Insurance Policy Creation Request:', req.body);
    const policyData = req.body;
    
    // Validate required fields
    const requiredFields = ['policyName', 'policyType', 'coverageAmount', 'premium', 'duration', 'description'];
    const missingFields = requiredFields.filter(field => !policyData[field]);
    
    if (missingFields.length > 0) {
      console.log('Missing required fields:', missingFields);
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }
    
    console.log('Creating policy with data:', policyData);
    const policy = new HealthInsurancePolicy(policyData);
    await policy.save({ maxTimeMS: 30000 });
    
    console.log('Policy created successfully:', policy._id);
    res.status(201).json({
      success: true,
      message: 'Health insurance policy created successfully',
      data: policy
    });
  } catch (error) {
    console.error('Error creating health insurance policy:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating health insurance policy',
      error: error.message
    });
  }
};

// Update health insurance policy
const updatePolicy = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { id } = req.params;
    const updateData = req.body;
    
    const policy = await HealthInsurancePolicy.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true, maxTimeMS: 30000 }
    );
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Health insurance policy not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Health insurance policy updated successfully',
      data: policy
    });
  } catch (error) {
    console.error('Error updating health insurance policy:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating health insurance policy',
      error: error.message
    });
  }
};

// Delete health insurance policy
const deletePolicy = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { id } = req.params;
    
    const policy = await HealthInsurancePolicy.findByIdAndDelete(id).maxTimeMS(30000);
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Health insurance policy not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Health insurance policy deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting health insurance policy:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting health insurance policy',
      error: error.message
    });
  }
};

// Get popular policies
const getPopularPolicies = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const policies = await HealthInsurancePolicy.find({ 
      status: 'Active',
      isPopular: true 
    })
    .sort({ viewCount: -1 })
    .limit(6)
    .maxTimeMS(30000);
    
    res.json({
      success: true,
      data: policies
    });
  } catch (error) {
    console.error('Error fetching popular policies:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching popular policies',
      error: error.message
    });
  }
};

// Get recommended policies
const getRecommendedPolicies = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const policies = await HealthInsurancePolicy.find({ 
      status: 'Active',
      isRecommended: true 
    })
    .sort({ rating: -1 })
    .limit(4)
    .maxTimeMS(30000);
    
    res.json({
      success: true,
      data: policies
    });
  } catch (error) {
    console.error('Error fetching recommended policies:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recommended policies',
      error: error.message
    });
  }
};

// Add review to policy
const addReview = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { id } = req.params;
    const { user, rating, comment } = req.body;
    
    const policy = await HealthInsurancePolicy.findById(id).maxTimeMS(30000);
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Health insurance policy not found'
      });
    }
    
    policy.reviews.push({ user, rating, comment });
    
    // Recalculate average rating
    const totalRating = policy.reviews.reduce((sum, review) => sum + review.rating, 0);
    policy.rating = totalRating / policy.reviews.length;
    
    await policy.save({ maxTimeMS: 30000 });
    
    res.json({
      success: true,
      message: 'Review added successfully',
      data: policy
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review',
      error: error.message
    });
  }
};

// Increment inquiry count
const incrementInquiry = async (req, res) => {
  try {
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { id } = req.params;
    
    const policy = await HealthInsurancePolicy.findByIdAndUpdate(
      id,
      { $inc: { inquiryCount: 1 } },
      { new: true, maxTimeMS: 30000 }
    );
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Health insurance policy not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Inquiry count incremented',
      data: policy
    });
  } catch (error) {
    console.error('Error incrementing inquiry count:', error);
    res.status(500).json({
      success: false,
      message: 'Error incrementing inquiry count',
      error: error.message
    });
  }
};

module.exports = {
  getAllPolicies,
  getPolicyById,
  createPolicy,
  updatePolicy,
  deletePolicy,
  getPopularPolicies,
  getRecommendedPolicies,
  addReview,
  incrementInquiry
};
