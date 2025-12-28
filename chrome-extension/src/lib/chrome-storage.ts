/**
 * Chrome Storage API adapter for Supabase auth storage
 * Implements the same interface as AsyncStorage for Supabase compatibility
 */
export const chromeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key] || null);
      });
    });
  },

  setItem: async (key: string, value: string): Promise<void> => {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, () => {
        resolve();
      });
    });
  },

  removeItem: async (key: string): Promise<void> => {
    return new Promise((resolve) => {
      chrome.storage.local.remove([key], () => {
        resolve();
      });
    });
  },

  getAllKeys: async (): Promise<string[]> => {
    return new Promise((resolve) => {
      chrome.storage.local.get(null, (items) => {
        resolve(Object.keys(items || {}));
      });
    });
  },

  multiGet: async (keys: string[]): Promise<[string, string | null][]> => {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (items) => {
        resolve(keys.map((key) => [key, items[key] || null]));
      });
    });
  },

  multiSet: async (entries: [string, string][]): Promise<void> => {
    return new Promise((resolve) => {
      const items: Record<string, string> = {};
      entries.forEach(([key, value]) => {
        items[key] = value;
      });
      chrome.storage.local.set(items, () => {
        resolve();
      });
    });
  },

  multiRemove: async (keys: string[]): Promise<void> => {
    return new Promise((resolve) => {
      chrome.storage.local.remove(keys, () => {
        resolve();
      });
    });
  },
};

