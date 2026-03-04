import { API_BASE_URL } from '../constants/api';

export interface Advertisement {
  id: number;
  title: string;
  description?: string;
  image_url?: string;
  gradient_colors: string[];
  text_color: string;
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}

export const advertisementService = {
  // Get all active advertisements
  async getAdvertisements(): Promise<Advertisement[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements`);
      if (!response.ok) throw new Error('Failed to fetch advertisements');
      return await response.json();
    } catch (error) {
      console.error('Get advertisements error:', error);
      return [];
    }
  },

  // Get all advertisements (including inactive)
  async getAllAdvertisements(): Promise<Advertisement[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements/all`);
      if (!response.ok) throw new Error('Failed to fetch advertisements');
      return await response.json();
    } catch (error) {
      console.error('Get all advertisements error:', error);
      return [];
    }
  },

  // Create advertisement
  async createAdvertisement(data: Partial<Advertisement>): Promise<Advertisement> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create advertisement');
      }
      
      const result = await response.json();
      return result.data;
    } catch (error: any) {
      console.error('Create advertisement error:', error);
      throw error;
    }
  },

  // Update advertisement
  async updateAdvertisement(id: number, data: Partial<Advertisement>): Promise<Advertisement> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update advertisement');
      }
      
      const result = await response.json();
      return result.data;
    } catch (error: any) {
      console.error('Update advertisement error:', error);
      throw error;
    }
  },

  // Delete advertisement
  async deleteAdvertisement(id: number): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete advertisement');
      }
    } catch (error: any) {
      console.error('Delete advertisement error:', error);
      throw error;
    }
  },

  // Toggle advertisement active status
  async toggleAdvertisement(id: number): Promise<Advertisement> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to toggle advertisement');
      }
      
      const result = await response.json();
      return result.data;
    } catch (error: any) {
      console.error('Toggle advertisement error:', error);
      throw error;
    }
  }
};
