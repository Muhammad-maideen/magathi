const mongoose = require('mongoose');
const Blog = require('./src/models/Blog');

async function testBlogUpdate() {
  try {
    // Connect to MongoDB
    const atlasURI = "mongodb+srv://smartxoft_db_user:BOVEZPEnYq6jCN14@magathi.1se1qfv.mongodb.net/?retryWrites=true&w=majority&appName=magathi";
    await mongoose.connect(atlasURI);
    console.log('Connected to MongoDB');

    // Find a blog
    const blog = await Blog.findOne();
    if (!blog) {
      console.log('No blogs found');
      return;
    }

    console.log('Found blog:', blog.title);
    console.log('Current slug:', blog.slug);
    console.log('Current status:', blog.status);

    // Update the status
    blog.status = 'draft';
    
    // Ensure slug exists
    if (!blog.slug || blog.slug.trim() === '' || blog.slug === undefined || blog.slug === null) {
      blog.slug = blog.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
    }
    
    console.log('Slug before save:', blog.slug);
    await blog.save();

    console.log('Blog updated successfully');
    console.log('New status:', blog.status);
    console.log('New slug:', blog.slug);

  } catch (error) {
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
  }
}

testBlogUpdate();
