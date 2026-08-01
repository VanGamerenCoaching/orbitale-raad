window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the player module.
 */
function registerPlayerModule(namespace) {
  /**
   * Represents one player.
   */
  class Player {
    /**
     * Creates a player with safe defaults.
     */
    constructor({ id = 1, name = "Speler", color = "#6ee7d8", position = 1, energy = 10, skipTurns = 0, specialPower = null, energyMultiplier = 1, boardSize = 80 } = {}) {
      this.id = this.normalizeInteger(id, 1);
      this.name = this.normalizeName(name);
      this.color = this.normalizeColor(color);
      this.boardSize = this.normalizeInteger(boardSize, 80);
      this.position = this.clampPosition(position);
      this.energy = Math.max(0, Number(energy) || 0);
      this.skipTurns = Math.max(0, this.normalizeInteger(skipTurns, 0));
      this.specialPower = specialPower;
      this.energyMultiplier = Math.max(1, Number(energyMultiplier) || 1);
    }

    /**
     * Moves the player across the board.
     */
    move(steps) {
      this.position = this.clampPosition(this.position + Number(steps || 0));
      return this.position;
    }

    /**
     * Adds energy and consumes a temporary multiplier.
     */
    addEnergy(amount) {
      this.energy += Math.max(0, Number(amount) || 0) * this.energyMultiplier;
      this.energyMultiplier = 1;
      return this.energy;
    }

    /**
     * Removes energy without going below zero.
     */
    removeEnergy(amount) {
      this.energy = Math.max(0, this.energy - Math.max(0, Number(amount) || 0));
      return this.energy;
    }

    /**
     * Queues skipped turns.
     */
    skipTurn(turns = 1) {
      this.skipTurns += Math.max(0, this.normalizeInteger(turns, 0));
      return this.skipTurns;
    }

    /**
     * Consumes one skipped turn.
     */
    consumeSkippedTurn() {
      if (this.skipTurns <= 0) return false;
      this.skipTurns -= 1;
      return true;
    }

    /**
     * Repairs queued skipped turns.
     */
    reduceSkippedTurns(turns = 1) {
      this.skipTurns = Math.max(0, this.skipTurns - Math.max(0, this.normalizeInteger(turns, 0)));
      return this.skipTurns;
    }

    /**
     * Sets the next energy multiplier.
     */
    setEnergyMultiplier(multiplier) {
      this.energyMultiplier = Math.max(1, Number(multiplier) || 1);
      return this.energyMultiplier;
    }

    /**
     * Resets this player.
     */
    reset() {
      this.position = 1;
      this.energy = 10;
      this.skipTurns = 0;
      this.specialPower = null;
      this.energyMultiplier = 1;
    }

    /**
     * Keeps a value inside the board.
     */
    clampPosition(position) {
      return Math.min(this.boardSize, Math.max(1, this.normalizeInteger(position, 1)));
    }

    /**
     * Normalizes integer input.
     */
    normalizeInteger(value, fallback) {
      return Math.round(Number(value) || fallback);
    }

    /**
     * Normalizes a player name.
     */
    normalizeName(name) {
      const cleanName = String(name || "").trim();
      return cleanName || "Speler";
    }

    /**
     * Normalizes hex color input.
     */
    normalizeColor(color) {
      const cleanColor = String(color || "").trim();
      return /^#[0-9a-f]{6}$/i.test(cleanColor) ? cleanColor : "#6ee7d8";
    }

    /**
     * Serializes this player.
     */
    toJSON() {
      return {
        id: this.id,
        name: this.name,
        color: this.color,
        position: this.position,
        energy: this.energy,
        skipTurns: this.skipTurns,
        specialPower: this.specialPower,
        energyMultiplier: this.energyMultiplier
      };
    }
  }

  namespace.Player = Player;
}

registerPlayerModule(window.GameFoundation);
