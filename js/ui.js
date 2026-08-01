window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the UI module.
 */
function registerUiModule(namespace) {
  const DEFAULT_COLORS = ["#68f5ff", "#ffd466", "#ff69d2", "#74f0a8", "#a56cff", "#ff8a5c", "#7dd3fc", "#f472b6"];

  /**
   * Owns DOM reads and writes for the game.
   */
  class GameUI {
    /**
     * Creates and caches all UI references.
     */
    constructor() {
      this.elements = this.getElements();
    }

    /**
     * Collects the DOM elements used by the UI.
     */
    getElements() {
      return {
        startScreen: document.querySelector("#startScreen"),
        gameScreen: document.querySelector("#gameScreen"),
        setupForm: document.querySelector("#setupForm"),
        openSetupButton: document.querySelector("#openSetupButton"),
        continueGameButton: document.querySelector("#continueGameButton"),
        settingsButton: document.querySelector("#settingsButton"),
        gameSettingsButton: document.querySelector("#gameSettingsButton"),
        backButton: document.querySelector("#backButton"),
        playerCountInput: document.querySelector("#playerCountInput"),
        playerCountLabel: document.querySelector("#playerCountLabel"),
        playerForms: document.querySelector("#playerForms"),
        statusText: document.querySelector("#statusText"),
        currentPlayerText: document.querySelector("#currentPlayerText"),
        rollDiceButton: document.querySelector("#rollDiceButton"),
        diceValue: document.querySelector("#diceValue"),
        diceMessage: document.querySelector("#diceMessage"),
        cardPanel: document.querySelector("#cardPanel"),
        cardTypeText: document.querySelector("#cardTypeText"),
        cardTitleText: document.querySelector("#cardTitleText"),
        cardDescriptionText: document.querySelector("#cardDescriptionText"),
        cardEffectText: document.querySelector("#cardEffectText"),
        playerSummary: document.querySelector("#playerSummary"),
        muteButton: document.querySelector("#muteButton"),
        volumeSlider: document.querySelector("#volumeSlider"),
        volumeValue: document.querySelector("#volumeValue"),
        installAppButton: document.querySelector("#installAppButton")
      };
    }

    /**
     * Binds high-level UI events to game callbacks.
     */
    bind(callbacks) {
      this.elements.openSetupButton.addEventListener("click", callbacks.onOpenSetup);
      this.elements.settingsButton.addEventListener("click", callbacks.onOpenSetup);
      this.elements.gameSettingsButton.addEventListener("click", callbacks.onSettings);
      this.elements.backButton.addEventListener("click", callbacks.onBack);
      this.elements.rollDiceButton.addEventListener("click", callbacks.onRoll);
      this.elements.continueGameButton.addEventListener("click", callbacks.onContinue);
      this.elements.setupForm.addEventListener("submit", (event) => {
        event.preventDefault();
        callbacks.onStart(this.getPlayerSetup());
      });
      this.elements.playerCountInput.addEventListener("change", () => {
        this.renderPlayerForms(Number(this.elements.playerCountInput.value));
      });
      this.elements.muteButton.addEventListener("click", callbacks.onMute);
      this.elements.volumeSlider.addEventListener("input", () => {
        callbacks.onVolume(Number(this.elements.volumeSlider.value) / 100);
      });
    }

    /**
     * Shows the player setup panel.
     */
    showSetup() {
      this.elements.setupForm.hidden = false;
    }

    /**
     * Hides the setup panel.
     */
    hideSetup() {
      this.elements.setupForm.hidden = true;
    }

    /**
     * Shows the start screen.
     */
    showStart() {
      this.elements.startScreen.hidden = false;
      this.elements.gameScreen.hidden = true;
    }

    /**
     * Shows the game screen.
     */
    showGame() {
      this.elements.startScreen.hidden = true;
      this.elements.gameScreen.hidden = false;
    }

    /**
     * Shows or hides the continue button.
     */
    setContinueVisible(isVisible) {
      this.elements.continueGameButton.hidden = !isVisible;
    }

    /**
     * Renders player editor rows.
     */
    renderPlayerForms(playerCount = 2) {
      const safeCount = Math.max(2, Math.min(8, Number(playerCount) || 2));

      this.elements.playerCountInput.value = String(safeCount);
      this.elements.playerCountLabel.textContent = `${safeCount} spelers`;
      this.elements.playerForms.replaceChildren();

      for (let index = 0; index < safeCount; index += 1) {
        this.elements.playerForms.append(this.createPlayerEditor(index));
      }
    }

    /**
     * Creates one player editor row.
     */
    createPlayerEditor(index) {
      const wrapper = document.createElement("section");
      const nameLabel = document.createElement("label");
      const nameText = document.createElement("span");
      const nameInput = document.createElement("input");
      const colorLabel = document.createElement("label");
      const colorText = document.createElement("span");
      const colorInput = document.createElement("input");

      wrapper.className = "player-editor";
      nameLabel.className = "field";
      colorLabel.className = "field";
      nameText.textContent = `Speler ${index + 1}`;
      nameInput.type = "text";
      nameInput.name = `player-name-${index}`;
      nameInput.maxLength = 24;
      nameInput.value = `Speler ${index + 1}`;
      colorText.textContent = "Kleur";
      colorInput.type = "color";
      colorInput.name = `player-color-${index}`;
      colorInput.value = DEFAULT_COLORS[index] || DEFAULT_COLORS[0];
      nameLabel.append(nameText, nameInput);
      colorLabel.append(colorText, colorInput);
      wrapper.append(nameLabel, colorLabel);
      return wrapper;
    }

    /**
     * Reads player setup rows.
     */
    getPlayerSetup() {
      return [...this.elements.playerForms.querySelectorAll(".player-editor")].map((row, index) => {
        const nameInput = row.querySelector("input[type='text']");
        const colorInput = row.querySelector("input[type='color']");

        return {
          id: index + 1,
          name: nameInput.value,
          color: colorInput.value
        };
      });
    }

    /**
     * Updates the status text.
     */
    setStatus(message) {
      this.elements.statusText.textContent = message;
    }

    /**
     * Updates the active player label.
     */
    setCurrentPlayer(player) {
      this.elements.currentPlayerText.textContent = player ? `${player.name} is aan de beurt` : "Geen speler actief";
      this.elements.currentPlayerText.style.color = player ? player.color : "";
    }

    /**
     * Updates the dice message.
     */
    setDiceMessage(message) {
      this.elements.diceMessage.textContent = message;
    }

    /**
     * Updates the dice value.
     */
    setDiceValue(value) {
      this.elements.diceValue.textContent = String(value);
    }

    /**
     * Enables or disables rolling.
     */
    setRollEnabled(isEnabled) {
      this.elements.rollDiceButton.disabled = !isEnabled;
    }

    /**
     * Updates the visible card panel.
     */
    showCard(card) {
      if (!card) {
        this.clearCard();
        return;
      }

      this.elements.cardPanel.classList.remove("is-empty", "is-entering");
      void this.elements.cardPanel.offsetWidth;
      this.elements.cardPanel.classList.add("is-entering");
      this.elements.cardTypeText.textContent = card.type;
      this.elements.cardTitleText.textContent = card.titel;
      this.elements.cardDescriptionText.textContent = card.omschrijving;
      this.elements.cardEffectText.textContent = `Effect: ${card.actie} ${card.waarde}`;
    }

    /**
     * Clears the visible card panel.
     */
    clearCard() {
      this.elements.cardPanel.classList.add("is-empty");
      this.elements.cardTypeText.textContent = "Geen kaart";
      this.elements.cardTitleText.textContent = "Nog geen kaart getrokken";
      this.elements.cardDescriptionText.textContent = "Land op een speciaal vakje om een kaart te trekken.";
      this.elements.cardEffectText.textContent = "Effect: geen";
    }

    /**
     * Updates the player summary list.
     */
    renderPlayers(players, currentPlayerIndex) {
      this.elements.playerSummary.replaceChildren();
      players.forEach((player, index) => {
        this.elements.playerSummary.append(this.createPlayerSummaryItem(player, index === currentPlayerIndex));
      });
    }

    /**
     * Creates one player summary item.
     */
    createPlayerSummaryItem(player, isCurrent) {
      const item = document.createElement("li");
      const dot = document.createElement("span");
      const name = document.createElement("strong");
      const stats = document.createElement("span");

      item.className = isCurrent ? "is-current" : "";
      dot.className = "player-dot";
      dot.style.color = player.color;
      dot.style.background = player.color;
      name.textContent = player.name;
      stats.className = "player-stats";
      stats.textContent = `Vak ${player.position} | ${player.energy} energy | skip ${player.skipTurns}`;
      item.append(dot, name, stats);
      return item;
    }

    /**
     * Updates mute button state.
     */
    setMuteState(isMuted) {
      this.elements.muteButton.textContent = isMuted ? "Geluid uit" : "Geluid aan";
      this.elements.muteButton.setAttribute("aria-pressed", String(isMuted));
    }

    /**
     * Updates the volume label.
     */
    setVolume(value) {
      const percent = Math.round(value * 100);

      this.elements.volumeSlider.value = String(percent);
      this.elements.volumeValue.textContent = `${percent}%`;
    }

    /**
     * Shows a short hyperdrive star burst.
     */
    showHyperdriveEffect() {
      const effect = document.createElement("div");

      effect.className = "hyperdrive-burst";
      document.body.append(effect);
      window.setTimeout(() => effect.remove(), 800);
    }

    /**
     * Shows a winner banner and fireworks.
     */
    showWinner(player) {
      this.createFireworks();
      this.createWinnerBanner(player);
    }

    /**
     * Creates multiple firework particles.
     */
    createFireworks() {
      const layer = document.createElement("div");

      layer.className = "fireworks";
      for (let index = 0; index < 16; index += 1) {
        layer.append(this.createFirework(index));
      }

      document.body.append(layer);
      window.setTimeout(() => layer.remove(), 1800);
    }

    /**
     * Creates one firework particle.
     */
    createFirework(index) {
      const particle = document.createElement("span");
      const x = 12 + Math.random() * 76;
      const y = 12 + Math.random() * 72;

      particle.className = "firework";
      particle.style.left = `${x}%`;
      particle.style.top = `${y}%`;
      particle.style.animationDelay = `${index * 55}ms`;
      return particle;
    }

    /**
     * Creates the winner message.
     */
    createWinnerBanner(player) {
      const banner = document.createElement("section");
      const title = document.createElement("h2");
      const message = document.createElement("p");
      const button = document.createElement("button");

      banner.className = "winner-banner";
      title.textContent = `${player.name} wint!`;
      message.textContent = "De laatste sector is bereikt.";
      button.className = "button button-primary";
      button.type = "button";
      button.textContent = "Nieuw spel";
      button.addEventListener("click", () => {
        banner.remove();
        this.showStart();
        this.showSetup();
      });
      banner.append(title, message, button);
      document.body.append(banner);
    }
  }

  namespace.GameUI = GameUI;
}

registerUiModule(window.GameFoundation);
