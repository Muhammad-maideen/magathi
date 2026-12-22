const mongoose = require('mongoose');
const Plan = require('../models/Plan');
const User = require('../models/User');
const { ensureDBConnection } = require('../utils/dbUtils');

// Get all active plans
const getAllPlans = async (req, res) => {
  try {
    console.log("Getting all plans...");
    // Check database connection first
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
    
    const { category, subcategory, riskometer, search, sortBy = 'schemeName' } = req.query;
    
    // Build query for active plans
    let query = { status: 'Active' };
    
    // Apply filters
    if (category && category !== 'All') {
      query.category = category;
    }
    
    if (subcategory && subcategory !== 'All') {
      query.subcategory = subcategory;
    }
    
    if (riskometer && riskometer !== 'All') {
      query.riskometer = riskometer;
    }
    
    if (search) {
      query.$or = [
        { schemeName: { $regex: search, $options: 'i' } },
        { amcName: { $regex: search, $options: 'i' } },
        { fundObjective: { $regex: search, $options: 'i' } },
        { benchmarkIndex: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Build sort object
    let sortObj = {};
    switch (sortBy) {
      case 'schemeName':
        sortObj.schemeName = 1;
        break;
      case 'amcName':
        sortObj.amcName = 1;
        break;
      case 'category':
        sortObj.category = 1;
        break;
      case 'subcategory':
        sortObj.subcategory = 1;
        break;
      case 'riskometer':
        sortObj.riskometer = 1;
        break;
      case 'nav':
        sortObj.nav = -1;
        break;
      case 'expense':
        sortObj.expenseRatio = 1;
        break;
      case 'minInvestment':
        sortObj.minInvestment = 1;
        break;
      case 'sipAmount':
        sortObj.sipAmount = 1;
        break;
      default:
        sortObj.schemeName = 1;
    }
    
    console.log("Query:", query);
    console.log("Sort:", sortObj);
    
    let plans;
    try {
      plans = await Promise.race([
        Plan.find(query).sort(sortObj).maxTimeMS(30000),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Query timeout')), 30000)
        )
      ]);
      console.log("Plans found:", plans.length);
    } catch (queryError) {
      console.error('Error querying plans:', queryError);
      // Check if it's a MongoDB connection error
      if (queryError.name === 'MongooseServerSelectionError' || 
          queryError.name === 'MongoNetworkError' ||
          queryError.message.includes('connection') ||
          queryError.message.includes('timeout') ||
          queryError.message.includes('not connected')) {
        return res.status(503).json({
          success: false,
          message: 'Database service unavailable',
          code: "DB_UNAVAILABLE",
          count: 0,
          data: []
        });
      }
      return res.status(500).json({
        success: false,
        message: 'Error fetching plans from database',
        code: "QUERY_ERROR",
        error: queryError.message,
        count: 0,
        data: []
      });
    }
    
    res.status(200).json({
      success: true,
      count: plans.length || 0,
      data: plans || []
    });
  } catch (error) {
    console.error('Error fetching plans:', error);
    console.error('Error details:', error.message);
    // Check if it's a database connection error
    if (error.name === 'MongooseServerSelectionError' || 
        error.name === 'MongoNetworkError' ||
        error.message && (error.message.includes('Database') || error.message.includes('connection') || error.message.includes('timeout') || error.message.includes('not connected'))) {
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        code: "DB_UNAVAILABLE",
        count: 0,
        data: []
      });
    }
    res.status(500).json({
      success: false,
      message: 'Error fetching plans',
      code: "PLANS_ERROR",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      count: 0,
      data: []
    });
  }
};

// Get single plan by ID
const getPlanById = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: plan
    });
  } catch (error) {
    console.error('Error fetching plan:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching plan',
      error: error.message
    });
  }
};

// Create new plan (Admin only)
const createPlan = async (req, res) => {
  try {
    const {
      // Professional fields
      schemeName,
      amcName,
      category,
      subcategory,
      riskometer,
      nav,
      minInvestment,
      sipAmount,
      expenseRatio,
      exitLoad,
      fundManager,
      benchmarkIndex,
      fundObjective,
      documents,
      status,
      // Legacy fields for backward compatibility
      name,
      riskLevel,
      returns,
      aum,
      rating,
      launchDate,
      performance,
      allocation,
      description
    } = req.body;
    
    // Validate required professional fields
    const requiredFields = [
      'schemeName', 'amcName', 'category', 'subcategory', 'riskometer', 
      'nav', 'minInvestment', 'sipAmount', 'expenseRatio', 'exitLoad',
      'fundManager', 'benchmarkIndex', 'fundObjective', 'status'
    ];
    
    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} is required`
        });
      }
    }
    
    // Validate numeric fields
    const numericFields = ['nav', 'minInvestment', 'sipAmount', 'expenseRatio'];
    for (const field of numericFields) {
      if (req.body[field] === undefined || req.body[field] === null || req.body[field] === '') {
        return res.status(400).json({
          success: false,
          message: `${field} is required`
        });
      }
      const numValue = Number(req.body[field]);
      if (isNaN(numValue)) {
        return res.status(400).json({
          success: false,
          message: `${field} must be a valid number`
        });
      }
    }
    
    // Map riskometer to riskLevel
    const riskLevelMapping = {
      'Low': 'Low',
      'Moderate': 'Medium', 
      'High': 'High'
    };
    
    // Create plan in MongoDB
    const plan = new Plan({
      // Professional fields
      schemeName,
      amcName,
      category,
      subcategory,
      riskometer,
      nav: Number(nav),
      minInvestment: Number(minInvestment),
      sipAmount: Number(sipAmount),
      expenseRatio: Number(expenseRatio),
      exitLoad,
      fundManager,
      benchmarkIndex,
      fundObjective,
      documents: documents || {},
      status,
      // Legacy fields for backward compatibility
      name: name || schemeName,
      riskLevel: riskLevel || riskLevelMapping[riskometer] || 'Medium',
      returns: returns || 0,
      aum: aum || 0,
      rating: rating || 1,
      launchDate: launchDate || new Date(),
      performance: performance || [],
      allocation: allocation || [],
      description: description || fundObjective,
      createdBy: req.user ? req.user.id : null,
      isActive: status === 'Active'
    });
    
    console.log('Creating plan with data:', JSON.stringify(plan, null, 2));
    const savedPlan = await plan.save();
    console.log('Plan saved successfully:', savedPlan._id);
    
    res.status(201).json({
      success: true,
      message: 'Plan created successfully',
      data: plan
    });
  } catch (error) {
    console.error('Error creating plan:', error);
    console.error('Error details:', error);
    
    // Handle specific MongoDB errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors
      });
    }
    
    if (error.name === 'MongoError' || error.name === 'MongoServerError') {
      return res.status(500).json({
        success: false,
        message: 'Database error',
        error: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error creating plan',
      error: error.message
    });
  }
};

// Update plan (Admin only)
const updatePlan = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    // Update fields
    const allowedUpdates = [
      // Professional fields
      'schemeName', 'amcName', 'category', 'subcategory', 'riskometer',
      'nav', 'minInvestment', 'sipAmount', 'expenseRatio', 'exitLoad',
      'fundManager', 'benchmarkIndex', 'fundObjective', 'documents', 'status',
      // Legacy fields
      'name', 'riskLevel', 'returns', 'aum', 'rating', 'launchDate', 
      'performance', 'allocation', 'description', 'isActive'
    ];
    
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        plan[field] = req.body[field];
      }
    });
    
    await plan.save();
    
    res.status(200).json({
      success: true,
      message: 'Plan updated successfully',
      data: plan
    });
  } catch (error) {
    console.error('Error updating plan:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating plan',
      error: error.message
    });
  }
};

// Delete plan (Admin only)
const deletePlan = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    
    if (!plan) {
      return res.status(404).json({
        success: false,
        message: 'Plan not found'
      });
    }
    
    // Soft delete by setting isActive to false
    plan.isActive = false;
    await plan.save();
    
    res.status(200).json({
      success: true,
      message: 'Plan deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting plan:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting plan',
      error: error.message
    });
  }
};

// Get plan categories
const getPlanCategories = async (req, res) => {
  try {
    const categories = ['Equity', 'Debt', 'Hybrid', 'Solution Oriented', 'Others'];
    res.status(200).json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
};

// Get plan subcategories
const getPlanSubcategories = async (req, res) => {
  try {
    const subcategories = [
      'Large Cap', 'Mid Cap', 'Small Cap', 'ELSS', 'Liquid', 'Ultra Short', 
      'Short Duration', 'Medium Duration', 'Long Duration', 'Gilt', 'Corporate Bond', 
      'Credit Risk', 'Banking & PSU', 'Infrastructure', 'Technology', 'Healthcare', 
      'FMCG', 'Auto', 'Energy', 'Others'
    ];
    res.status(200).json({
      success: true,
      data: subcategories
    });
  } catch (error) {
    console.error('Error fetching subcategories:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching subcategories',
      error: error.message
    });
  }
};

// Get plan risk levels (riskometer)
const getPlanRiskLevels = async (req, res) => {
  try {
    const riskLevels = ['Low', 'Moderate', 'High'];
    res.status(200).json({
      success: true,
      data: riskLevels
    });
  } catch (error) {
    console.error('Error fetching risk levels:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching risk levels',
      error: error.message
    });
  }
};

module.exports = {
  getAllPlans,
  getPlanById,
  createPlan,
  updatePlan,
  deletePlan,
  getPlanCategories,
  getPlanSubcategories,
  getPlanRiskLevels
};

