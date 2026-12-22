const API_BASE_URL = 'http://localhost:5000/api';

class AnalyticsService {
  static getHeaders() {
    // Check for adminToken first, fallback to token for compatibility
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  static async getAnalytics(period = '30d', type = null) {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('period', period);
      if (type) queryParams.append('type', type);

      const response = await fetch(`${API_BASE_URL}/admin/analytics?${queryParams}`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching analytics:', error);
      throw error;
    }
  }

  static async getUserActivity(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);
      if (params.userId) queryParams.append('userId', params.userId);
      if (params.action) queryParams.append('action', params.action);

      const response = await fetch(`${API_BASE_URL}/admin/user-activity?${queryParams}`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching user activity:', error);
      throw error;
    }
  }

  static async getDashboardStats() {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw error;
    }
  }
}

export default AnalyticsService;

