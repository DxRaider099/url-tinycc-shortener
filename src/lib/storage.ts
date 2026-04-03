import type { UserCredentials, ShortenHistoryItem, StorageData } from './types';

const STORAGE_KEYS = {
  CREDENTIALS: 'tinycc_credentials',
  HISTORY: 'tinycc_history',
} as const;

class StorageService {
  async getCredentials(): Promise<UserCredentials | null> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.CREDENTIALS);
      return result[STORAGE_KEYS.CREDENTIALS] || null;
    } catch (error) {
      console.error('Erreur lors de la récupération des credentials:', error);
      return null;
    }
  }

  async saveCredentials(credentials: UserCredentials): Promise<boolean> {
    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.CREDENTIALS]: credentials,
      });
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des credentials:', error);
      return false;
    }
  }

  async clearCredentials(): Promise<boolean> {
    try {
      await chrome.storage.local.remove(STORAGE_KEYS.CREDENTIALS);
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression des credentials:', error);
      return false;
    }
  }

  async hasCredentials(): Promise<boolean> {
    const credentials = await this.getCredentials();
    return credentials !== null && 
           credentials.username.length > 0 && 
           credentials.apiKey.length > 0;
  }

  async getHistory(): Promise<ShortenHistoryItem[]> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.HISTORY);
      return result[STORAGE_KEYS.HISTORY] || [];
    } catch (error) {
      console.error('Erreur lors de la récupération de l\'historique:', error);
      return [];
    }
  }

  async addToHistory(item: Omit<ShortenHistoryItem, 'createdAt'>): Promise<boolean> {
    try {
      const history = await this.getHistory();
      const newItem: ShortenHistoryItem = {
        ...item,
        createdAt: Date.now(),
      };
      
      // Garder seulement les 50 derniers éléments
      const updatedHistory = [newItem, ...history].slice(0, 50);
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.HISTORY]: updatedHistory,
      });
      return true;
    } catch (error) {
      console.error('Erreur lors de l\'ajout à l\'historique:', error);
      return false;
    }
  }

  async clearHistory(): Promise<boolean> {
    try {
      await chrome.storage.local.remove(STORAGE_KEYS.HISTORY);
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression de l\'historique:', error);
      return false;
    }
  }

  async getAllData(): Promise<StorageData> {
    try {
      const result = await chrome.storage.local.get(null);
      return {
        credentials: result[STORAGE_KEYS.CREDENTIALS],
        history: result[STORAGE_KEYS.HISTORY] || [],
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des données:', error);
      return { history: [] };
    }
  }

  async clearAllData(): Promise<boolean> {
    try {
      await chrome.storage.local.clear();
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression des données:', error);
      return false;
    }
  }
}

export const storage = new StorageService();