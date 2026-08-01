window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the dice module.
 */
function registerDiceModule(namespace) {
  /**
   * Handles dice rolls and visible dice animation.
   */
  class Dice {
    /**
     * Creates a dice controller.
     */
    constructor({ buttonElement, valueElement, messageElement, soundManager }) {
      this.buttonElement = buttonElement;
      this.valueElement = valueElement;
      this.messageElement = messageElement;
      this.soundManager = soundManager;
      this.isRolling = false;
    }

    /**
     * Rolls the dice with animation.
     */
    async roll() {
      if (this.isRolling) return null;

      this.isRolling = true;
      this.setDisabled(true);
      this.buttonElement.classList.add("is-rolling");
      this.soundManager.play("dice");

      const value = this.getRandomValue();
      await this.animate(value);

      this.buttonElement.classList.remove("is-rolling");
      this.setValue(value);
      this.setMessage(`Je gooide ${value}.`);
      this.isRolling = false;
      this.setDisabled(false);
      return value;
    }

    /**
     * Returns a random value between 1 and 6.
     */
    getRandomValue() {
      return Math.floor(Math.random() * 6) + 1;
    }

    /**
     * Animates changing dice values before landing.
     */
    animate(finalValue) {
      const startTime = performance.now();
      const duration = 820;

      return new Promise((resolve) => {
        const tick = (now) => {
          const elapsed = now - startTime;

          this.setValue(elapsed >= duration ? finalValue : this.getRandomValue());

          if (elapsed < duration) {
            requestAnimationFrame(tick);
            return;
          }

          resolve();
        };

        requestAnimationFrame(tick);
      });
    }

    /**
     * Updates the visible dice value.
     */
    setValue(value) {
      if (this.valueElement) {
        this.valueElement.textContent = String(value);
      }
    }

    /**
     * Updates the dice message.
     */
    setMessage(message) {
      if (this.messageElement) {
        this.messageElement.textContent = message;
      }
    }

    /**
     * Toggles dice interaction.
     */
    setDisabled(isDisabled) {
      if (this.buttonElement) {
        this.buttonElement.disabled = isDisabled;
      }
    }
  }

  namespace.Dice = Dice;
}

registerDiceModule(window.GameFoundation);
