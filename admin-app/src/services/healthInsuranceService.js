const API_BASE_URL = 'http://localhost:5000/api';

class HealthInsuranceService {
  static getHeaders() {
    // Check for adminToken first, fallback to token for compatibility
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  static async getAllPolicies(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);
      if (params.status) queryParams.append('status', params.status);
      if (params.policyType) queryParams.append('policyType', params.policyType);
      if (params.search) queryParams.append('search', params.search);

      const response = await fetch(`${API_BASE_URL}/health-insurance?${queryParams}`, {
        headers: this.getHeaders(),
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      // Handle 503 Service Unavailable - backend returns empty data structure
      if (response.status === 503) {
        try {
          const errorData = await response.json();
          // Return the structure with data property to match normal response format
          return errorData.data ? { data: errorData.data } : { data: { policies: [], totalPages: 0, currentPage: 1, total: 0 } };
        } catch (parseError) {
          // If can't parse, return default empty structure with data property
          return { data: { policies: [], totalPages: 0, currentPage: 1, total: 0 } };
        }
      }

      if (!response.ok) {
        // For other error statuses (503 already handled above), return empty data structure
        return { data: { policies: [], totalPages: 0, currentPage: 1, total: 0 } };
      }

      const data = await response.json();
      return data;
    } catch (error) {
      // Check if it's a connection error or timeout
      const isConnectionError = error.message?.includes('Failed to fetch') || 
                               error.message?.includes('ERR_CONNECTION_REFUSED') ||
                               error.message?.includes('NetworkError') ||
                               error.message?.includes('ERR_NETWORK') ||
                               error.name === 'AbortError' ||
                               error.message?.includes('timeout');
      
      if (isConnectionError) {
        // Return empty structure silently for connection errors
        return { data: { policies: [], totalPages: 0, currentPage: 1, total: 0 } };
      }
      
      // Only log non-connection errors in development
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching health insurance policies:', error);
      }
      // Return empty structure for other errors instead of throwing
      return { data: { policies: [], totalPages: 0, currentPage: 1, total: 0 } };
    }
  }

  static async getPolicyById(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/health-insurance/${id}`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching policy:', error);
      throw error;
    }
  }

  static async createPolicy(policyData, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/health-insurance`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(policyData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating policy:', error);
      throw error;
    }
  }

  static async updatePolicy(id, policyData, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/health-insurance/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(policyData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating policy:', error);
      throw error;
    }
  }

  static async deletePolicy(id, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/health-insurance/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting policy:', error);
      throw error;
    }
  }
}

export default HealthInsuranceService;

