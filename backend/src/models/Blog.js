const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  excerpt: { type: String, required: true },
  author: { type: String, required: true }, // Changed to String for author name
  category: { type: String, required: true },
  tags: [{ type: String }],
  featuredImage: { type: String },
  metaTitle: { type: String },
  metaDescription: { type: String },
  publishDate: { type: Date },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
  publishedAt: { type: Date },
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field before saving
blogSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Generate slug if not provided or empty - use pre-validate to run before validation
blogSchema.pre('validate', function(next) {
  // Always ensure slug exists and is valid
  if (!this.slug || this.slug.trim() === '' || this.slug === undefined || this.slug === null) {
    if (this.title) {
      this.slug = this.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
    } else {
      // If no title, generate a default slug
      this.slug = `blog-${Date.now()}`;
    }
  }
  
  // Ensure slug is not empty after processing
  if (!this.slug || this.slug.trim() === '') {
    this.slug = `blog-${Date.now()}`;
  }
  
  next();
});

module.exports = mongoose.model("Blog", blogSchema);

