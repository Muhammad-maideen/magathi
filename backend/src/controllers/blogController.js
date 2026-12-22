const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const User = require("../models/User");
const path = require("path");
const crypto = require("crypto");
const { ensureDBConnection } = require('../utils/dbUtils');

// Using shared database connection utility - old function removed below
// Removed old ensureDBConnection function - now using shared utility

// Get all published blogs (public)
exports.getPublishedBlogs = async (req, res) => {
  try {
    console.log("Getting published blogs...");
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { page = 1, limit = 10, category, search } = req.query;
    
    // Build query for published blogs
    let query = { status: 'published' };
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { excerpt: { $regex: search, $options: 'i' } }
      ];
    }

    console.log("Query:", query);
    
    // Set longer timeout for count operation
    const total = await Blog.countDocuments(query).maxTimeMS(30000);
    console.log("Total published blogs found:", total);
    
    const blogs = await Blog.find(query)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('-content')
      .maxTimeMS(30000); // Exclude full content for list view

    console.log("Published blogs retrieved:", blogs.length);

    res.json({
      blogs,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error("Get published blogs error:", error);
    console.error("Error details:", error.message);
    res.status(500).json({ 
      message: "Server error",
      error: error.message 
    });
  }
};

// Get single blog by ID (public)
exports.getBlogById = async (req, res) => {
  try {
    console.log("Getting blog by ID:", req.params.id);
    await ensureDBConnection();
    
    const blog = await Blog.findById(req.params.id).maxTimeMS(30000);
    
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    // Increment view count
    blog.views += 1;
    await blog.save();

    res.json({ blog });
  } catch (error) {
    console.error("Get blog by ID error:", error);
    console.error("Error details:", error.message);
    res.status(500).json({ 
      message: "Server error",
      error: error.message 
    });
  }
};

// Get single blog by slug (public)
exports.getBlogBySlug = async (req, res) => {
  try {
    console.log("Getting blog by slug:", req.params.slug);
    await ensureDBConnection();
    
    const blog = await Blog.findOne({ slug: req.params.slug, status: 'published' }).maxTimeMS(30000);
    
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    // Increment view count
    blog.views += 1;
    await blog.save();

    res.json({ blog });
  } catch (error) {
    console.error("Get blog by slug error:", error);
    console.error("Error details:", error.message);
    res.status(500).json({ 
      message: "Server error",
      error: error.message 
    });
  }
};

// Get all blogs (admin only)
exports.getAllBlogs = async (req, res) => {
  try {
    console.log("Getting all blogs for admin...");
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later.",
        code: "DB_UNAVAILABLE",
        blogs: [],
        totalPages: 0,
        currentPage: parseInt(req.query.page) || 1,
        total: 0
      });
    }
    
    const { page = 1, limit = 10, status, category } = req.query;
    
    // Build query
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (category) {
      query.category = category;
    }

    console.log("Query:", query);
    
    // Set longer timeout for count operation
    let total, blogs;
    try {
      total = await Blog.countDocuments(query).maxTimeMS(30000);
      console.log("Total blogs found:", total);
      
      blogs = await Blog.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit))
        .maxTimeMS(30000);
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
          code: "DB_UNAVAILABLE",
          blogs: [],
          totalPages: 0,
          currentPage: parseInt(page) || 1,
          total: 0
        });
      }
      throw queryError; // Re-throw if not a connection error
    }

    console.log("Blogs retrieved:", blogs.length);

    res.json({
      success: true,
      blogs: blogs || [],
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total: total || 0
    });
  } catch (error) {
    console.error("Get all blogs error:", error);
    console.error("Error details:", error.message);
    // Check if it's a database connection error
    if (error.name === 'MongooseServerSelectionError' || 
        error.name === 'MongoNetworkError' ||
        (error.message && (error.message.includes('Database') || error.message.includes('connection') || error.message.includes('timeout') || error.message.includes('not connected')))) {
      return res.status(503).json({ 
        success: false,
        message: "Database service unavailable",
        code: "DB_UNAVAILABLE",
        blogs: [],
        totalPages: 0,
        currentPage: parseInt(req.query.page) || 1,
        total: 0
      });
    }
    res.status(500).json({ 
      success: false,
      message: "Server error",
      code: "SERVER_ERROR",
      blogs: [],
      totalPages: 0,
      currentPage: parseInt(req.query.page) || 1,
      total: 0,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Create new blog (admin only)
exports.createBlog = async (req, res) => {
  try {
    console.log("Creating new blog...");
    console.log("Request body:", req.body);
    console.log("User:", req.user);
    
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { 
      title, 
      slug, 
      content, 
      excerpt, 
      category, 
      author, 
      tags, 
      featuredImage, 
      metaTitle, 
      metaDescription, 
      publishDate, 
      status = 'draft' 
    } = req.body;
    
    if (!title || !content || !excerpt || !category) {
      return res.status(400).json({ 
        message: "Title, content, excerpt, and category are required",
        missingFields: {
          title: !title,
          content: !content,
          excerpt: !excerpt,
          category: !category
        }
      });
    }
    
    // Get author from request body or from logged-in user
    let authorName = author;
    if (!authorName && req.user) {
      let user = req.user.user;
      
      // If user object not populated, fetch it from database
      if (!user && req.user.userId) {
        try {
          user = await User.findById(req.user.userId).select('firstName lastName name email');
        } catch (userError) {
          console.error('Error fetching user for author:', userError);
        }
      }
      
      // Try to get full name from user object
      if (user) {
        if (user.firstName && user.lastName) {
          authorName = `${user.firstName} ${user.lastName}`;
        } else if (user.name) {
          authorName = user.name;
        } else if (user.email) {
          authorName = user.email;
        }
      }
      
      // Fallback to 'Admin' if still no author name
      if (!authorName) {
        authorName = 'Admin';
      }
    } else if (!authorName) {
      authorName = 'Admin';
    }

    // Generate slug if not provided
    let blogSlug = slug;
    if (!blogSlug) {
      blogSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
    }

    // Check if slug already exists
    const existingBlog = await Blog.findOne({ slug: blogSlug }).maxTimeMS(30000);
    if (existingBlog) {
      blogSlug = `${blogSlug}-${Date.now()}`;
    }

    const blog = new Blog({
      title,
      slug: blogSlug,
      content,
      excerpt,
      author: authorName, // Use author from form or logged-in user
      category,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim()).filter(tag => tag)) : [],
      featuredImage,
      metaTitle: metaTitle || title,
      metaDescription: metaDescription || excerpt,
      publishDate: publishDate ? new Date(publishDate) : null,
      status,
      publishedAt: status === 'published' ? (publishDate ? new Date(publishDate) : new Date()) : null,
      views: 0,
      likes: 0
    });

    console.log("Blog object created:", blog);
    await blog.save({ maxTimeMS: 30000 });
    console.log("Blog saved successfully with ID:", blog._id);

    res.status(201).json({ 
      message: "Blog created successfully",
      blog 
    });
  } catch (error) {
    console.error("Create blog error:", error);
    console.error("Error details:", error.message);
    console.error("Error stack:", error.stack);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: "Validation error",
        errors: validationErrors,
        error: error.message 
      });
    }
    
    // Handle duplicate key errors (like duplicate slug)
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ 
        message: `Duplicate ${field} value. Please use a different ${field}.`,
        field: field,
        error: error.message 
      });
    }
    
    res.status(500).json({ 
      message: "Server error while creating blog",
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Update blog (admin only)
exports.updateBlog = async (req, res) => {
  try {
    console.log("Updating blog:", req.params.id);
    console.log("Request body:", req.body);
    try {
      await ensureDBConnection();
    } catch (dbError) {
      console.error("Database connection error:", dbError.message);
      return res.status(503).json({ 
        message: "Database service unavailable",
        error: "Unable to connect to database. Please try again later."
      });
    }
    
    const { 
      title, 
      slug, 
      content, 
      excerpt, 
      category, 
      author, 
      tags, 
      featuredImage, 
      metaTitle, 
      metaDescription, 
      publishDate, 
      status 
    } = req.body;
    
    const blog = await Blog.findById(req.params.id).maxTimeMS(30000);
    if (!blog) {
      console.log("Blog not found with ID:", req.params.id);
      return res.status(404).json({ message: "Blog not found" });
    }
    
    console.log("Found blog:", blog.title, "Current status:", blog.status);

    // Update fields - only update if provided and not empty
    if (title && title.trim()) blog.title = title;
    if (content && content.trim()) blog.content = content;
    if (excerpt && excerpt.trim()) blog.excerpt = excerpt;
    if (category && category.trim()) blog.category = category;
    if (author && author.trim()) blog.author = author;
    if (tags) blog.tags = Array.isArray(tags) ? tags : tags.split(',').map(tag => tag.trim()).filter(tag => tag);
    if (featuredImage !== undefined) blog.featuredImage = featuredImage;
    if (metaTitle && metaTitle.trim()) blog.metaTitle = metaTitle;
    if (metaDescription && metaDescription.trim()) blog.metaDescription = metaDescription;
    if (publishDate) blog.publishDate = new Date(publishDate);
    
    // Handle slug - only update if provided, otherwise keep existing or generate from title
    if (slug && slug.trim()) {
      blog.slug = slug;
    } else if (!blog.slug || blog.slug.trim() === '' || blog.slug === undefined || blog.slug === null) {
      // Generate slug from title if no slug exists
      blog.slug = blog.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
    }
    if (status) {
      blog.status = status;
      if (status === 'published' && !blog.publishedAt) {
        blog.publishedAt = blog.publishDate || new Date();
      } else if (status === 'draft') {
        // When changing to draft, we can keep publishedAt for reference
        // or clear it if you want to reset the publish date
        // blog.publishedAt = null; // Uncomment if you want to clear publishedAt when drafting
      }
    }
    
    console.log("About to save blog with status:", blog.status);
    await blog.save({ maxTimeMS: 30000 });
    console.log("Blog saved successfully");

    res.json({ 
      message: "Blog updated successfully",
      blog 
    });
  } catch (error) {
    console.error("Update blog error:", error);
    console.error("Error details:", error.message);
    console.error("Error stack:", error.stack);
    
    // Handle specific Mongoose validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: "Validation error",
        errors: validationErrors 
      });
    }
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: "Duplicate field value",
        field: Object.keys(error.keyPattern)[0]
      });
    }
    
    res.status(500).json({ 
      message: "Server error",
      error: error.message 
    });
  }
};

// Delete blog (admin only)
exports.deleteBlog = async (req, res) => {
  try {
    console.log("Deleting blog:", req.params.id);
    await ensureDBConnection();
    
    const blog = await Blog.findById(req.params.id).maxTimeMS(30000);
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    await Blog.findByIdAndDelete(req.params.id).maxTimeMS(30000);
    res.json({ message: "Blog deleted successfully" });
  } catch (error) {
    console.error("Delete blog error:", error);
    console.error("Error details:", error.message);
    res.status(500).json({ 
      message: "Server error",
      error: error.message 
    });
  }
};

// Upload blog image (admin only)
exports.uploadBlogImage = async (req, res) => {
  try {
    console.log("Uploading blog image...");
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded'
      });
    }

    // Ensure upload directory exists
    const fs = require('fs');
    const uploadDir = 'uploads/blog-images';
    try {
      fs.mkdirSync(uploadDir, { recursive: true });
    } catch (err) {
      console.log('Upload directory already exists or error creating:', err.message);
    }

    const imageUrl = `/uploads/blog-images/${req.file.filename}`;
    
    // Rename the file to have a proper extension
    const extension = path.extname(req.file.originalname);
    const newFilename = `blog_${Date.now()}_${crypto.randomBytes(8).toString('hex')}${extension}`;
    const oldPath = req.file.path;
    const newPath = path.join(uploadDir, newFilename);
    
    try {
      fs.renameSync(oldPath, newPath);
      const finalImageUrl = `/uploads/blog-images/${newFilename}`;
      
      console.log("Blog image uploaded successfully:", finalImageUrl);

      res.status(200).json({
        success: true,
        message: 'Image uploaded successfully',
        imageUrl: finalImageUrl,
        filename: newFilename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype
      });
    } catch (renameError) {
      console.error('Error renaming file:', renameError);
      res.status(500).json({
        success: false,
        message: 'Error processing uploaded file'
      });
    }
  } catch (error) {
    console.error('Upload blog image error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Like blog (public)
exports.likeBlog = async (req, res) => {
  try {
    console.log("Liking blog:", req.params.id);
    await ensureDBConnection();
    
    const blog = await Blog.findById(req.params.id).maxTimeMS(30000);
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }

    blog.likes += 1;
    await blog.save({ maxTimeMS: 30000 });

    res.json({ 
      message: "Blog liked successfully",
      likes: blog.likes 
    });
  } catch (error) {
    console.error("Like blog error:", error);
    console.error("Error details:", error.message);
    res.status(500).json({ 
      message: "Server error",
      error: error.message 
    });
  }
};
