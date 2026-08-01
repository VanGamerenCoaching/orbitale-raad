window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the storage module.
 */
function registerStorageModule(namespace) {
  const STORAGE_KEY = "orbitale-raad-save-v1";

  /**
   * Persists the complete game state in LocalStorage.
   */
  class StorageManager {
    /**
     * Saves the game state.
     */
    save(state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch (error) {
        console.warn("Opslaan is mislukt.", error);
        return false;
      }
    }

    /**
     * Loads the game state.
     */
    load() {
      try {
        const rawState = localStorage.getItem(STORAGE_KEY);

        return rawState ? JSON.parse(rawState) : null;
      } catch (error) {
        console.warn("Laden is mislukt.", error);
        return null;
      }
    }

    /**
     * Returns whether a saved game exists.
     */
    hasSave() {
      return Boolean(this.load());
    }

    /**
     * Removes the saved game.
     */
    clear() {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  namespace.StorageManager = StorageManager;
}

registerStorageModule(window.GameFoundation);
