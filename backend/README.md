# Magathi Backend API

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the backend directory with the following variables:
```
MONGODB_URI=mongodb://localhost:27017/magathi
JWT_SECRET=your_jwt_secret_key_here
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
```

3. Start MongoDB service

4. Run the server:
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/verify` - Verify JWT token
- `GET /api/auth/profile` - Get user profile

### Blogs (Public)
- `GET /api/blogs/published` - Get published blogs
- `GET /api/blogs/:id` - Get blog by ID
- `POST /api/blogs/:id/like` - Like a blog

### Blogs (Admin)
- `GET /api/blogs/admin/all` - Get all blogs (admin)
- `POST /api/blogs/admin` - Create new blog (admin)
- `PUT /api/blogs/admin/:id` - Update blog (admin)
- `DELETE /api/blogs/admin/:id` - Delete blog (admin)

### Questions (Public)
- `POST /api/questions/submit` - Submit a question

### Questions (Admin)
- `GET /api/questions/admin/all` - Get all questions (admin)
- `GET /api/questions/admin/:id` - Get question by ID (admin)
- `POST /api/questions/admin/:id/answer` - Answer a question (admin)
- `PUT /api/questions/admin/:id/status` - Update question status (admin)
- `DELETE /api/questions/admin/:id` - Delete question (admin)
- `GET /api/questions/admin/stats` - Get question statistics (admin)

### Chat
- `POST /api/chat` - Chat with Gemini AI

## Features

- User authentication with JWT
- Admin role management
- Blog management system
- Question submission and management
- AI-powered chatbot integration
- MongoDB database integration
