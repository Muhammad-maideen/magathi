const API_BASE_URL = 'http://localhost:5000/api';

class ContactService {
  static getHeaders() {
    // Check for adminToken first, fallback to token for compatibility
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  static async getAllContacts() {
    try {
      const response = await fetch(`${API_BASE_URL}/contact/admin/all`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching contacts:', error);
      throw error;
    }
  }

  static async updateContactStatus(id, status) {
    try {
      const response = await fetch(`${API_BASE_URL}/contact/admin/${id}/status`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({ status })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating contact status:', error);
      throw error;
    }
  }

  static async deleteContact(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/contact/admin/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting contact:', error);
      throw error;
    }
  }
}

export default ContactService;

