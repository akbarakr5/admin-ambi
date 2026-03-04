// Service for student app to check pause status and listen for updates

import { API_BASE_URL } from '../constants/api';

let pauseCheckInterval: NodeJS.Timeout | null = null;
let onPauseChangeCallback: ((paused: boolean) => void) | null = null;

console.log('[PauseService] Initialized with API_BASE_URL:', API_BASE_URL);

export const pauseService = {
  // Check current pause status
  async getPauseStatus(): Promise<boolean> {
    const url = `${API_BASE_URL}/admin/pause-status`;
    try {
      console.log('[PauseService] Fetching pause status from:', url);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        console.warn('[PauseService] Pause status endpoint returned status:', response.status);
        return false;
      }
      
      const data = await response.json();
      console.log('[PauseService] Pause status fetched successfully:', data.paused);
      return data.paused || false;
    } catch (error) {
      console.warn('[PauseService] Network error fetching pause status:', {
        url,
        error: error instanceof Error ? error.message : String(error),
        type: error instanceof TypeError ? 'TypeError' : 'Other'
      });
      // Return false as default - app is not paused if we can't reach backend
      return false;
    }
  },

  // Setup WebSocket listener for pause events
  setupWebSocketListener(onStatusChange: (paused: boolean) => void): () => void {
    console.log('[PauseService] Setting up WebSocket listener');
    onPauseChangeCallback = onStatusChange;

    // Check pause status on setup (initial check)
    this.getPauseStatus().then(paused => {
      console.log('[PauseService] Initial pause status:', paused);
      onStatusChange(paused);
    }).catch(err => {
      console.log('[PauseService] Initial check failed, assuming not paused');
      onStatusChange(false);
    });

    // Check pause status every 10 seconds as a fallback
    pauseCheckInterval = setInterval(async () => {
      try {
        const paused = await this.getPauseStatus();
        onStatusChange(paused);
      } catch (error) {
        console.warn('[PauseService] Pause check interval error:', error);
      }
    }, 10000);

    return () => {
      console.log('[PauseService] Cleaning up listener');
      if (pauseCheckInterval) {
        clearInterval(pauseCheckInterval);
      }
      onPauseChangeCallback = null;
    };
  },

  // Call this from WebSocket message handler
  handleWebSocketMessage(data: any): void {
    if (data?.type === 'app_paused' && onPauseChangeCallback) {
      console.log('[PauseService] Pause status updated via WebSocket:', data.paused);
      onPauseChangeCallback(data.paused);
    }
  },

  // Cleanup
  cleanup(): void {
    console.log('[PauseService] Cleaning up service');
    if (pauseCheckInterval) {
      clearInterval(pauseCheckInterval);
    }
    onPauseChangeCallback = null;
  }
};
