const API_BASE_URL = 'http://localhost:5000/api';

class PlanService {
  static getHeaders() {
    // Check for adminToken first, fallback to token for compatibility
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  static async getAllPlans(filters = {}) {
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.subcategory) queryParams.append('subcategory', filters.subcategory);
      if (filters.riskometer) queryParams.append('riskometer', filters.riskometer);
      if (filters.search) queryParams.append('search', filters.search);
      if (filters.sortBy) queryParams.append('sortBy', filters.sortBy);
      
      const response = await fetch(`${API_BASE_URL}/plans?${queryParams}`, {
        signal: AbortSignal.timeout(10000)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching plans:', error);
      if (error.name === 'AbortError') {
        throw new Error('Request timeout - server may be unavailable');
      }
      throw error;
    }
  }

  static async getPlanById(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/plans/${id}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching plan:', error);
      throw error;
    }
  }

  static async createPlan(planData, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/plans`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(planData)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating plan:', error);
      throw error;
    }
  }

  static async updatePlan(id, planData, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/plans/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(planData)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating plan:', error);
      throw error;
    }
  }

  static async deletePlan(id, token) {
    try {
      const response = await fetch(`${API_BASE_URL}/plans/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting plan:', error);
      throw error;
    }
  }
}

export default PlanService;

