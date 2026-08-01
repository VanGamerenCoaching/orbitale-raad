window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the card module.
 */
function registerCardsModule(namespace) {
  /**
   * Loads and draws game cards.
   */
  class CardManager {
    /**
     * Creates a card manager.
     */
    constructor(dataUrl = "./data/cards.json") {
      this.dataUrl = dataUrl;
      this.cards = [];
    }

    /**
     * Loads cards from JSON.
     */
    async load() {
      const response = await fetch(this.dataUrl);
      const data = await response.json();

      this.cards = Array.isArray(data.cards) ? data.cards : [];
      return this.cards;
    }

    /**
     * Restores saved cards or keeps the loaded set.
     */
    setCards(cards) {
      if (Array.isArray(cards) && cards.length > 0) {
        this.cards = cards;
      }
    }

    /**
     * Draws a random card, preferably by tile type.
     */
    draw(type) {
      const typedCards = this.cards.filter((card) => card.type === type);
      const availableCards = typedCards.length > 0 ? typedCards : this.cards;

      if (availableCards.length === 0) return null;

      return availableCards[Math.floor(Math.random() * availableCards.length)];
    }

    /**
     * Returns all loaded cards for saving.
     */
    toJSON() {
      return this.cards;
    }
  }

  namespace.CardManager = CardManager;
}

registerCardsModule(window.GameFoundation);
