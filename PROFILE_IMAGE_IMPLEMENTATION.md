# Profile Image Implementation

This document describes the implementation of profile image functionality for the Magathi application.

## Features Implemented

### Backend (Node.js + Express + MongoDB)

1. **Profile Image Upload API** (`/api/profile/upload-image`)
   - Accepts image files (JPEG, PNG, GIF, WebP)
   - File size limit: 5MB
   - Stores images in `uploads/profile-images/` directory
   - Updates user's `profileImage` field in MongoDB

2. **Profile Image Retrieval API** (`/api/profile/image`)
   - Serves profile images as static files
   - Returns 404 if no image exists

3. **Profile Image Deletion API** (`/api/profile/image`)
   - Deletes image file from filesystem
   - Removes `profileImage` reference from user document

4. **User Profile API** (`/api/profile/me`)
   - Returns user profile data including profile image URL
   - Excludes sensitive data like password

### Frontend (React.js)

1. **Profile Image Display**
   - Shows uploaded profile image if available
   - Falls back to first letter of user's first name in a styled circle
   - Consistent across header dropdown and mobile menu

2. **Profile Image Upload**
   - File input with validation (image types, 5MB limit)
   - Upload progress indicator
   - Immediate UI update after successful upload

3. **Profile Management Page** (`/profile`)
   - Dedicated page for profile management
   - Large profile image display
   - Upload/delete functionality
   - Profile information display

## Database Schema

The User model already includes the `profileImage` field:

```javascript
profileImage: { type: String }, // URL/path to uploaded profile image
```

## File Structure

```
backend/
├── src/
│   ├── routes/
│   │   └── profileRoutes.js          # Profile image API routes
│   └── uploads/
│       └── profile-images/           # Profile image storage
│
my-project/src/
├── services/
│   └── profileService.js             # Profile API service
├── pages/
│   └── Profile.jsx                   # Profile management page
└── components/
    └── Header.jsx                    # Updated with profile image display
```

## API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/profile/upload-image` | Upload profile image | Yes |
| GET | `/api/profile/image` | Get profile image file | Yes |
| DELETE | `/api/profile/image` | Delete profile image | Yes |
| GET | `/api/profile/me` | Get user profile data | Yes |

## Usage

### Upload Profile Image
```javascript
const formData = new FormData();
formData.append('profileImage', file);

const response = await fetch('/api/profile/upload-image', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: formData
});
```

### Display Profile Image or Initial
```javascript
// In React component
{profileImage ? (
  <img src={profileImage} alt="Profile" />
) : (
  <div className="initial-circle">
    {user.firstName.charAt(0).toUpperCase()}
  </div>
)}
```

## Security Features

- File type validation (only images)
- File size limits (5MB max)
- Authentication required for all endpoints
- Rate limiting on upload endpoints
- Automatic cleanup of old images when new ones are uploaded

## Error Handling

- Client-side validation for file type and size
- Server-side validation and error responses
- Graceful fallback to initials when image fails to load
- User-friendly error messages

## Testing

To test the implementation:

1. Start the backend server: `cd backend && npm start`
2. Start the frontend: `cd my-project && npm run dev`
3. Login to the application
4. Click on your profile in the header
5. Select "Change Profile Photo" to upload an image
6. Visit `/profile` to manage your profile

The profile image will appear in the header and profile page, or show your first name initial if no image is uploaded.
