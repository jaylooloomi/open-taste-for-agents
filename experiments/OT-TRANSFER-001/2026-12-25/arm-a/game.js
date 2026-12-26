(function (root) {
  "use strict";

  const COLS = 6;
  const ROWS = 5;
  const WATER_BUDGET = 9;

  const DIRS = Object.freeze({
    N: Object.freeze({ dc: 0, dr: -1, opp: "S", label: "North", x: 50, y: 0 }),
    E: Object.freeze({ dc: 1, dr: 0, opp: "W", label: "East", x: 100, y: 50 }),
    S: Object.freeze({ dc: 0, dr: 1, opp: "N", label: "South", x: 50, y: 100 }),
    W: Object.freeze({ dc: -1, dr: 0, opp: "E", label: "West", x: 0, y: 50 }),
  });

  const DIR_ORDER = Object.freeze(["N", "E", "S", "W"]);

  const BASE_PORTS = Object.freeze({
    straight: Object.freeze(["N", "S"]),
    corner: Object.freeze(["N", "E"]),
    tee: Object.freeze(["N", "E", "W"]),
    hub: Object.freeze(["N", "E", "S", "W"]),
    spring: Object.freeze(["E"]),
    plant: Object.freeze(["N", "E", "S", "W"]),
    valve: Object.freeze(["N", "S"]),
    planter: Object.freeze([]),
  });

  // Hand-crafted 6x5 courtyard layout.
  // Minimum Steiner tree to reach Marigold (4,0), Lavender (0,4), and Jasmine (5,3)
  // from Spring (0,2) is exactly 9 channel/valve/hub tiles.
  const INITIAL_LAYOUT = Object.freeze([
    // Row 0
    [
      { type: "planter", variant: 0 },
      { type: "corner", rotation: 1 }, // E-S (connects to V1 on turn 0)
      { type: "straight", rotation: 0 }, // N-S
      { type: "tee", rotation: 2 }, // E-S-W
      { type: "plant", id: "marigold", name: "Sunburst Marigold", shortName: "Marigold" },
      { type: "planter", variant: 1 },
    ],
    // Row 1
    [
      { type: "planter", variant: 2 },
      { type: "valve", open: true, label: "V1" }, // Starts OPEN (scenic upper decoy)
      { type: "planter", variant: 3 },
      { type: "straight", rotation: 0 }, // N-S (leaks from hub unless rotated E-W)
      { type: "straight", rotation: 1 }, // E-W (rotate to N-S for optimal shortcut)
      { type: "planter", variant: 0 },
    ],
    // Row 2
    [
      { type: "spring", label: "Spring" }, // Fixed source, spout East
      { type: "tee", rotation: 0 }, // N-E-W (starts feeding V1 on turn 0)
      { type: "tee", rotation: 1 }, // N-E-S (disconnected West initially)
      { type: "hub", label: "Basin" }, // Fixed 4-way stone basin
      { type: "tee", rotation: 1 }, // N-E-S (rotate to W-N-S or W-N-E)
      { type: "corner", rotation: 0 }, // N-E (rotate to S-W for alt optimal path)
    ],
    // Row 3
    [
      { type: "planter", variant: 1 },
      { type: "planter", variant: 2 },
      { type: "valve", open: false, label: "V2" }, // Starts CLOSED (open for optimal Lavender path)
      { type: "valve", open: true, label: "V3" }, // Starts OPEN (close to seal hub South leak)
      { type: "corner", rotation: 2 }, // S-W (rotate to N-E for optimal Jasmine path)
      { type: "plant", id: "jasmine", name: "Terracotta Jasmine", shortName: "Jasmine" },
    ],
    // Row 4
    [
      { type: "plant", id: "lavender", name: "Courtyard Lavender", shortName: "Lavender" },
      { type: "straight", rotation: 0 }, // N-S (rotate to E-W to reach Lavender)
      { type: "corner", rotation: 1 }, // E-S (rotate to W-N)
      { type: "tee", rotation: 0 }, // N-E-W (lower decoy bridge)
      { type: "corner", rotation: 3 }, // W-N (lower decoy bridge)
      { type: "planter", variant: 3 },
    ],
  ]);

  function deepFreeze(obj) {
    if (obj === null || typeof obj !== "object") return obj;
    Object.freeze(obj);
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      deepFreeze(obj[keys[i]]);
    }
    return obj;
  }

  function rotateDirs(dirs, rotation) {
    const r = ((rotation % 4) + 4) % 4;
    return dirs.map(function (d) {
      return DIR_ORDER[(DIR_ORDER.indexOf(d) + r) % 4];
    });
  }

  function getTilePorts(tile) {
    if (tile.type === "valve") {
      return tile.open ? BASE_PORTS.valve.slice() : [];
    }
    if (tile.type === "planter") {
      return [];
    }
    if (tile.type === "spring" || tile.type === "hub" || tile.type === "plant") {
      return BASE_PORTS[tile.type].slice();
    }
    return rotateDirs(BASE_PORTS[tile.type], tile.rotation || 0);
  }

  function isInteractiveType(type) {
    return type === "straight" || type === "corner" || type === "tee" || type === "valve";
  }

  function cloneInitialGrid() {
    const grid = [];
    for (let row = 0; row < ROWS; row++) {
      const rowArr = [];
      for (let col = 0; col < COLS; col++) {
        const spec = INITIAL_LAYOUT[row][col];
        rowArr.push({
          col: col,
          row: row,
          type: spec.type,
          rotation: typeof spec.rotation === "number" ? spec.rotation : 0,
          open: typeof spec.open === "boolean" ? spec.open : null,
          id: spec.id || null,
          name: spec.name || null,
          shortName: spec.shortName || null,
          label: spec.label || null,
          variant: typeof spec.variant === "number" ? spec.variant : 0,
        });
      }
      grid.push(rowArr);
    }
    return grid;
  }

  function computeFlow(grid) {
    const connected = new Set();
    const queue = [];

    // Locate spring
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (grid[row][col].type === "spring") {
          connected.add(col + "," + row);
          queue.push([col, row]);
        }
      }
    }

    while (queue.length > 0) {
      const current = queue.shift();
      const col = current[0];
      const row = current[1];
      const cell = grid[row][col];

      // Plants absorb water and do not pass water through to neighbors
      if (cell.type === "plant") {
        continue;
      }

      const ports = getTilePorts(cell);
      for (let i = 0; i < ports.length; i++) {
        const dirKey = ports[i];
        const d = DIRS[dirKey];
        const nc = col + d.dc;
        const nr = row + d.dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const key = nc + "," + nr;
        if (connected.has(key)) continue;

        const neighbor = grid[nr][nc];
        const neighborPorts = getTilePorts(neighbor);
        if (neighborPorts.indexOf(d.opp) !== -1) {
          connected.add(key);
          queue.push([nc, nr]);
        }
      }
    }

    let waterUsed = 0;
    const plants = [];

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = grid[row][col];
        const key = col + "," + row;
        const isConn = connected.has(key);
        if (isConn && cell.type !== "spring" && cell.type !== "plant") {
          waterUsed++;
        }
      }
    }

    const overBudget = waterUsed > WATER_BUDGET;

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const cell = grid[row][col];
        if (cell.type === "plant") {
          const isConn = connected.has(col + "," + row);
          plants.push({
            id: cell.id,
            name: cell.name,
            shortName: cell.shortName,
            col: col,
            row: row,
            connected: isConn,
            hydrated: isConn && !overBudget,
            lowPressure: isConn && overBudget,
          });
        }
      }
    }

    let hydratedCount = 0;
    let connectedPlantsCount = 0;
    for (let i = 0; i < plants.length; i++) {
      if (plants[i].connected) connectedPlantsCount++;
      if (plants[i].hydrated) hydratedCount++;
    }

    const won = !overBudget && plants.length > 0 && hydratedCount === plants.length;

    return {
      connected: connected,
      waterUsed: waterUsed,
      overBudget: overBudget,
      plants: plants,
      hydratedCount: hydratedCount,
      connectedPlantsCount: connectedPlantsCount,
      won: won,
    };
  }

  function createGardenEngine() {
    let grid = cloneInitialGrid();
    let history = [];
    let moves = 0;
    let cursor = { col: 1, row: 2 }; // Start on first interactive tile beside Spring
    let flow = computeFlow(grid);

    function buildStateSnapshot() {
      const gridSnapshot = [];
      for (let row = 0; row < ROWS; row++) {
        const rowSnap = [];
        for (let col = 0; col < COLS; col++) {
          const cell = grid[row][col];
          const isConn = flow.connected.has(col + "," + row);
          const isHydrated = cell.type === "spring" ? true : isConn && !flow.overBudget;
          const isLowPressure = cell.type !== "spring" && isConn && flow.overBudget;
          rowSnap.push({
            col: col,
            row: row,
            type: cell.type,
            rotation: cell.rotation,
            open: cell.open,
            id: cell.id,
            name: cell.name,
            shortName: cell.shortName,
            label: cell.label,
            variant: cell.variant,
            ports: getTilePorts(cell),
            interactive: isInteractiveType(cell.type),
            connected: isConn,
            hydrated: isHydrated,
            lowPressure: isLowPressure,
          });
        }
        gridSnapshot.push(rowSnap);
      }

      return deepFreeze({
        title: "Sunlit Channels",
        cols: COLS,
        rows: ROWS,
        waterBudget: WATER_BUDGET,
        waterUsed: flow.waterUsed,
        overBudget: flow.overBudget,
        moves: moves,
        canUndo: history.length > 0,
        won: flow.won,
        hydratedCount: flow.hydratedCount,
        connectedPlantsCount: flow.connectedPlantsCount,
        plants: flow.plants.map(function (p) {
          return {
            id: p.id,
            name: p.name,
            shortName: p.shortName,
            col: p.col,
            row: p.row,
            connected: p.connected,
            hydrated: p.hydrated,
            lowPressure: p.lowPressure,
          };
        }),
        cursor: { col: cursor.col, row: cursor.row },
        grid: gridSnapshot,
      });
    }

    function interact(col, row, direction) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
        return { changed: false, message: "Out of garden bounds.", state: buildStateSnapshot() };
      }

      const cell = grid[row][col];
      cursor = { col: col, row: row };

      if (!isInteractiveType(cell.type)) {
        const fixedLabel =
          cell.type === "spring"
            ? "Spring fountain is fixed."
            : cell.type === "hub"
            ? "4-way stone basin is fixed."
            : cell.type === "plant"
            ? cell.name + " cannot be moved."
            : "Garden planter is fixed.";
        return { changed: false, message: fixedLabel, state: buildStateSnapshot() };
      }

      const prevRotation = cell.rotation;
      const prevOpen = cell.open;
      let actionDesc = "";

      if (cell.type === "valve") {
        cell.open = !cell.open;
        actionDesc = "Valve " + cell.label + (cell.open ? " opened" : " closed");
      } else if (cell.type === "straight") {
        cell.rotation = cell.rotation === 0 ? 1 : 0;
        actionDesc = "Straight channel rotated";
      } else {
        const step = direction && direction < 0 ? 3 : 1;
        cell.rotation = (cell.rotation + step) % 4;
        actionDesc =
          (cell.type === "corner" ? "Corner" : "T-junction") +
          " channel rotated " +
          (direction && direction < 0 ? "counter-clockwise" : "clockwise");
      }

      history.push({
        col: col,
        row: row,
        prevRotation: prevRotation,
        prevOpen: prevOpen,
      });
      moves++;
      flow = computeFlow(grid);

      return {
        changed: true,
        message: actionDesc + ".",
        state: buildStateSnapshot(),
      };
    }

    function undo() {
      if (history.length === 0) {
        return { changed: false, message: "Nothing to undo.", state: buildStateSnapshot() };
      }
      const entry = history.pop();
      const cell = grid[entry.row][entry.col];
      cell.rotation = entry.prevRotation;
      cell.open = entry.prevOpen;
      cursor = { col: entry.col, row: entry.row };
      moves = Math.max(0, moves - 1);
      flow = computeFlow(grid);
      return {
        changed: true,
        message: "Undid last move.",
        state: buildStateSnapshot(),
      };
    }

    function reset() {
      grid = cloneInitialGrid();
      history = [];
      moves = 0;
      cursor = { col: 1, row: 2 };
      flow = computeFlow(grid);
      return buildStateSnapshot();
    }

    function moveCursor(dc, dr) {
      const nc = Math.max(0, Math.min(COLS - 1, cursor.col + dc));
      const nr = Math.max(0, Math.min(ROWS - 1, cursor.row + dr));
      cursor = { col: nc, row: nr };
      return { col: nc, row: nr };
    }

    function setCursor(col, row) {
      const nc = Math.max(0, Math.min(COLS - 1, col));
      const nr = Math.max(0, Math.min(ROWS - 1, row));
      cursor = { col: nc, row: nr };
      return { col: nc, row: nr };
    }

    return Object.freeze({
      getState: buildStateSnapshot,
      interact: interact,
      undo: undo,
      reset: reset,
      moveCursor: moveCursor,
      setCursor: setCursor,
    });
  }

  // Expose pure engine factory for headless automated tests (read-only)
  if (typeof globalThis !== "undefined") {
    Object.defineProperty(globalThis, "__SUNLIT_CHANNELS_ENGINE__", {
      value: Object.freeze({
        COLS: COLS,
        ROWS: ROWS,
        WATER_BUDGET: WATER_BUDGET,
        createGardenEngine: createGardenEngine,
        getTilePorts: getTilePorts,
      }),
      writable: false,
      configurable: false,
      enumerable: false,
    });
  }

  // --- SVG Tile Renderers (pure inline SVG, zero external assets) ---
  function renderChannelPaths(ports, hydrated, lowPressure) {
    let svg = "";
    // Recessed carved stone groove
    for (let i = 0; i < ports.length; i++) {
      const d = DIRS[ports[i]];
      svg +=
        '<line x1="50" y1="50" x2="' +
        d.x +
        '" y2="' +
        d.y +
        '" stroke="#b59d78" stroke-width="28" stroke-linecap="butt"/>';
    }
    svg += '<circle cx="50" cy="50" r="14" fill="#b59d78"/>';

    for (let i = 0; i < ports.length; i++) {
      const d = DIRS[ports[i]];
      svg +=
        '<line x1="50" y1="50" x2="' +
        d.x +
        '" y2="' +
        d.y +
        '" stroke="#d9c9ac" stroke-width="22" stroke-linecap="butt"/>';
    }
    svg += '<circle cx="50" cy="50" r="11" fill="#d9c9ac"/>';

    if (hydrated) {
      for (let i = 0; i < ports.length; i++) {
        const d = DIRS[ports[i]];
        svg +=
          '<line x1="50" y1="50" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#0f86a6" stroke-width="16" stroke-linecap="butt"/>';
      }
      svg += '<circle cx="50" cy="50" r="8" fill="#0f86a6"/>';

      for (let i = 0; i < ports.length; i++) {
        const d = DIRS[ports[i]];
        svg +=
          '<line x1="50" y1="50" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#27bad7" stroke-width="10" stroke-linecap="butt"/>';
      }
      svg += '<circle cx="50" cy="50" r="5" fill="#27bad7"/>';

      for (let i = 0; i < ports.length; i++) {
        const d = DIRS[ports[i]];
        svg +=
          '<line x1="50" y1="50" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#c8f6ff" stroke-width="3" stroke-linecap="round" class="water-shimmer"/>';
      }
    } else if (lowPressure) {
      for (let i = 0; i < ports.length; i++) {
        const d = DIRS[ports[i]];
        svg +=
          '<line x1="50" y1="50" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#d68424" stroke-width="11" stroke-linecap="butt" opacity="0.72"/>';
      }
      svg += '<circle cx="50" cy="50" r="5.5" fill="#d68424" opacity="0.72"/>';

      for (let i = 0; i < ports.length; i++) {
        const d = DIRS[ports[i]];
        svg +=
          '<line x1="50" y1="50" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#ffe3b3" stroke-width="3.2" stroke-linecap="round" class="water-trickle"/>';
      }
    }

    return svg;
  }

  function renderSpringSvg() {
    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      // East spout
      '<rect x="50" y="36" width="50" height="28" fill="#b59d78"/>' +
      '<rect x="50" y="39" width="50" height="22" fill="#d9c9ac"/>' +
      '<rect x="50" y="42" width="50" height="16" fill="#0f86a6"/>' +
      '<rect x="50" y="45" width="50" height="10" fill="#27bad7"/>' +
      '<line x1="54" y1="50" x2="100" y2="50" stroke="#c8f6ff" stroke-width="3" class="water-shimmer"/>' +
      // Carved stone spring basin
      '<circle cx="46" cy="50" r="30" fill="#d3c0a0" stroke="#a68e68" stroke-width="3"/>' +
      '<circle cx="46" cy="50" r="23" fill="#0f86a6"/>' +
      '<circle cx="46" cy="50" r="17" fill="#27bad7"/>' +
      '<circle cx="46" cy="50" r="10" fill="#8ae8f7" opacity="0.85"/>' +
      '<circle cx="46" cy="50" r="4.5" fill="#e9fcff"/>' +
      '<text x="46" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#175a6e" letter-spacing="0.06em">SPRING</text>' +
      "</svg>"
    );
  }

  function renderHubSvg(tile) {
    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      renderChannelPaths(tile.ports, tile.hydrated, tile.lowPressure) +
      // Corner anchor brackets signaling fixed stone basin
      '<path d="M10 24 L10 10 L24 10" fill="none" stroke="#8a7452" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M76 10 L90 10 L90 24" fill="none" stroke="#8a7452" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M10 76 L10 90 L24 90" fill="none" stroke="#8a7452" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M76 90 L90 90 L90 76" fill="none" stroke="#8a7452" stroke-width="4" stroke-linecap="round"/>' +
      // Central stone basin rim
      '<circle cx="50" cy="50" r="17" fill="none" stroke="#8a7452" stroke-width="3.5"/>' +
      '<circle cx="50" cy="50" r="12" fill="' +
      (tile.hydrated ? "#27bad7" : tile.lowPressure ? "#d68424" : "#cbb796") +
      '" opacity="' +
      (tile.lowPressure ? "0.75" : "1") +
      '"/>' +
      (tile.hydrated
        ? '<circle cx="50" cy="50" r="5" fill="#c8f6ff" opacity="0.85"/>'
        : "") +
      "</svg>"
    );
  }

  function renderChannelSvg(tile) {
    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      // Subtle rotatable tile bevel dots
      '<circle cx="14" cy="14" r="2.2" fill="#c8b392"/>' +
      '<circle cx="86" cy="14" r="2.2" fill="#c8b392"/>' +
      '<circle cx="14" cy="86" r="2.2" fill="#c8b392"/>' +
      '<circle cx="86" cy="86" r="2.2" fill="#c8b392"/>' +
      renderChannelPaths(tile.ports, tile.hydrated, tile.lowPressure) +
      "</svg>"
    );
  }

  function renderValveSvg(tile) {
    const channelPorts = ["N", "S"];
    const baseChannel = renderChannelPaths(
      channelPorts,
      tile.open && tile.hydrated,
      tile.open && tile.lowPressure
    );

    const gateGraphic = tile.open
      ? // Open brass brackets retracted to left and right
        '<rect x="16" y="34" width="16" height="32" rx="4" fill="#c59332" stroke="#7d5712" stroke-width="2.5"/>' +
        '<rect x="68" y="34" width="16" height="32" rx="4" fill="#c59332" stroke="#7d5712" stroke-width="2.5"/>' +
        '<circle cx="24" cy="50" r="3.5" fill="#f7e3b2"/>' +
        '<circle cx="76" cy="50" r="3.5" fill="#f7e3b2"/>' +
        '<rect x="64" y="8" width="29" height="16" rx="5" fill="#2d7d4f"/>' +
        '<text x="78.5" y="19.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">OPEN</text>'
      : // Closed solid brass sluice gate blocking flow
        '<rect x="18" y="39" width="64" height="22" rx="5" fill="#b58326" stroke="#6f4c0e" stroke-width="2.5"/>' +
        '<line x1="25" y1="45" x2="75" y2="45" stroke="#e4c275" stroke-width="2"/>' +
        '<line x1="25" y1="55" x2="75" y2="55" stroke="#6f4c0e" stroke-width="2"/>' +
        '<circle cx="50" cy="50" r="11" fill="#d9aa49" stroke="#6f4c0e" stroke-width="2.5"/>' +
        '<line x1="43" y1="43" x2="57" y2="57" stroke="#6f4c0e" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="57" y1="43" x2="43" y2="57" stroke="#6f4c0e" stroke-width="2.5" stroke-linecap="round"/>' +
        '<rect x="64" y="8" width="29" height="16" rx="5" fill="#8b4513"/>' +
        '<text x="78.5" y="19.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">SHUT</text>';

    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      baseChannel +
      gateGraphic +
      '<rect x="7" y="8" width="25" height="16" rx="5" fill="#f6ead1" stroke="#b58326" stroke-width="1.5"/>' +
      '<text x="19.5" y="19.5" text-anchor="middle" font-size="10" font-weight="700" fill="#6b490c">' +
      tile.label +
      "</text>" +
      "</svg>"
    );
  }

  function renderPlantSvg(tile, inletDirs, activeDirs) {
    const basinColor = tile.hydrated
      ? "#19a4c2"
      : tile.lowPressure
      ? "#d68424"
      : "#d4c3a4";
    const soilColor = tile.hydrated ? "#6b472d" : "#9c7c5c";
    const leafColor = tile.hydrated ? "#2d7d4f" : "#879678";
    const leafHighlight = tile.hydrated ? "#48a66e" : "#9eab90";

    // Stone feeder inlets facing adjacent passable tiles
    const dirs = inletDirs && inletDirs.length ? inletDirs : ["N", "E", "S", "W"];
    const active = activeDirs || [];
    let inlets = "";
    for (let i = 0; i < dirs.length; i++) {
      const d = DIRS[dirs[i]];
      inlets +=
        '<line x1="50" y1="46" x2="' +
        d.x +
        '" y2="' +
        d.y +
        '" stroke="#b59d78" stroke-width="24" stroke-linecap="butt"/>' +
        '<line x1="50" y1="46" x2="' +
        d.x +
        '" y2="' +
        d.y +
        '" stroke="#d9c9ac" stroke-width="18" stroke-linecap="butt"/>';
    }
    for (let i = 0; i < active.length; i++) {
      const d = DIRS[active[i]];
      if (tile.hydrated) {
        inlets +=
          '<line x1="50" y1="46" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#0f86a6" stroke-width="14" stroke-linecap="butt"/>' +
          '<line x1="50" y1="46" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#27bad7" stroke-width="8" stroke-linecap="butt"/>';
      } else if (tile.lowPressure) {
        inlets +=
          '<line x1="50" y1="46" x2="' +
          d.x +
          '" y2="' +
          d.y +
          '" stroke="#d68424" stroke-width="9" stroke-linecap="butt" opacity="0.72"/>';
      }
    }

    if (tile.hydrated || tile.lowPressure) {
      inlets +=
        '<circle cx="50" cy="46" r="29" fill="none" stroke="' +
        basinColor +
        '" stroke-width="5" opacity="' +
        (tile.hydrated ? "0.9" : "0.68") +
        '"/>';
    }

    let foliage = "";
    if (tile.id === "marigold") {
      if (tile.hydrated) {
        foliage =
          '<g class="plant-bloom-group">' +
          '<ellipse cx="36" cy="54" rx="11" ry="6" transform="rotate(-25 36 54)" fill="' + leafColor + '"/>' +
          '<ellipse cx="64" cy="54" rx="11" ry="6" transform="rotate(25 64 54)" fill="' + leafColor + '"/>' +
          '<ellipse cx="50" cy="60" rx="10" ry="5" fill="' + leafHighlight + '"/>' +
          '<circle cx="50" cy="34" r="7" fill="#f59e0b"/>' +
          '<circle cx="60" cy="40" r="7" fill="#fbbf24"/>' +
          '<circle cx="59" cy="51" r="7" fill="#f59e0b"/>' +
          '<circle cx="50" cy="55" r="7" fill="#fbbf24"/>' +
          '<circle cx="41" cy="51" r="7" fill="#f59e0b"/>' +
          '<circle cx="40" cy="40" r="7" fill="#fbbf24"/>' +
          '<circle cx="50" cy="45" r="9" fill="#ea580c"/>' +
          '<circle cx="50" cy="45" r="4.5" fill="#fef08a"/>' +
          "</g>";
      } else {
        foliage =
          '<ellipse cx="39" cy="53" rx="9" ry="4.5" transform="rotate(18 39 53)" fill="' + leafColor + '"/>' +
          '<ellipse cx="61" cy="53" rx="9" ry="4.5" transform="rotate(-18 61 53)" fill="' + leafColor + '"/>' +
          '<path d="M50 56 Q52 44 48 37" fill="none" stroke="' + leafColor + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="48" cy="36" r="5" fill="#c99546"/>';
      }
    } else if (tile.id === "lavender") {
      if (tile.hydrated) {
        foliage =
          '<g class="plant-bloom-group">' +
          '<path d="M50 61 L38 34 M50 61 L50 28 M50 61 L62 34" stroke="' + leafColor + '" stroke-width="3" stroke-linecap="round"/>' +
          '<ellipse cx="38" cy="35" rx="4.5" ry="9" transform="rotate(-20 38 35)" fill="#8b5cf6"/>' +
          '<ellipse cx="50" cy="31" rx="5" ry="11" fill="#7c3aed"/>' +
          '<ellipse cx="62" cy="35" rx="4.5" ry="9" transform="rotate(20 62 35)" fill="#8b5cf6"/>' +
          '<circle cx="50" cy="24" r="3" fill="#c4b5fd"/>' +
          '<circle cx="36" cy="29" r="2.5" fill="#c4b5fd"/>' +
          '<circle cx="64" cy="29" r="2.5" fill="#c4b5fd"/>' +
          '<ellipse cx="42" cy="57" rx="8" ry="4" transform="rotate(-15 42 57)" fill="' + leafHighlight + '"/>' +
          '<ellipse cx="58" cy="57" rx="8" ry="4" transform="rotate(15 58 57)" fill="' + leafHighlight + '"/>' +
          "</g>";
      } else {
        foliage =
          '<path d="M50 58 Q43 45 38 42 M50 58 Q50 45 52 38 M50 58 Q57 46 62 43" fill="none" stroke="' + leafColor + '" stroke-width="2.8" stroke-linecap="round"/>' +
          '<circle cx="38" cy="42" r="3.5" fill="#a295b3"/>' +
          '<circle cx="52" cy="38" r="4" fill="#9a8cad"/>' +
          '<circle cx="62" cy="43" r="3.5" fill="#a295b3"/>';
      }
    } else {
      // Jasmine
      if (tile.hydrated) {
        foliage =
          '<g class="plant-bloom-group">' +
          '<ellipse cx="36" cy="48" rx="10" ry="5.5" transform="rotate(-30 36 48)" fill="' + leafColor + '"/>' +
          '<ellipse cx="64" cy="48" rx="10" ry="5.5" transform="rotate(30 64 48)" fill="' + leafColor + '"/>' +
          '<ellipse cx="50" cy="58" rx="10" ry="5" fill="' + leafHighlight + '"/>' +
          // Star jasmine blossoms
          '<g transform="translate(50 38)">' +
          '<ellipse cx="0" cy="-8" rx="3.5" ry="7" fill="#fffdf2"/>' +
          '<ellipse cx="0" cy="8" rx="3.5" ry="7" fill="#fffdf2"/>' +
          '<ellipse cx="-8" cy="0" rx="7" ry="3.5" fill="#fffdf2"/>' +
          '<ellipse cx="8" cy="0" rx="7" ry="3.5" fill="#fffdf2"/>' +
          '<circle cx="0" cy="0" r="4" fill="#f59e0b"/>' +
          "</g>" +
          '<g transform="translate(37 49) scale(0.62)">' +
          '<ellipse cx="0" cy="-8" rx="3.5" ry="7" fill="#fffdf2"/>' +
          '<ellipse cx="0" cy="8" rx="3.5" ry="7" fill="#fffdf2"/>' +
          '<ellipse cx="-8" cy="0" rx="7" ry="3.5" fill="#fffdf2"/>' +
          '<ellipse cx="8" cy="0" rx="7" ry="3.5" fill="#fffdf2"/>' +
          '<circle cx="0" cy="0" r="4" fill="#f59e0b"/>' +
          "</g>" +
          '<g transform="translate(63 49) scale(0.62)">' +
          '<ellipse cx="0" cy="-8" rx="3.5" ry="7" fill="#fffdf2"/>' +
          '<ellipse cx="0" cy="8" rx="3.5" ry="7" fill="#fffdf2"/>' +
          '<ellipse cx="-8" cy="0" rx="7" ry="3.5" fill="#fffdf2"/>' +
          '<ellipse cx="8" cy="0" rx="7" ry="3.5" fill="#fffdf2"/>' +
          '<circle cx="0" cy="0" r="4" fill="#f59e0b"/>' +
          "</g>" +
          "</g>";
      } else {
        foliage =
          '<ellipse cx="40" cy="52" rx="8.5" ry="4.5" transform="rotate(20 40 52)" fill="' + leafColor + '"/>' +
          '<ellipse cx="60" cy="52" rx="8.5" ry="4.5" transform="rotate(-20 60 52)" fill="' + leafColor + '"/>' +
          '<circle cx="50" cy="40" r="4.5" fill="#e6dfc9" stroke="#b5aa8d" stroke-width="1.5"/>';
      }
    }

    const statusBadge = tile.hydrated
      ? '<circle cx="84" cy="16" r="9" fill="#2d7d4f"/><path d="M80 16 L83 19 L89 12" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
      : tile.lowPressure
      ? '<circle cx="84" cy="16" r="9" fill="#d97706"/><text x="84" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">!</text>'
      : '<path d="M84 9 C84 9 78 16 78 19.5 A6 6 0 0 0 90 19.5 C90 16 84 9 84 9 Z" fill="none" stroke="#8a7452" stroke-width="2"/>';

    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      inlets +
      // Terracotta rim & soil bed
      '<circle cx="50" cy="46" r="25" fill="#c4643f" stroke="#9c4a2b" stroke-width="2.5"/>' +
      '<circle cx="50" cy="46" r="19" fill="' + soilColor + '"/>' +
      foliage +
      statusBadge +
      '<rect x="10" y="77" width="80" height="17" rx="6" fill="rgba(255,250,240,0.92)"/>' +
      '<text x="50" y="89" text-anchor="middle" font-size="11" font-weight="700" fill="' +
      (tile.hydrated ? "#1f5c39" : "#5c4d3c") +
      '">' +
      tile.shortName +
      "</text>" +
      "</svg>"
    );
  }

  function renderPlanterSvg(tile) {
    const v = tile.variant % 4;
    if (v === 0) {
      return (
        '<svg viewBox="0 0 100 100" aria-hidden="true">' +
        '<rect x="18" y="18" width="64" height="64" rx="14" fill="#d9cab0" stroke="#c3b08e" stroke-width="2"/>' +
        '<circle cx="44" cy="46" r="14" fill="#b7a484"/>' +
        '<circle cx="62" cy="58" r="10" fill="#c7b595"/>' +
        '<circle cx="38" cy="42" r="5" fill="#8ca378" opacity="0.8"/>' +
        "</svg>"
      );
    }
    if (v === 1) {
      return (
        '<svg viewBox="0 0 100 100" aria-hidden="true">' +
        '<circle cx="50" cy="52" r="24" fill="#cf8d6d" stroke="#b57152" stroke-width="2.5"/>' +
        '<circle cx="50" cy="52" r="16" fill="#9c7b5a"/>' +
        '<circle cx="44" cy="48" r="8" fill="#7c966a"/>' +
        '<circle cx="56" cy="48" r="8" fill="#6f8a5d"/>' +
        '<circle cx="50" cy="56" r="7" fill="#8aa377"/>' +
        "</svg>"
      );
    }
    if (v === 2) {
      return (
        '<svg viewBox="0 0 100 100" aria-hidden="true">' +
        '<rect x="16" y="24" width="68" height="52" rx="10" fill="#d7c7ac" stroke="#bfa986" stroke-width="2"/>' +
        '<rect x="24" y="32" width="52" height="36" rx="6" fill="#cbb796"/>' +
        '<ellipse cx="42" cy="50" rx="10" ry="6" fill="#7e976c"/>' +
        '<ellipse cx="59" cy="49" rx="9" ry="5.5" fill="#8fa87d"/>' +
        "</svg>"
      );
    }
    return (
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<ellipse cx="42" cy="54" rx="18" ry="14" fill="#c9b797" stroke="#b39e7c" stroke-width="2"/>' +
      '<ellipse cx="64" cy="44" rx="13" ry="11" fill="#d5c4a6" stroke="#b39e7c" stroke-width="2"/>' +
      '<circle cx="56" cy="64" r="7" fill="#bda987"/>' +
      "</svg>"
    );
  }

  function renderTileSvg(tile, grid) {
    if (tile.type === "spring") return renderSpringSvg();
    if (tile.type === "hub") return renderHubSvg(tile);
    if (tile.type === "valve") return renderValveSvg(tile);
    if (tile.type === "plant") {
      const inletDirs = [];
      const activeDirs = [];
      if (grid) {
        for (let i = 0; i < DIR_ORDER.length; i++) {
          const dirKey = DIR_ORDER[i];
          const d = DIRS[dirKey];
          const nc = tile.col + d.dc;
          const nr = tile.row + d.dr;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          const nb = grid[nr][nc];
          if (nb.type !== "planter") {
            inletDirs.push(dirKey);
            if (nb.connected && nb.ports.indexOf(d.opp) !== -1) {
              activeDirs.push(dirKey);
            }
          }
        }
      }
      return renderPlantSvg(tile, inletDirs, activeDirs);
    }
    if (tile.type === "planter") return renderPlanterSvg(tile);
    return renderChannelSvg(tile);
  }

  function describeTileAria(tile) {
    const pos = "Row " + (tile.row + 1) + ", Column " + (tile.col + 1) + ": ";
    const portsText =
      tile.ports.length > 0
        ? "open " +
          tile.ports
            .map(function (p) {
              return DIRS[p].label;
            })
            .join(", ")
        : "closed";

    const flowText = tile.hydrated
      ? "Watered."
      : tile.lowPressure
      ? "Low pressure — over budget."
      : "Dry.";

    if (tile.type === "spring") {
      return pos + "Garden Spring fountain, spout facing East. Fixed water source.";
    }
    if (tile.type === "hub") {
      return pos + "Fixed 4-way stone basin, open all directions. " + flowText;
    }
    if (tile.type === "plant") {
      const pState = tile.hydrated
        ? "Hydrated and blooming."
        : tile.lowPressure
        ? "Connected but low pressure — reduce water usage to 9 or fewer drops."
        : "Thirsty — route water here.";
      return pos + tile.name + ". " + pState;
    }
    if (tile.type === "planter") {
      return pos + "Fixed courtyard garden planter.";
    }
    if (tile.type === "valve") {
      return (
        pos +
        "Brass sluice valve " +
        tile.label +
        ", currently " +
        (tile.open ? "open" : "closed") +
        ". " +
        flowText +
        " Press Enter or Space to " +
        (tile.open ? "close." : "open.")
      );
    }
    const kindName =
      tile.type === "straight"
        ? "Straight stone channel"
        : tile.type === "corner"
        ? "Corner stone channel"
        : "T-junction stone channel";
    return pos + kindName + ", " + portsText + ". " + flowText + " Press Enter or Space to rotate.";
  }

  // --- Browser Controller ---
  function initBrowserApp() {
    if (typeof document === "undefined" || typeof window === "undefined") {
      return;
    }

    const engine = createGardenEngine();

    const gridEl = document.getElementById("garden-grid");
    const moveCountEl = document.getElementById("move-count");
    const undoBtn = document.getElementById("undo-btn");
    const resetBtn = document.getElementById("reset-btn");
    const winResetBtn = document.getElementById("win-reset-btn");
    const winBannerEl = document.getElementById("win-banner");
    const winSummaryEl = document.getElementById("win-summary");
    const budgetCardEl = document.querySelector(".budget-card");
    const budgetReadoutEl = document.getElementById("budget-readout");
    const dropMeterEl = document.getElementById("drop-meter");
    const budgetStatusEl = document.getElementById("budget-status");
    const plantsReadoutEl = document.getElementById("plants-readout");
    const plantListEl = document.getElementById("plant-list");
    const announcerEl = document.getElementById("live-announcer");

    const tileButtons = [];

    function announce(text) {
      if (!announcerEl) return;
      announcerEl.textContent = "";
      announcerEl.textContent = text;
    }

    function buildBoardDom() {
      if (!gridEl) return;
      gridEl.innerHTML = "";
      tileButtons.length = 0;

      for (let row = 0; row < ROWS; row++) {
        const rowEl = document.createElement("div");
        rowEl.className = "garden-row";
        rowEl.setAttribute("role", "row");
        const rowButtons = [];

        for (let col = 0; col < COLS; col++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tile";
          btn.setAttribute("role", "gridcell");
          btn.dataset.col = String(col);
          btn.dataset.row = String(row);

          btn.addEventListener("click", function (ev) {
            const dir = ev.shiftKey ? -1 : 1;
            handleInteract(col, row, dir, true);
          });

          btn.addEventListener("contextmenu", function (ev) {
            const snap = engine.getState();
            const t = snap.grid[row][col];
            if (t.type === "corner" || t.type === "tee" || t.type === "straight") {
              ev.preventDefault();
              handleInteract(col, row, -1, true);
            }
          });

          btn.addEventListener("focus", function () {
            engine.setCursor(col, row);
            updateFocusClasses(col, row);
          });

          rowEl.appendChild(btn);
          rowButtons.push(btn);
        }

        gridEl.appendChild(rowEl);
        tileButtons.push(rowButtons);
      }
    }

    function updateFocusClasses(focusCol, focusRow) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const btn = tileButtons[r] && tileButtons[r][c];
          if (!btn) continue;
          const isCur = c === focusCol && r === focusRow;
          btn.tabIndex = isCur ? 0 : -1;
          btn.classList.toggle("tile--focused", isCur);
        }
      }
    }

    function render(state, focusGridCell) {
      if (moveCountEl) {
        moveCountEl.textContent = String(state.moves);
      }
      if (undoBtn) {
        undoBtn.disabled = !state.canUndo;
      }

      // Render tiles
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const tile = state.grid[r][c];
          const btn = tileButtons[r] && tileButtons[r][c];
          if (!btn) continue;

          const classes = ["tile", "tile--" + tile.type];
          if (tile.interactive) classes.push("tile--interactive");
          else classes.push("tile--fixed");
          if (tile.hydrated) classes.push("tile--hydrated");
          if (tile.lowPressure) classes.push("tile--low-pressure");
          if (tile.type === "valve" && !tile.open) classes.push("tile--valve-closed");
          if (c === state.cursor.col && r === state.cursor.row) classes.push("tile--focused");

          btn.className = classes.join(" ");
          btn.tabIndex = c === state.cursor.col && r === state.cursor.row ? 0 : -1;
          btn.setAttribute("aria-label", describeTileAria(tile));
          if (tile.type === "valve") {
            btn.setAttribute("aria-pressed", tile.open ? "true" : "false");
          } else {
            btn.removeAttribute("aria-pressed");
          }
          btn.innerHTML = renderTileSvg(tile, state.grid);
        }
      }

      if (focusGridCell) {
        const targetBtn = tileButtons[state.cursor.row] && tileButtons[state.cursor.row][state.cursor.col];
        if (targetBtn && typeof targetBtn.focus === "function") {
          targetBtn.focus();
        }
      }

      // Render Water Budget Meter
      if (budgetReadoutEl) {
        budgetReadoutEl.textContent = state.waterUsed + " / " + state.waterBudget + " drops";
      }
      if (budgetCardEl) {
        budgetCardEl.classList.toggle("budget-card--over", state.overBudget);
      }
      if (dropMeterEl) {
        dropMeterEl.setAttribute("aria-valuenow", String(state.waterUsed));
        dropMeterEl.setAttribute("aria-valuemax", String(state.waterBudget));
        const totalPips = Math.max(state.waterBudget, state.waterUsed);
        let pipsHtml = "";
        for (let i = 0; i < totalPips; i++) {
          let cls = "drop-pip";
          if (i < state.waterUsed) {
            cls += state.overBudget ? " drop-pip--over" : " drop-pip--used";
          }
          pipsHtml += '<span class="' + cls + '" aria-hidden="true"></span>';
        }
        dropMeterEl.innerHTML = pipsHtml;
      }
      if (budgetStatusEl) {
        if (state.overBudget) {
          const excess = state.waterUsed - state.waterBudget;
          budgetStatusEl.textContent =
            "Over budget by " +
            excess +
            (excess === 1 ? " drop" : " drops") +
            " — close a valve or shorten a branch to restore full pressure.";
        } else if (state.won) {
          budgetStatusEl.textContent =
            "Steady spring pressure! Every channel flows smoothly within budget.";
        } else {
          const remaining = state.waterBudget - state.waterUsed;
          budgetStatusEl.textContent =
            remaining === 0
              ? "Budget full (0 drops left). Each flooded channel or open valve uses 1 drop."
              : remaining +
                (remaining === 1 ? " drop" : " drops") +
                " remaining. Each flooded channel or open valve uses 1 drop.";
        }
      }

      // Render Plants HUD
      if (plantsReadoutEl) {
        plantsReadoutEl.textContent = state.hydratedCount + " / " + state.plants.length + " watered";
      }
      if (plantListEl) {
        let listHtml = "";
        for (let i = 0; i < state.plants.length; i++) {
          const p = state.plants[i];
          const itemClass = p.hydrated
            ? "plant-item plant-item--hydrated"
            : p.lowPressure
            ? "plant-item plant-item--low"
            : "plant-item";
          const badgeClass = p.hydrated
            ? "plant-badge plant-badge--hydrated"
            : p.lowPressure
            ? "plant-badge plant-badge--low"
            : "plant-badge plant-badge--thirsty";
          const badgeText = p.hydrated
            ? "Blooming"
            : p.lowPressure
            ? "Low Pressure"
            : "Thirsty";

          listHtml +=
            '<li class="' +
            itemClass +
            '">' +
            '<span class="plant-item__name">' +
            '<span class="plant-dot plant-dot--' +
            p.id +
            '" aria-hidden="true"></span>' +
            p.name +
            "</span>" +
            '<span class="' +
            badgeClass +
            '">' +
            badgeText +
            "</span>" +
            "</li>";
        }
        plantListEl.innerHTML = listHtml;
      }

      // Render Win Banner
      if (winBannerEl) {
        winBannerEl.hidden = !state.won;
      }
      if (winSummaryEl && state.won) {
        winSummaryEl.textContent =
          "All 3 plants watered in " +
          state.moves +
          (state.moves === 1 ? " move" : " moves") +
          " using " +
          state.waterUsed +
          " / " +
          state.waterBudget +
          " drops.";
      }
    }

    function summarizeStatus(prefix, state) {
      if (state.won) {
        return (
          prefix +
          " Garden in full bloom! All 3 plants watered with " +
          state.waterUsed +
          " of " +
          state.waterBudget +
          " drops."
        );
      }
      if (state.overBudget) {
        return (
          prefix +
          " Over water budget: " +
          state.waterUsed +
          " of " +
          state.waterBudget +
          " drops used. Close a valve or shorten a route."
        );
      }
      return (
        prefix +
        " Water used: " +
        state.waterUsed +
        " of " +
        state.waterBudget +
        ". " +
        state.hydratedCount +
        " of 3 plants watered."
      );
    }

    function handleInteract(col, row, direction, keepFocus) {
      const res = engine.interact(col, row, direction);
      render(res.state, keepFocus);
      announce(summarizeStatus(res.message, res.state));
    }

    function handleUndo() {
      const res = engine.undo();
      render(res.state, false);
      announce(summarizeStatus(res.message, res.state));
    }

    function handleReset() {
      const state = engine.reset();
      render(state, false);
      announce("Garden reset to starting state. Water used: " + state.waterUsed + " of " + state.waterBudget + ".");
      return state;
    }

    if (undoBtn) {
      undoBtn.addEventListener("click", handleUndo);
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", handleReset);
    }
    if (winResetBtn) {
      winResetBtn.addEventListener("click", handleReset);
    }

    // Keyboard navigation & shortcuts
    document.addEventListener("keydown", function (ev) {
      const key = ev.key;
      const lower = key.toLowerCase();

      // Undo: Ctrl+Z / Cmd+Z / Z / Backspace (when not typing in an input)
      if ((ev.ctrlKey || ev.metaKey) && lower === "z") {
        ev.preventDefault();
        handleUndo();
        return;
      }
      if (!ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        if (lower === "z" || key === "Backspace") {
          ev.preventDefault();
          handleUndo();
          return;
        }
        if (lower === "r") {
          ev.preventDefault();
          handleReset();
          return;
        }

        let dc = 0;
        let dr = 0;
        if (key === "ArrowUp" || lower === "w") dr = -1;
        else if (key === "ArrowDown" || lower === "s") dr = 1;
        else if (key === "ArrowLeft" || lower === "a") dc = -1;
        else if (key === "ArrowRight" || lower === "d") dc = 1;

        if (dc !== 0 || dr !== 0) {
          ev.preventDefault();
          const next = engine.moveCursor(dc, dr);
          updateFocusClasses(next.col, next.row);
          const btn = tileButtons[next.row] && tileButtons[next.row][next.col];
          if (btn && typeof btn.focus === "function") {
            btn.focus();
          }
          return;
        }

        // Rotate / Toggle via E or Q from anywhere; Enter/Space when focused on grid or body
        const active = document.activeElement;
        const onOtherControl =
          active &&
          active.tagName === "BUTTON" &&
          !active.classList.contains("tile");

        if (lower === "q") {
          ev.preventDefault();
          const cur = engine.getState().cursor;
          handleInteract(cur.col, cur.row, -1, true);
          return;
        }
        if (lower === "e") {
          ev.preventDefault();
          const cur = engine.getState().cursor;
          handleInteract(cur.col, cur.row, 1, true);
          return;
        }
        if ((key === "Enter" || key === " ") && !onOtherControl) {
          ev.preventDefault();
          const cur = engine.getState().cursor;
          handleInteract(cur.col, cur.row, ev.shiftKey ? -1 : 1, true);
        }
      }
    });

    buildBoardDom();
    render(engine.getState(), false);

    // Expose read-only automated browser gating API on window.__GARDEN_PUZZLE__
    const publicApi = Object.freeze({
      getState: function () {
        return engine.getState();
      },
      reset: function () {
        return handleReset();
      },
    });

    Object.defineProperty(window, "__GARDEN_PUZZLE__", {
      value: publicApi,
      writable: false,
      configurable: false,
      enumerable: true,
    });
  }

  if (typeof document !== "undefined" && typeof window !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initBrowserApp);
    } else {
      initBrowserApp();
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
