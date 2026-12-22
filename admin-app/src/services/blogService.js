const API_BASE_URL = 'http://localhost:5000/api';

class BlogService {
  static getHeaders() {
    // Check for adminToken first, fallback to token for compatibility
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  static async getAllBlogs(params = {}) {
    try {
      // Build query string from params
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);
      if (params.status) queryParams.append('status', params.status);
      if (params.category) queryParams.append('category', params.category);
      
      const queryString = queryParams.toString();
      const url = `${API_BASE_URL}/blogs/admin/all${queryString ? `?${queryString}` : ''}`;
      
      const response = await fetch(url, {
        headers: this.getHeaders(),
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      // Handle 503 Service Unavailable - backend returns empty data structure
      if (response.status === 503) {
        try {
          const errorData = await response.json();
          // Return the empty data structure from backend response
          return errorData.blogs ? errorData : {
            blogs: [],
            total: 0,
            totalPages: 1,
            currentPage: parseInt(params.page) || 1
          };
        } catch (parseError) {
          // If can't parse, return default empty structure
          return {
            blogs: [],
            total: 0,
            totalPages: 1,
            currentPage: parseInt(params.page) || 1
          };
        }
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      // Ensure proper structure even if API returns different format
      if (data && Array.isArray(data.blogs)) {
        return data;
      } else if (Array.isArray(data)) {
        return {
          blogs: data,
          total: data.length,
          totalPages: 1,
          currentPage: 1
        };
      } else {
        return {
          blogs: [],
          total: 0,
          totalPages: 1,
          currentPage: 1
        };
      }
    } catch (error) {
      // Check if it's a connection error or timeout
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                               error.message?.includes('ERR_CONNECTION_REFUSED') ||
                               error.message?.includes('NetworkError') ||
                               error.message?.includes('ERR_NETWORK') ||
                               error.name === 'AbortError' ||
                               error.name === 'TimeoutError' ||
                               error.message?.includes('timeout') ||
                               error.message?.includes('Request timeout');
      
      if (isConnectionError) {
        // Return empty structure silently instead of throwing for connection errors
        return {
          blogs: [],
          total: 0,
          totalPages: 1,
          currentPage: 1
        };
      }
      
      // Only log non-connection errors
      console.error('Error fetching blogs:', error);
      throw error;
    }
  }

  static async getBlogById(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/blogs/${id}`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching blog:', error);
      throw error;
    }
  }

  static async createBlog(blogData, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/blogs/admin`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(blogData)
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (parseError) {
          errorData = { message: `HTTP error! status: ${response.status}` };
        }
        
        // Create a more detailed error with all available information
        const error = new Error(errorData.message || `HTTP error! status: ${response.status}`);
        error.status = response.status;
        error.errors = errorData.errors;
        error.missingFields = errorData.missingFields;
        error.field = errorData.field;
        throw error;
      }

      const data = await response.json();
      return data;
    } catch (error) {
      // Check if it's a connection error
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                               error.message?.includes('ERR_CONNECTION_REFUSED') ||
                               error.message?.includes('NetworkError') ||
                               error.message?.includes('ERR_NETWORK');
      
      if (isConnectionError) {
        throw new Error('Cannot connect to server. Please ensure the backend server is running on port 5000.');
      }
      
      console.error('Error creating blog:', error);
      throw error;
    }
  }

  static async updateBlog(id, blogData, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/blogs/admin/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(blogData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                               error.message?.includes('ERR_CONNECTION_REFUSED') ||
                               error.message?.includes('NetworkError') ||
                               error.message?.includes('ERR_NETWORK');
      
      if (isConnectionError) {
        throw new Error('Cannot connect to server. Please ensure the backend server is running on port 5000.');
      }
      
      console.error('Error updating blog:', error);
      throw error;
    }
  }

  static async deleteBlog(id, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/blogs/admin/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                               error.message?.includes('ERR_CONNECTION_REFUSED') ||
                               error.message?.includes('NetworkError') ||
                               error.message?.includes('ERR_NETWORK');
      
      if (isConnectionError) {
        throw new Error('Cannot connect to server. Please ensure the backend server is running on port 5000.');
      }
      
      console.error('Error deleting blog:', error);
      throw error;
    }
  }
}

export default BlogService;

