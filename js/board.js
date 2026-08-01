window.GameFoundation = window.GameFoundation || {};

/**
 * Registers the board module.
 */
function registerBoardModule(namespace) {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const DEFAULT_TILE_COUNT = 80;
  const BOARD_VIEWBOX_SIZE = 1000;

  /**
   * Draws and stores the complete board.
   */
  class Board {
    /**
     * Creates a board renderer for one SVG element.
     */
    constructor(svgElement, tileCount = DEFAULT_TILE_COUNT) {
      this.svgElement = svgElement;
      this.tileCount = tileCount;
      this.tiles = [];
      this.planets = [];
    }

    /**
     * Builds a fresh deterministic board.
     */
    create(planets = []) {
      this.planets = planets;
      this.tiles = this.createTiles(planets);
      this.render([]);
      return this.tiles;
    }

    /**
     * Loads previously saved tiles into the board.
     */
    load(tiles = [], planets = []) {
      this.planets = planets;
      this.tiles = Array.isArray(tiles) && tiles.length === this.tileCount ? tiles : this.createTiles(planets);
      this.render([]);
      return this.tiles;
    }

    /**
     * Creates all tile records.
     */
    createTiles(planets) {
      const positions = this.createRoutePositions(this.tileCount);

      return positions.map((position, index) => {
        const number = index + 1;
        const type = this.getTileType(number);
        const planet = type === "planet" ? this.getPlanetForTile(planets, number) : null;

        return { number, type, planet, x: position.x, y: position.y };
      });
    }

    /**
     * Generates a closed route with four soft orbital sides.
     */
    createRoutePositions(tileCount) {
      const sideCount = tileCount / 4;
      const min = 84;
      const max = BOARD_VIEWBOX_SIZE - min;
      const positions = [];

      for (let index = 0; index < tileCount; index += 1) {
        const side = Math.floor(index / sideCount);
        const sideIndex = index % sideCount;
        const t = sideIndex / (sideCount - 1);
        const curve = Math.sin(t * Math.PI) * 46;

        positions.push(this.createSidePosition(side, t, curve, min, max));
      }

      return positions;
    }

    /**
     * Creates one coordinate on one side of the route.
     */
    createSidePosition(side, t, curve, min, max) {
      switch (side) {
        case 0:
          return { x: this.lerp(min, max, t), y: min + curve };
        case 1:
          return { x: max + curve, y: this.lerp(min, max, t) };
        case 2:
          return { x: this.lerp(max, min, t), y: max - curve };
        case 3:
          return { x: min - curve, y: this.lerp(max, min, t) };
        default:
          return { x: min, y: min };
      }
    }

    /**
     * Returns a type for a tile number.
     */
    getTileType(number) {
      if (number === 1 || number === this.tileCount) return "normal";
      if (number % 10 === 0) return "planet";
      if (number % 13 === 0) return "hyperdrive";
      if (number % 11 === 0) return "bounty";
      if (number % 9 === 0) return "sith";
      if (number % 8 === 0) return "repair";
      if (number % 7 === 0) return "jedi";
      if (number % 6 === 0) return "asteroid";
      if (number % 5 === 0) return "cantina";
      return "normal";
    }

    /**
     * Selects the planet linked to a planet tile.
     */
    getPlanetForTile(planets, number) {
      if (!Array.isArray(planets) || planets.length === 0) return null;

      const planetIndex = Math.floor(number / 10 - 1) % planets.length;
      return planets[planetIndex];
    }

    /**
     * Returns one tile by board position.
     */
    getTile(position) {
      return this.tiles.find((tile) => tile.number === position) || this.tiles[0];
    }

    /**
     * Renders the board and all players.
     */
    render(players = []) {
      if (!this.svgElement) return;

      this.clearSvg();
      this.prepareSvg();
      this.drawBackground();
      this.drawRoute();
      this.drawTiles(players);
      this.drawPlayers(players);
    }

    /**
     * Removes existing SVG children.
     */
    clearSvg() {
      this.svgElement.replaceChildren();
    }

    /**
     * Sets core SVG attributes.
     */
    prepareSvg() {
      this.svgElement.setAttribute("viewBox", `0 0 ${BOARD_VIEWBOX_SIZE} ${BOARD_VIEWBOX_SIZE}`);
      this.svgElement.setAttribute("preserveAspectRatio", "xMidYMid meet");
    }

    /**
     * Draws the dark board field.
     */
    drawBackground() {
      const background = this.createSvgElement("rect", {
        class: "board-bg",
        x: 22,
        y: 22,
        width: BOARD_VIEWBOX_SIZE - 44,
        height: BOARD_VIEWBOX_SIZE - 44,
        rx: 46
      });

      this.svgElement.append(background);
    }

    /**
     * Draws the route line under all tiles.
     */
    drawRoute() {
      const route = this.createSvgElement("polyline", {
        class: "route-line",
        points: this.tiles.map((tile) => `${tile.x},${tile.y}`).join(" ")
      });

      this.svgElement.append(route);
    }

    /**
     * Draws every tile group.
     */
    drawTiles(players) {
      const activePositions = new Set(players.map((player) => player.position));

      this.tiles.forEach((tile) => {
        const group = this.createTileGroup(tile, activePositions.has(tile.number));
        this.svgElement.append(group);
      });
    }

    /**
     * Creates one tile group.
     */
    createTileGroup(tile, isActive) {
      const group = this.createSvgElement("g", {
        class: `tile tile-${tile.type}${isActive ? " is-active" : ""}`,
        transform: `translate(${tile.x} ${tile.y})`
      });
      const title = this.createSvgElement("title");
      const circle = this.createSvgElement("circle", { r: 23 });
      const numberText = this.createSvgElement("text", { class: "tile-number", y: -2 });
      const typeText = this.createSvgElement("text", { class: "tile-type", y: 14 });

      title.textContent = `${tile.number}: ${this.getTileLabel(tile)}`;
      numberText.textContent = String(tile.number);
      typeText.textContent = this.getTileShortLabel(tile.type);
      group.append(title, circle, numberText, typeText);
      return group;
    }

    /**
     * Draws all player tokens on their current tiles.
     */
    drawPlayers(players) {
      const groupedPlayers = this.groupPlayersByPosition(players);

      groupedPlayers.forEach((playersAtPosition, position) => {
        const tile = this.getTile(Number(position));
        playersAtPosition.forEach((player, index) => {
          const token = this.createPlayerToken(player, tile, index, playersAtPosition.length);
          this.svgElement.append(token);
        });
      });
    }

    /**
     * Groups players by board position.
     */
    groupPlayersByPosition(players) {
      return players.reduce((groups, player) => {
        const key = String(player.position);
        const existingGroup = groups.get(key) || [];

        existingGroup.push(player);
        groups.set(key, existingGroup);
        return groups;
      }, new Map());
    }

    /**
     * Creates one player token.
     */
    createPlayerToken(player, tile, index, total) {
      const offset = this.getTokenOffset(index, total);
      const group = this.createSvgElement("g", {
        class: "player-token",
        style: `color: ${player.color}`,
        transform: `translate(${tile.x + offset.x} ${tile.y + offset.y})`
      });
      const circle = this.createSvgElement("circle", { r: 15, fill: player.color });
      const label = this.createSvgElement("text", { y: 1 });

      label.textContent = String(player.id);
      group.append(circle, label);
      return group;
    }

    /**
     * Returns a small offset so stacked players remain visible.
     */
    getTokenOffset(index, total) {
      if (total <= 1) return { x: 0, y: -32 };

      const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
      return { x: Math.cos(angle) * 24, y: Math.sin(angle) * 24 - 8 };
    }

    /**
     * Returns a readable tile label.
     */
    getTileLabel(tile) {
      if (tile.type === "planet" && tile.planet) {
        return `${tile.type} - ${tile.planet.naam}`;
      }

      return tile.type;
    }

    /**
     * Returns a compact label for tile visuals.
     */
    getTileShortLabel(type) {
      const labels = {
        normal: "N",
        planet: "P",
        jedi: "J",
        sith: "S",
        hyperdrive: "H",
        asteroid: "A",
        cantina: "C",
        repair: "R",
        bounty: "B"
      };

      return labels[type] || "?";
    }

    /**
     * Interpolates between two numbers.
     */
    lerp(start, end, amount) {
      return start + (end - start) * amount;
    }

    /**
     * Creates an SVG element with attributes.
     */
    createSvgElement(tagName, attributes = {}) {
      const element = document.createElementNS(SVG_NS, tagName);

      Object.entries(attributes).forEach(([name, value]) => {
        element.setAttribute(name, String(value));
      });

      return element;
    }
  }

  namespace.Board = Board;
}

registerBoardModule(window.GameFoundation);
