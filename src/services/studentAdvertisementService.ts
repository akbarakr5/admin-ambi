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

let onAdvertisementsChangeCallback: ((ads: Advertisement[]) => void) | null = null;

export const studentAdvertisementService = {
  // Fetch advertisements from backend
  async getAdvertisements(): Promise<Advertisement[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/advertisements`);
      if (!response.ok) {
        console.warn('[StudentAds] Failed to fetch ads:', response.status);
        return [];
      }
      const data = await response.json();
      console.log('[StudentAds] Fetched advertisements:', data?.length || 0);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.warn('[StudentAds] Network error fetching advertisements:', error);
      return [];
    }
  },

  // Setup listener for advertisement updates
  setupListener(onUpdate: (ads: Advertisement[]) => void): () => void {
    console.log('[StudentAds] Setting up listener');
    onAdvertisementsChangeCallback = onUpdate;

    // Initial fetch
    this.getAdvertisements().then(ads => {
      if (ads.length > 0) {
        onUpdate(ads);
      }
    });

    return () => {
      console.log('[StudentAds] Cleaning up listener');
      onAdvertisementsChangeCallback = null;
    };
  },

  // Handle WebSocket messages for advertisement updates
  handleWebSocketMessage(data: any): void {
    if (data?.type === 'advertisement_update' && onAdvertisementsChangeCallback) {
      console.log('[StudentAds] Advertisement update via WebSocket:', data.action);
      
      // Refetch all advertisements when any change occurs
      this.getAdvertisements().then(ads => {
        onAdvertisementsChangeCallback?.(ads);
      });
    }
  },

  // Cleanup
  cleanup(): void {
    console.log('[StudentAds] Cleaning up service');
    onAdvertisementsChangeCallback = null;
  }
};
