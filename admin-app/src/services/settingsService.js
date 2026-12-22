const API_BASE_URL = 'http://localhost:5000/api';

class SettingsService {
  static getHeaders() {
    // Check for adminToken first, fallback to token for compatibility
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  static async getSettings() {
    try {
      const response = await fetch(`${API_BASE_URL}/settings`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching settings:', error);
      throw error;
    }
  }

  static async getSettingsByCategory(category) {
    try {
      const response = await fetch(`${API_BASE_URL}/settings/category/${category}`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching settings by category:', error);
      throw error;
    }
  }

  static async updateSettings(settingsData) {
    try {
      const response = await fetch(`${API_BASE_URL}/settings`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(settingsData)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating settings:', error);
      throw error;
    }
  }

  static async updateSettingField(field, value) {
    try {
      const response = await fetch(`${API_BASE_URL}/settings/field`, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify({ field, value })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating setting field:', error);
      throw error;
    }
  }

  static async resetSettings() {
    try {
      const response = await fetch(`${API_BASE_URL}/settings/reset`, {
        method: 'POST',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error resetting settings:', error);
      throw error;
    }
  }

  static async getSettingsHistory() {
    try {
      const response = await fetch(`${API_BASE_URL}/settings/history`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching settings history:', error);
      throw error;
    }
  }
}

export default SettingsService;

