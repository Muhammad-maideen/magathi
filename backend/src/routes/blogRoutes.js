const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const {
  getPublishedBlogs,
  getBlogById,
  getBlogBySlug,
  getAllBlogs,
  createBlog,
  updateBlog,
  deleteBlog,
  likeBlog,
  uploadBlogImage
} = require("../controllers/blogController");
const { authMiddleware, adminMiddleware } = require("../middleware/auth");

// Ensure upload directory exists
const uploadDir = 'uploads/blog-images';
try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  console.error('Error creating upload directory:', err);
}

// Configure multer for blog image uploads
const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.'), false);
    }
  }
});

// Public routes
router.get("/", getPublishedBlogs);
router.get("/slug/:slug", getBlogBySlug);
router.get("/:id", getBlogById);
router.post("/:id/like", likeBlog);

// Admin routes
router.get("/admin/all", authMiddleware, adminMiddleware, getAllBlogs);
router.post("/admin", authMiddleware, adminMiddleware, createBlog);
router.put("/admin/:id", authMiddleware, adminMiddleware, updateBlog);
router.delete("/admin/:id", authMiddleware, adminMiddleware, deleteBlog);
router.post("/admin/upload-image", authMiddleware, adminMiddleware, upload.single('image'), uploadBlogImage);

module.exports = router;
