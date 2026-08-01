window.GameFoundation = window.GameFoundation || {};

/**
 * Registers and starts the main game module.
 */
function registerGameModule(namespace) {
  const MOVE_DELAY_MS = 150;

  /**
   * Coordinates players, board, cards, sound, PWA and UI.
   */
  class Game {
    /**
     * Creates the full game application.
     */
    constructor() {
      this.ui = new namespace.GameUI();
      this.storage = new namespace.StorageManager();
      this.soundManager = new namespace.SoundManager();
      this.cardManager = new namespace.CardManager();
      this.board = new namespace.Board(document.querySelector("#gameBoard"));
      this.dice = new namespace.Dice({
        buttonElement: this.ui.elements.rollDiceButton,
        valueElement: this.ui.elements.diceValue,
        messageElement: this.ui.elements.diceMessage,
        soundManager: this.soundManager
      });
      this.pwa = new namespace.PwaManager(this.ui.elements.installAppButton);
      this.players = [];
      this.planets = [];
      this.currentPlayerIndex = 0;
      this.isBusy = false;
      this.isFinished = false;
    }

    /**
     * Boots the game.
     */
    async init() {
      await this.loadData();
      this.board.create(this.planets);
      this.bindUi();
      this.pwa.init();
      this.ui.renderPlayerForms(2);
      this.restoreSoundSettings();
      this.ui.setContinueVisible(this.storage.hasSave());
      this.ui.setStatus("Kies spelers en start een nieuwe missie.");
    }

    /**
     * Loads JSON data needed by the game.
     */
    async loadData() {
      const [cards, planets] = await Promise.all([this.cardManager.load(), this.loadPlanets()]);

      this.cardManager.setCards(cards);
      this.planets = planets;
    }

    /**
     * Loads planet data.
     */
    async loadPlanets() {
      const response = await fetch("./data/planets.json");
      const data = await response.json();

      return Array.isArray(data.planets) ? data.planets : [];
    }

    /**
     * Connects UI events to game behavior.
     */
    bindUi() {
      this.ui.bind({
        onOpenSetup: () => this.openSetup(),
        onBack: () => this.closeSetup(),
        onStart: (players) => this.startNewGame(players),
        onRoll: () => this.takeTurn(),
        onSettings: () => this.showGameSettings(),
        onContinue: () => this.continueGame(),
        onMute: () => this.toggleMute(),
        onVolume: (volume) => this.setVolume(volume)
      });

      document.addEventListener("click", (event) => this.playButtonSound(event));
    }

    /**
     * Opens the setup panel.
     */
    openSetup() {
      this.ui.showSetup();
      this.soundManager.play("button");
    }

    /**
     * Closes the setup panel.
     */
    closeSetup() {
      this.ui.hideSetup();
      this.soundManager.play("button");
    }

    /**
     * Starts a new game from setup data.
     */
    startNewGame(playerSetups) {
      this.players = playerSetups.map((playerSetup) => new namespace.Player({ ...playerSetup, boardSize: this.board.tileCount }));
      this.currentPlayerIndex = 0;
      this.isFinished = false;
      this.board.create(this.planets);
      this.ui.showGame();
      this.ui.clearCard();
      this.renderGame();
      this.saveGame();
      this.ui.setStatus("Missie gestart. Bereik vak 80.");
      this.soundManager.play("button");
    }

    /**
     * Continues a saved game.
     */
    continueGame() {
      const state = this.storage.load();

      if (!state) {
        this.ui.setStatus("Er is nog geen opgeslagen spel.");
        return;
      }

      this.players = state.players.map((playerData) => new namespace.Player({ ...playerData, boardSize: this.board.tileCount }));
      this.currentPlayerIndex = state.currentPlayerIndex || 0;
      this.isFinished = Boolean(state.isFinished);
      this.cardManager.setCards(state.cards);
      this.board.load(state.board, this.planets);
      this.ui.showGame();
      this.renderGame();
      this.ui.setStatus("Opgeslagen spel geladen.");
    }

    /**
     * Handles one player turn.
     */
    async takeTurn() {
      if (this.isBusy || this.isFinished || this.players.length === 0) return;

      const player = this.getCurrentPlayer();

      if (player.consumeSkippedTurn()) {
        this.ui.setDiceMessage(`${player.name} slaat deze beurt over.`);
        this.nextTurn();
        return;
      }

      this.isBusy = true;
      this.ui.setRollEnabled(false);

      const rollValue = await this.dice.roll();
      if (rollValue) {
        await this.movePlayer(player, rollValue);
        this.ui.setDiceMessage(`${player.name} gooide ${rollValue}.`);
        if (!this.isFinished) {
          await this.resolveLanding(player);
        }
      }

      if (!this.isFinished) {
        this.nextTurn();
      }

      this.isBusy = false;
      this.ui.setRollEnabled(!this.isFinished);
    }

    /**
     * Moves a player smoothly over multiple tiles.
     */
    async movePlayer(player, steps) {
      const direction = Math.sign(steps);
      const stepCount = Math.abs(steps);

      for (let index = 0; index < stepCount; index += 1) {
        if (this.isFinished) break;
        player.move(direction);
        this.renderGame();
        this.checkWinner(player);
        await this.wait(MOVE_DELAY_MS);
      }
    }

    /**
     * Resolves the tile a player lands on.
     */
    async resolveLanding(player) {
      const tile = this.board.getTile(player.position);

      await this.resolveTileAction(player, tile);
      this.renderGame();
      this.saveGame();
    }

    /**
     * Runs the action for one tile type.
     */
    async resolveTileAction(player, tile) {
      switch (tile.type) {
        case "normal":
          player.addEnergy(1);
          this.ui.setStatus(`${player.name} stabiliseert op een normaal vakje en krijgt 1 energy.`);
          break;
        case "planet":
          await this.applyPlanet(player, tile.planet);
          break;
        case "jedi":
        case "sith":
        case "hyperdrive":
        case "asteroid":
        case "cantina":
        case "repair":
        case "bounty":
          await this.drawAndApplyCard(player, tile.type);
          break;
        default:
          this.ui.setStatus(`${player.name} landt op een onbekend vakje.`);
          break;
      }
    }

    /**
     * Applies a planet effect.
     */
    async applyPlanet(player, planet) {
      if (!planet) {
        this.ui.setStatus(`${player.name} ontdekt een lege planeetsector.`);
        return;
      }

      this.ui.showCard({
        titel: planet.naam,
        omschrijving: planet.beschrijving,
        actie: planet.effect.actie,
        waarde: planet.effect.waarde,
        type: "planet"
      });
      await this.applyAction(player, planet.effect.actie, planet.effect.waarde, planet.naam);
      this.ui.setStatus(`${player.name} bezoekt ${planet.naam}. ${planet.effect.omschrijving}`);
    }

    /**
     * Draws a card for a tile type and applies it.
     */
    async drawAndApplyCard(player, type) {
      const card = this.cardManager.draw(type);

      if (!card) {
        this.ui.setStatus("Er zijn geen kaarten beschikbaar.");
        return;
      }

      if (type === "hyperdrive") {
        this.ui.showHyperdriveEffect();
        this.soundManager.play("hyperdrive");
      }

      this.ui.showCard(card);
      this.soundManager.play("card");
      await this.applyAction(player, card.actie, card.waarde, card.titel);
      this.ui.setStatus(`${player.name} trekt ${card.titel}.`);
    }

    /**
     * Applies a reusable action by name.
     */
    async applyAction(player, action, value, source) {
      switch (action) {
        case "addEnergy":
          player.addEnergy(value);
          break;
        case "removeEnergy":
          player.removeEnergy(value);
          break;
        case "skipTurn":
          player.skipTurn(value);
          break;
        case "repairSkip":
          player.reduceSkippedTurns(value);
          break;
        case "moveForward":
          await this.movePlayer(player, value);
          break;
        case "moveBackward":
          await this.movePlayer(player, -value);
          break;
        case "doubleNextEnergy":
          player.setEnergyMultiplier(2);
          break;
        case "setSpecialPower":
          player.specialPower = source || "Speciale kracht";
          break;
        case "clearSpecialPower":
          player.specialPower = null;
          break;
        case "nothing":
          break;
        default:
          console.warn(`Onbekende actie: ${action}`);
          break;
      }
    }

    /**
     * Checks whether a player has won.
     */
    checkWinner(player) {
      if (player.position < this.board.tileCount || this.isFinished) return;

      this.isFinished = true;
      this.storage.clear();
      this.ui.setStatus(`${player.name} heeft de laatste sector bereikt.`);
      this.ui.showWinner(player);
      this.soundManager.play("win");
    }

    /**
     * Advances to the next player.
     */
    nextTurn() {
      this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
      this.renderGame();
      this.saveGame();
    }

    /**
     * Renders all changing game UI.
     */
    renderGame() {
      const currentPlayer = this.getCurrentPlayer();

      this.board.render(this.players);
      this.ui.setCurrentPlayer(currentPlayer);
      this.ui.renderPlayers(this.players, this.currentPlayerIndex);
    }

    /**
     * Returns the active player.
     */
    getCurrentPlayer() {
      return this.players[this.currentPlayerIndex] || null;
    }

    /**
     * Persists the full game state.
     */
    saveGame() {
      if (this.players.length === 0 || this.isFinished) return;

      this.storage.save({
        players: this.players.map((player) => player.toJSON()),
        currentPlayerIndex: this.currentPlayerIndex,
        board: this.board.tiles,
        cards: this.cardManager.toJSON(),
        sound: this.soundManager.toJSON(),
        isFinished: this.isFinished,
        savedAt: new Date().toISOString()
      });
      this.ui.setContinueVisible(true);
    }

    /**
     * Restores saved sound settings.
     */
    restoreSoundSettings() {
      const state = this.storage.load();
      const sound = state && state.sound ? state.sound : { volume: 0.65, isMuted: false };

      this.soundManager.setVolume(sound.volume);
      this.soundManager.setMuted(sound.isMuted);
      this.ui.setVolume(this.soundManager.volume);
      this.ui.setMuteState(this.soundManager.isMuted);
    }

    /**
     * Toggles sound mute state.
     */
    toggleMute() {
      const isMuted = this.soundManager.toggleMute();

      this.ui.setMuteState(isMuted);
      this.saveGame();
    }

    /**
     * Sets sound volume.
     */
    setVolume(volume) {
      this.soundManager.setVolume(volume);
      this.ui.setVolume(this.soundManager.volume);
      this.saveGame();
    }

    /**
     * Plays a click sound for normal buttons.
     */
    playButtonSound(event) {
      const button = event.target.closest("button");

      if (button && button.id !== "rollDiceButton") {
        this.soundManager.play("button");
      }
    }

    /**
     * Shows settings info during a running game.
     */
    showGameSettings() {
      this.ui.setStatus("Gebruik de knoppen bovenin voor geluid en installatie. Je spel wordt automatisch opgeslagen.");
      this.soundManager.play("button");
    }

    /**
     * Waits for a number of milliseconds.
     */
    wait(milliseconds) {
      return new Promise((resolve) => {
        window.setTimeout(resolve, milliseconds);
      });
    }
  }

  /**
   * Starts the app after DOM parsing.
   */
  function startApp() {
    const game = new Game();

    game.init().catch((error) => {
      console.error("De game kon niet starten.", error);
    });
  }

  document.addEventListener("DOMContentLoaded", startApp);
  namespace.Game = Game;
}

registerGameModule(window.GameFoundation);
