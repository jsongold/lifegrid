/**
 * Storage abstraction for LifeGrid.
 * Provides an async-compatible API backed by localStorage.
 * Attached to window.storage so the App component can use it directly.
 */
const storage = {
  async get(key) {
    try {
      const value = localStorage.getItem(key);
      if (value === null) return null;
      return { value };
    } catch {
      return null;
    }
  },

  async set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage full or unavailable — silently fail
    }
  },

  async remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Silently fail
    }
  },
};

window.storage = storage;

export default storage;
