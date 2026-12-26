/* Sunlit Channels — Pure JS Garden Water Routing Puzzle
 * Zero external assets, zero dependencies, dual browser + Node testable.
 */

(function (globalScope) {
  "use strict";

  const PLANT_META = {
    "1": { id: "marigold", name: "Marigold" },
    "2": { id: "lavender", name: "Lavender" },
    "3": { id: "mint", name: "Mint" },
  };

  /**
   * Legend for level maps (6 columns x 5 rows):
   *   S : Natural Spring (source, 0 drops)
   *   1 : Marigold (thirsty plant endpoint)
   *   2 : Lavender (thirsty plant endpoint)
   *   3 : Mint (thirsty plant endpoint)
   *   # : Garden stone / hedge (impassable)
   *   . : Reversible channel tile (starts closed)
   *   F : Fixed stone aqueduct (always open; consumes 1 drop if flooded)
   *   V : Brass sluice valve (starts closed; toggleable)
   *   O : Brass sluice valve (starts open; toggleable)
   */
  const LEVELS = [
    {
      id: 1,
      name: "Morning Courtyard",
      budget: 9,
      hint: "Share one main sunlit trough instead of branching too early from the spring.",
      rows: [
        "...#.1",
        ".#....",
        "S.#.#.",
        ".....2",
        ".#3...",
      ],
    },
    {
      id: 2,
      name: "Sluice Terrace",
      budget: 10,
      hint: "Stone aqueducts carry water automatically—close open brass sluice valves to stop side spills.",
      rows: [
        "S..#1.",
        ".#FVF.",
        "..F.#2",
        ".#VF#.",
        "FFO.3.",
      ],
    },
    {
      id: 3,
      name: "Sunlit Cloister",
      budget: 9,
      hint: "Seal the north-west drain valve first, then balance the cloister gate against the eastern wall.",
      rows: [
        "FFO.S.",
        "#.F.#.",
        "1.FVF2",
        ".#.#..",
        "...3..",
      ],
    },
  ];

  const DIRS = [
    { key: "n", dr: -1, dc: 0 },
    { key: "e", dr: 0, dc: 1 },
    { key: "s", dr: 1, dc: 0 },
    { key: "w", dr: 0, dc: -1 },
  ];

  function deepFreeze(obj) {
    if (obj === null || typeof obj !== "object") return obj;
    Object.freeze(obj);
    for (const key of Object.keys(obj)) {
      deepFreeze(obj[key]);
    }
    return obj;
  }

  function parseLevel(levelDef) {
    const rows = levelDef.rows.length;
    const cols = levelDef.rows[0].length;
    const tiles = [];
    let springIndex = -1;

    for (let r = 0; r < rows; r++) {
      const line = levelDef.rows[r];
      if (line.length !== cols) {
        throw new Error(`Level ${levelDef.id} row ${r} has inconsistent width`);
      }
      for (let c = 0; c < cols; c++) {
        const ch = line[c];
        const index = r * cols + c;
        let tile;

        if (ch === "S") {
          springIndex = index;
          tile = {
            index,
            row: r,
            col: c,
            kind: "spring",
            toggleable: false,
            initialOpen: true,
            open: true,
            plantId: null,
            plantName: null,
          };
        } else if (PLANT_META[ch]) {
          tile = {
            index,
            row: r,
            col: c,
            kind: "plant",
            toggleable: false,
            initialOpen: false,
            open: false,
            plantId: PLANT_META[ch].id,
            plantName: PLANT_META[ch].name,
          };
        } else if (ch === "#") {
          tile = {
            index,
            row: r,
            col: c,
            kind: "obstacle",
            toggleable: false,
            initialOpen: false,
            open: false,
            plantId: null,
            plantName: null,
          };
        } else if (ch === "F") {
          tile = {
            index,
            row: r,
            col: c,
            kind: "fixed",
            toggleable: false,
            initialOpen: true,
            open: true,
            plantId: null,
            plantName: null,
          };
        } else if (ch === "V" || ch === "O") {
          const isOpen = ch === "O";
          tile = {
            index,
            row: r,
            col: c,
            kind: "valve",
            toggleable: true,
            initialOpen: isOpen,
            open: isOpen,
            plantId: null,
            plantName: null,
          };
        } else if (ch === ".") {
          tile = {
            index,
            row: r,
            col: c,
            kind: "channel",
            toggleable: true,
            initialOpen: false,
            open: false,
            plantId: null,
            plantName: null,
          };
        } else {
          throw new Error(`Unknown map symbol "${ch}" in level ${levelDef.id}`);
        }

        tiles.push(tile);
      }
    }

    if (springIndex === -1) {
      throw new Error(`Level ${levelDef.id} is missing a spring tile`);
    }

    return { cols, rows, tiles, springIndex };
  }

  function isConduit(kind) {
    return kind === "channel" || kind === "valve" || kind === "fixed";
  }

  function computeFlow(cols, rows, tiles, waterBudget) {
    const total = cols * rows;
    const wet = new Array(total).fill(false);
    const flowOrder = new Array(total).fill(-1);

    let springIndex = -1;
    for (let i = 0; i < total; i++) {
      if (tiles[i].kind === "spring") {
        springIndex = i;
        break;
      }
    }

    let waterUsed = 0;
    if (springIndex !== -1) {
      const queue = [springIndex];
      wet[springIndex] = true;
      flowOrder[springIndex] = 0;
      let head = 0;

      while (head < queue.length) {
        const u = queue[head++];
        const ur = Math.floor(u / cols);
        const uc = u % cols;

        for (const { dr, dc } of DIRS) {
          const nr = ur + dr;
          const nc = uc + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const v = nr * cols + nc;
          if (wet[v]) continue;
          const neighbor = tiles[v];
          if (isConduit(neighbor.kind) && neighbor.open) {
            wet[v] = true;
            flowOrder[v] = flowOrder[u] + 1;
            waterUsed += 1;
            queue.push(v);
          }
        }
      }
    }

    const overBudget = waterUsed > waterBudget;
    const waterRemaining = waterBudget - waterUsed;

    const plants = [];
    let plantsReached = 0;
    let plantsHydrated = 0;

    for (let i = 0; i < total; i++) {
      const t = tiles[i];
      if (t.kind !== "plant") continue;

      let reached = false;
      for (const { dr, dc } of DIRS) {
        const nr = t.row + dr;
        const nc = t.col + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (wet[nr * cols + nc]) {
          reached = true;
          break;
        }
      }

      const hydrated = reached && !overBudget;
      if (reached) plantsReached += 1;
      if (hydrated) plantsHydrated += 1;

      plants.push({
        id: t.plantId,
        name: t.plantName,
        index: t.index,
        row: t.row,
        col: t.col,
        reached,
        hydrated,
      });
    }

    const plantsTotal = plants.length;
    const allPlantsHydrated = plantsTotal > 0 && plantsHydrated === plantsTotal;
    const won = plantsTotal > 0 && plantsReached === plantsTotal && !overBudget;

    return {
      wet,
      flowOrder,
      waterUsed,
      waterRemaining,
      overBudget,
      plants,
      plantsTotal,
      plantsReached,
      plantsHydrated,
      allPlantsHydrated,
      won,
    };
  }

  function createGardenGame(initialLevelIndex = 0) {
    let levelIndex = 0;
    let levelDef = LEVELS[0];
    let cols = 6;
    let rows = 5;
    let tiles = [];
    let springIndex = 0;
    let history = [];
    let moveCount = 0;
    let cursor = { row: 0, col: 0 };
    let flow = null;
    let lastMessage = "";
    const solvedLevels = new Set();

    function loadLevel(idx, announceReset) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, idx));
      levelIndex = clamped;
      levelDef = LEVELS[levelIndex];
      const parsed = parseLevel(levelDef);
      cols = parsed.cols;
      rows = parsed.rows;
      tiles = parsed.tiles;
      springIndex = parsed.springIndex;
      history = [];
      moveCount = 0;
      cursor = {
        row: tiles[springIndex].row,
        col: tiles[springIndex].col,
      };
      flow = computeFlow(cols, rows, tiles, levelDef.budget);
      lastMessage = announceReset
        ? `${levelDef.name} reset — ${levelDef.budget} drops ready from the spring.`
        : levelDef.hint;
    }

    function describeTileFeedback(tile) {
      if (tile.kind === "spring") {
        return `Natural Spring — supplies up to ${levelDef.budget} drops of water.`;
      }
      if (tile.kind === "fixed") {
        const stateText = flow.wet[tile.index] ? "flowing with water" : "dry";
        return `Fixed Stone Aqueduct (${stateText}) — always open; route around or gate with a valve.`;
      }
      if (tile.kind === "obstacle") {
        return "Garden stone — water cannot flow through this tile.";
      }
      if (tile.kind === "plant") {
        const plant = flow.plants.find((p) => p.index === tile.index);
        if (plant && plant.hydrated) {
          return `${tile.plantName} is happily hydrated and blooming!`;
        }
        if (plant && plant.reached && flow.overBudget) {
          return `${tile.plantName} is connected, but water is over budget — trim ${Math.abs(flow.waterRemaining)} drop${Math.abs(flow.waterRemaining) === 1 ? "" : "s"}.`;
        }
        return `${tile.plantName} is thirsty — bring a flowing water channel next to its basin.`;
      }
      return "";
    }

    function buildDynamicStatus(actionText) {
      if (flow.won) {
        const spare = flow.waterRemaining;
        const spareNote = spare > 0 ? ` with ${spare} drop${spare === 1 ? "" : "s"} to spare` : "";
        return `Garden bloomed! All ${flow.plantsTotal} plants hydrated using ${flow.waterUsed}/${levelDef.budget} drops${spareNote}.`;
      }
      if (flow.overBudget) {
        const over = Math.abs(flow.waterRemaining);
        return `${over} drop${over === 1 ? "" : "s"} over budget (${flow.waterUsed}/${levelDef.budget} used) — close a channel or valve, or press Undo.`;
      }
      if (actionText) {
        const rem = flow.waterRemaining;
        return `${actionText} ${rem} drop${rem === 1 ? "" : "s"} left · ${flow.plantsHydrated}/${flow.plantsTotal} plants hydrated.`;
      }
      return levelDef.hint;
    }

    function getState() {
      const plantByIndex = new Map();
      for (const p of flow.plants) {
        plantByIndex.set(p.index, p);
      }

      const snapshotTiles = tiles.map((t) => {
        const p = plantByIndex.get(t.index);
        return {
          index: t.index,
          row: t.row,
          col: t.col,
          kind: t.kind,
          toggleable: t.toggleable,
          open: t.open,
          wet: flow.wet[t.index],
          flowOrder: flow.flowOrder[t.index],
          plantId: t.plantId,
          plantName: t.plantName,
          reached: p ? p.reached : false,
          hydrated: p ? p.hydrated : false,
        };
      });

      const snapshot = {
        title: "Sunlit Channels",
        levelIndex,
        levelId: levelDef.id,
        levelName: levelDef.name,
        totalLevels: LEVELS.length,
        solvedLevelIds: Array.from(solvedLevels).sort((a, b) => a - b),
        cols,
        rows,
        waterBudget: levelDef.budget,
        waterUsed: flow.waterUsed,
        waterRemaining: flow.waterRemaining,
        overBudget: flow.overBudget,
        plantsTotal: flow.plantsTotal,
        plantsReached: flow.plantsReached,
        plantsHydrated: flow.plantsHydrated,
        allPlantsHydrated: flow.allPlantsHydrated,
        won: flow.won,
        moveCount,
        undoDepth: history.length,
        canUndo: history.length > 0,
        cursor: { row: cursor.row, col: cursor.col },
        statusMessage: lastMessage,
        plants: flow.plants.map((p) => ({
          id: p.id,
          name: p.name,
          row: p.row,
          col: p.col,
          reached: p.reached,
          hydrated: p.hydrated,
        })),
        tiles: snapshotTiles,
      };

      return deepFreeze(snapshot);
    }

    function toggleIndex(index) {
      if (index < 0 || index >= tiles.length) {
        return { changed: false, state: getState() };
      }
      const tile = tiles[index];
      cursor = { row: tile.row, col: tile.col };

      if (!tile.toggleable) {
        lastMessage = describeTileFeedback(tile);
        return { changed: false, state: getState() };
      }

      history.push({
        index,
        prevOpen: tile.open,
        prevMoveCount: moveCount,
      });

      tile.open = !tile.open;
      moveCount += 1;
      flow = computeFlow(cols, rows, tiles, levelDef.budget);

      if (flow.won) {
        solvedLevels.add(levelDef.id);
      }

      const noun = tile.kind === "valve" ? "Sluice valve" : "Channel";
      const verb = tile.open ? "opened" : "closed";
      lastMessage = buildDynamicStatus(`${noun} ${verb}.`);

      return { changed: true, state: getState() };
    }

    function toggleTile(row, col) {
      if (row < 0 || row >= rows || col < 0 || col >= cols) {
        return { changed: false, state: getState() };
      }
      return toggleIndex(row * cols + col);
    }

    function undo() {
      if (history.length === 0) {
        lastMessage = "Nothing to undo yet.";
        return { changed: false, state: getState() };
      }

      const prev = history.pop();
      const tile = tiles[prev.index];
      tile.open = prev.prevOpen;
      moveCount = prev.prevMoveCount;
      cursor = { row: tile.row, col: tile.col };
      flow = computeFlow(cols, rows, tiles, levelDef.budget);

      const noun = tile.kind === "valve" ? "sluice valve" : "channel";
      lastMessage = buildDynamicStatus(`Undid ${noun} toggle.`);

      return { changed: true, state: getState() };
    }

    function reset() {
      loadLevel(levelIndex, true);
      return getState();
    }

    function selectLevel(idx) {
      loadLevel(idx, false);
      return getState();
    }

    function moveCursor(dRow, dCol) {
      const nextRow = Math.max(0, Math.min(rows - 1, cursor.row + dRow));
      const nextCol = Math.max(0, Math.min(cols - 1, cursor.col + dCol));
      cursor = { row: nextRow, col: nextCol };
      return { row: cursor.row, col: cursor.col };
    }

    function setCursor(row, col) {
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        cursor = { row, col };
      }
      return { row: cursor.row, col: cursor.col };
    }

    loadLevel(initialLevelIndex, false);

    return {
      getState,
      toggleTile,
      toggleIndex,
      undo,
      reset,
      selectLevel,
      moveCursor,
      setCursor,
    };
  }

  /* =========================================================================
   * Inline SVG Rendering Helpers (Browser Only)
   * ========================================================================= */

  function getNeighborConnections(state, tile) {
    const { cols, rows, tiles } = state;
    const trough = { n: false, e: false, s: false, w: false };
    const water = { n: false, e: false, s: false, w: false };
    const plantArm = { n: false, e: false, s: false, w: false };

    for (const { key, dr, dc } of DIRS) {
      const nr = tile.row + dr;
      const nc = tile.col + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nb = tiles[nr * cols + nc];

      // Carved stone trough alignment
      if (tile.kind === "fixed") {
        if (nb.kind === "spring" || nb.kind === "fixed" || nb.kind === "valve" || (nb.kind === "channel" && nb.open)) {
          trough[key] = true;
        }
        if (nb.kind === "plant") {
          plantArm[key] = true;
        }
      } else if (tile.kind === "valve") {
        if (nb.kind === "spring" || nb.kind === "fixed" || nb.kind === "valve" || (nb.kind === "channel" && nb.open)) {
          trough[key] = true;
        }
        if (nb.kind === "plant" && tile.open) {
          plantArm[key] = true;
        }
      } else if (tile.kind === "channel" && tile.open) {
        if (nb.kind === "spring" || nb.kind === "fixed" || (nb.kind === "valve" && nb.open) || (nb.kind === "channel" && nb.open)) {
          trough[key] = true;
        }
        if (nb.kind === "plant") {
          plantArm[key] = true;
        }
      } else if (tile.kind === "spring") {
        if (nb.wet || nb.kind === "fixed") {
          trough[key] = true;
        }
      } else if (tile.kind === "plant") {
        if (nb.wet) {
          water[key] = true;
        }
      }

      // Live water stream alignment
      if (tile.wet) {
        if (nb.wet || nb.kind === "plant") {
          water[key] = true;
        }
      }
    }

    return { trough, water, plantArm };
  }

  function buildArmsPath(flags, reach) {
    let d = "";
    if (flags.n) d += ` M 50 50 L 50 ${50 - reach}`;
    if (flags.e) d += ` M 50 50 L ${50 + reach} 50`;
    if (flags.s) d += ` M 50 50 L 50 ${50 + reach}`;
    if (flags.w) d += ` M 50 50 L ${50 - reach} 50`;
    return d;
  }

  function renderSpringSvg(state, tile) {
    const { water } = getNeighborConnections(state, tile);
    const over = state.overBudget;
    const armPath = buildArmsPath(water, 50);
    const streamMain = over ? "#d98d3c" : "#2da3d6";
    const streamGleam = over ? "#f8d39a" : "#8ee2fb";

    return `
      <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${armPath ? `<path d="${armPath}" stroke="#b9aa8d" stroke-width="34" stroke-linecap="butt" fill="none"/>` : ""}
        ${armPath ? `<path d="${armPath}" stroke="${streamMain}" stroke-width="22" stroke-linecap="butt" fill="none"/>` : ""}
        ${armPath ? `<path d="${armPath}" stroke="${streamGleam}" stroke-width="6" stroke-linecap="round" fill="none" class="${over ? "water-stream-over" : "water-stream-gleam"}"/>` : ""}
        <circle cx="50" cy="50" r="38" fill="#d9ccb1" stroke="#a69372" stroke-width="3"/>
        <circle cx="50" cy="50" r="31" fill="${over ? "#c77e32" : "#1e88ba"}"/>
        <circle cx="50" cy="50" r="24" fill="${over ? "#e09c4d" : "#38b2e3"}"/>
        <circle cx="50" cy="50" r="18" fill="none" stroke="#d4f4ff" stroke-width="2.5" class="spring-ripple"/>
        <circle cx="50" cy="50" r="10" fill="#eefbff" opacity="0.92"/>
        <path d="M50 42 C54 47 56 50 56 53 A6 6 0 1 1 44 53 C44 50 46 47 50 42 Z" fill="${over ? "#b86c22" : "#1674a2"}"/>
      </svg>
    `;
  }

  function renderPlantSvg(state, tile) {
    const { water } = getNeighborConnections(state, tile);
    const armPath = buildArmsPath(water, 50);
    const over = state.overBudget;
    const hydrated = tile.hydrated;
    const underfed = tile.reached && over;
    const streamColor = over ? "#d98d3c" : "#2da3d6";

    let plantArt = "";
    if (tile.plantId === "marigold") {
      if (hydrated) {
        plantArt = `
          <path d="M50 66 L50 44" stroke="#2f7a49" stroke-width="4" stroke-linecap="round"/>
          <path d="M50 60 C40 58 34 52 34 48 C41 48 47 52 50 58 Z" fill="#41945c"/>
          <path d="M50 60 C60 58 66 52 66 48 C59 48 53 52 50 58 Z" fill="#35834f"/>
          <g transform="translate(50 39)">
            <circle cx="0" cy="-12" r="6.5" fill="#f39c12"/>
            <circle cx="10.5" cy="-6" r="6.5" fill="#f7b229"/>
            <circle cx="10.5" cy="6" r="6.5" fill="#f39c12"/>
            <circle cx="0" cy="12" r="6.5" fill="#f7b229"/>
            <circle cx="-10.5" cy="6" r="6.5" fill="#f39c12"/>
            <circle cx="-10.5" cy="-6" r="6.5" fill="#f7b229"/>
            <circle cx="0" cy="0" r="8.5" fill="#ffd95c"/>
            <circle cx="0" cy="0" r="4" fill="#d97706"/>
          </g>
        `;
      } else {
        const budColor = underfed ? "#d98829" : "#c79a4b";
        const stemColor = underfed ? "#5c703c" : "#676049";
        plantArt = `
          <path d="M50 66 Q50 51 58 44" stroke="${stemColor}" stroke-width="3.8" fill="none" stroke-linecap="round"/>
          <path d="M50 60 Q40 57 36 63" stroke="${stemColor}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
          <circle cx="60" cy="44" r="7" fill="${budColor}" stroke="#705526" stroke-width="1.6"/>
          <circle cx="60" cy="44" r="3" fill="#fff3d6"/>
        `;
      }
    } else if (tile.plantId === "lavender") {
      if (hydrated) {
        plantArt = `
          <path d="M50 67 L50 32 M50 66 L38 40 M50 66 L62 40" stroke="#3c8256" stroke-width="3" stroke-linecap="round"/>
          <ellipse cx="50" cy="30" rx="4.2" ry="6.5" fill="#7d63cb"/>
          <ellipse cx="50" cy="40" rx="4.6" ry="5.5" fill="#9a82e3"/>
          <ellipse cx="38" cy="38" rx="3.8" ry="5.5" transform="rotate(-20 38 38)" fill="#8b71d8"/>
          <ellipse cx="42" cy="47" rx="3.6" ry="4.5" transform="rotate(-18 42 47)" fill="#a893ed"/>
          <ellipse cx="62" cy="38" rx="3.8" ry="5.5" transform="rotate(20 62 38)" fill="#7d63cb"/>
          <ellipse cx="58" cy="47" rx="3.6" ry="4.5" transform="rotate(18 58 47)" fill="#a893ed"/>
        `;
      } else {
        const budColor = underfed ? "#966db0" : "#87759c";
        const stemColor = underfed ? "#5e7045" : "#665f4b";
        plantArt = `
          <path d="M50 67 Q49 51 39 44 M50 67 Q52 51 62 46" stroke="${stemColor}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
          <ellipse cx="38" cy="43" rx="4.4" ry="6" transform="rotate(-40 38 43)" fill="${budColor}" stroke="#574a69" stroke-width="1.4"/>
          <ellipse cx="63" cy="45" rx="4.4" ry="6" transform="rotate(38 63 45)" fill="${budColor}" stroke="#574a69" stroke-width="1.4"/>
        `;
      }
    } else {
      // Mint
      if (hydrated) {
        plantArt = `
          <path d="M50 67 L50 38" stroke="#246e48" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M50 58 C36 58 29 49 33 41 C41 40 48 47 50 56 Z" fill="#2f9e66"/>
          <path d="M50 58 C64 58 71 49 67 41 C59 40 52 47 50 56 Z" fill="#278a58"/>
          <path d="M50 47 C38 44 35 34 42 29 C48 31 51 39 50 47 Z" fill="#52bf86"/>
          <path d="M50 47 C62 44 65 34 58 29 C52 31 49 39 50 47 Z" fill="#3dad73"/>
          <circle cx="50" cy="28" r="4" fill="#fffdf6"/>
        `;
      } else {
        const leafColor = underfed ? "#658f51" : "#78845c";
        const stemColor = underfed ? "#4f683c" : "#5e5a46";
        plantArt = `
          <path d="M50 66 Q50 51 44 45" stroke="${stemColor}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
          <path d="M48 56 C37 58 33 62 34 66 C42 66 46 61 48 56 Z" fill="${leafColor}" stroke="#4e583b" stroke-width="1.3"/>
          <path d="M50 52 C60 54 65 59 63 64 C56 63 52 57 50 52 Z" fill="${leafColor}" stroke="#4e583b" stroke-width="1.3"/>
        `;
      }
    }

    // Status corner badge (shape + symbol for full colorblind clarity)
    let badge = "";
    if (hydrated) {
      badge = `
        <circle cx="81" cy="19" r="10.5" fill="#2c6e49" stroke="#fffdf7" stroke-width="2"/>
        <path d="M76.5 19.3 L79.8 22.6 L85.8 16.2" stroke="#fffdf7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      `;
    } else if (underfed) {
      badge = `
        <circle cx="81" cy="19" r="10.5" fill="#c97b28" stroke="#fffdf7" stroke-width="2"/>
        <path d="M81 14 L81 20.5 M81 24 L81 24.4" stroke="#fffdf7" stroke-width="2.4" stroke-linecap="round"/>
      `;
    } else {
      badge = `
        <circle cx="81" cy="19" r="10" fill="#fffdf7" stroke="#b5a387" stroke-width="1.8"/>
        <path d="M81 13 C84 16.8 85 19 85 20.8 A4 4 0 1 1 77 20.8 C77 19 78 16.8 81 13 Z" fill="none" stroke="#857762" stroke-width="1.8"/>
      `;
    }

    return `
      <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${armPath ? `<path d="${armPath}" stroke="#c2b194" stroke-width="24" fill="none"/>` : ""}
        ${armPath ? `<path d="${armPath}" stroke="${streamColor}" stroke-width="14" fill="none"/>` : ""}
        ${hydrated ? `<circle cx="50" cy="50" r="39" fill="rgba(71, 148, 104, 0.16)" class="plant-bloom-halo"/>` : ""}
        <circle cx="50" cy="54" r="31" fill="${hydrated ? "#d7835b" : "#cc8d6c"}" stroke="#9b5c3e" stroke-width="2.5"/>
        <circle cx="50" cy="54" r="25" fill="${hydrated ? "#70533c" : "#d6c3a5"}"/>
        <path d="M35 67 Q50 76 65 67 L62 79 Q50 85 38 79 Z" fill="#b96441" stroke="#8d492d" stroke-width="1.8"/>
        ${plantArt}
        ${badge}
      </svg>
    `;
  }

  function renderObstacleSvg(tile) {
    const variant = (tile.row * 3 + tile.col) % 3;
    if (variant === 0) {
      // Sunlit mossy garden boulder
      return `
        <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="52" cy="70" rx="33" ry="14" fill="rgba(96, 80, 56, 0.18)"/>
          <path d="M22 65 C18 46 30 28 50 26 C70 24 82 40 80 62 C78 73 65 77 48 77 C32 77 24 73 22 65 Z" fill="#b7ad9a" stroke="#8e8472" stroke-width="2.5"/>
          <path d="M29 47 C34 34 47 29 61 32 C54 38 43 44 33 52 Z" fill="#d3cab9" opacity="0.75"/>
          <path d="M58 55 C64 51 73 53 75 61 C69 65 60 64 56 59 Z" fill="#6b945e"/>
          <circle cx="34" cy="64" r="4" fill="#7aa36a"/>
        </svg>
      `;
    }
    if (variant === 1) {
      // Clipped Mediterranean rosemary hedge
      return `
        <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="18" y="20" width="64" height="62" rx="18" fill="#5e8755" stroke="#42673b" stroke-width="2.5"/>
          <circle cx="36" cy="38" r="14" fill="#729e66"/>
          <circle cx="62" cy="36" r="13" fill="#68945d"/>
          <circle cx="48" cy="58" r="15" fill="#557e4d"/>
          <circle cx="66" cy="58" r="12" fill="#77a36b"/>
          <circle cx="34" cy="58" r="11" fill="#69945d"/>
          <circle cx="42" cy="36" r="2.6" fill="#d6e8c8"/>
          <circle cx="64" cy="44" r="2.4" fill="#d6e8c8"/>
          <circle cx="54" cy="62" r="2.5" fill="#c7deb6"/>
        </svg>
      `;
    }
    // Carved sunlit garden plinth / sundial
    return `
      <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="20" y="20" width="60" height="60" rx="10" fill="#cfc2a8" stroke="#a39478" stroke-width="2.5"/>
        <circle cx="50" cy="50" r="22" fill="#e5dac2" stroke="#9e8e71" stroke-width="2"/>
        <circle cx="50" cy="50" r="15" fill="none" stroke="#b5a587" stroke-width="1.5" stroke-dasharray="3 4"/>
        <path d="M50 50 L62 38 L53 53 Z" fill="#a87c3a"/>
        <circle cx="50" cy="50" r="3.5" fill="#8b6327"/>
      </svg>
    `;
  }

  function renderConduitSvg(state, tile) {
    const { trough, water, plantArm } = getNeighborConnections(state, tile);
    const over = state.overBudget;
    const isFixed = tile.kind === "fixed";
    const isValve = tile.kind === "valve";

    // Closed ordinary channel tile (warm garden paver)
    if (tile.kind === "channel" && !tile.open) {
      return `
        <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="10" y="10" width="80" height="80" rx="10" fill="none" stroke="#d5c6aa" stroke-width="2" stroke-dasharray="6 5"/>
          <circle cx="50" cy="50" r="6" fill="#d8cab0" stroke="#c0ae8e" stroke-width="1.8"/>
        </svg>
      `;
    }

    const combinedTrough = {
      n: trough.n || plantArm.n,
      e: trough.e || plantArm.e,
      s: trough.s || plantArm.s,
      w: trough.w || plantArm.w,
    };

    const troughPath = buildArmsPath(combinedTrough, 50);
    const waterPath = tile.wet ? buildArmsPath(water, 50) : "";

    const wallColor = isFixed ? "#9e8e72" : "#bfb093";
    const bedColor = isFixed ? "#d6cab2" : "#ddd1b9";
    const waterColor = over ? "#d98d3c" : "#2da3d6";
    const waterHighlight = over ? "#f8d39a" : "#8ee2fb";

    // Fixed stone aqueduct masonry framing
    const fixedFrame = isFixed
      ? `<rect x="7" y="7" width="86" height="86" rx="8" fill="none" stroke="#a69578" stroke-width="3"/>
         <circle cx="15" cy="15" r="2.8" fill="#9a896c"/>
         <circle cx="85" cy="15" r="2.8" fill="#9a896c"/>
         <circle cx="15" cy="85" r="2.8" fill="#9a896c"/>
         <circle cx="85" cy="85" r="2.8" fill="#9a896c"/>`
      : "";

    // Brass sluice valve hardware overlay
    let valveOverlay = "";
    if (isValve) {
      const horiz = (trough.w || trough.e) && !(trough.n && trough.s);
      if (!tile.open) {
        // Closed brass sluice gate
        const gateBar = horiz
          ? `<rect x="41" y="16" width="18" height="68" rx="4" fill="#b77b28" stroke="#7a4e13" stroke-width="2.5"/>
             <line x1="50" y1="22" x2="50" y2="78" stroke="#e8bd6d" stroke-width="2.5" stroke-linecap="round"/>`
          : `<rect x="16" y="41" width="68" height="18" rx="4" fill="#b77b28" stroke="#7a4e13" stroke-width="2.5"/>
             <line x1="22" y1="50" x2="78" y2="50" stroke="#e8bd6d" stroke-width="2.5" stroke-linecap="round"/>`;
        valveOverlay = `
          ${gateBar}
          <circle cx="50" cy="50" r="14" fill="#d4993f" stroke="#7a4e13" stroke-width="2.5"/>
          <path d="M44 44 L56 56 M56 44 L44 56" stroke="#7a4e13" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="50" cy="50" r="4" fill="#f7dca3"/>
        `;
      } else {
        // Open brass sluice gate (twin side brackets + open collar)
        valveOverlay = `
          <circle cx="50" cy="50" r="24" fill="none" stroke="#b77b28" stroke-width="5" stroke-dasharray="14 11"/>
          <circle cx="50" cy="50" r="24" fill="none" stroke="#f0c97a" stroke-width="1.6" stroke-dasharray="14 11"/>
          <circle cx="24" cy="24" r="5" fill="#c98d34" stroke="#7a4e13" stroke-width="1.8"/>
          <circle cx="76" cy="76" r="5" fill="#c98d34" stroke="#7a4e13" stroke-width="1.8"/>
        `;
      }
    }

    return `
      <svg class="tile-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${fixedFrame}
        <circle cx="50" cy="50" r="21" fill="${wallColor}"/>
        ${troughPath ? `<path d="${troughPath}" stroke="${wallColor}" stroke-width="40" stroke-linecap="butt" fill="none"/>` : ""}
        <circle cx="50" cy="50" r="15" fill="${bedColor}"/>
        ${troughPath ? `<path d="${troughPath}" stroke="${bedColor}" stroke-width="30" stroke-linecap="butt" fill="none"/>` : ""}
        ${
          tile.wet
            ? `
          <circle cx="50" cy="50" r="12.5" fill="${waterColor}"/>
          ${waterPath ? `<path d="${waterPath}" stroke="${waterColor}" stroke-width="24" stroke-linecap="butt" fill="none"/>` : ""}
          <circle cx="50" cy="50" r="4.5" fill="${waterHighlight}" opacity="0.85"/>
          ${waterPath ? `<path d="${waterPath}" stroke="${waterHighlight}" stroke-width="5.5" stroke-linecap="round" fill="none" class="${over ? "water-stream-over" : "water-stream-gleam"}"/>` : ""}
        `
            : `
          <circle cx="50" cy="50" r="5" fill="#c6b79b" opacity="0.7"/>
        `
        }
        ${valveOverlay}
      </svg>
    `;
  }

  function renderTileSvg(state, tile) {
    if (tile.kind === "spring") return renderSpringSvg(state, tile);
    if (tile.kind === "plant") return renderPlantSvg(state, tile);
    if (tile.kind === "obstacle") return renderObstacleSvg(tile);
    return renderConduitSvg(state, tile);
  }

  function buildTileAriaLabel(state, tile) {
    const pos = `Row ${tile.row + 1}, Column ${tile.col + 1}`;
    if (tile.kind === "spring") {
      return `${pos}: Natural Spring. Water source, ${state.waterBudget} drop budget.`;
    }
    if (tile.kind === "obstacle") {
      return `${pos}: Garden stone. Impassable.`;
    }
    if (tile.kind === "plant") {
      const status = tile.hydrated
        ? "hydrated and blooming"
        : tile.reached && state.overBudget
          ? "connected, waiting for water within budget"
          : "thirsty";
      return `${pos}: ${tile.plantName} plant, ${status}.`;
    }
    if (tile.kind === "fixed") {
      const flowDesc = tile.wet
        ? state.overBudget
          ? "flowing over budget"
          : "flowing with water"
        : "dry";
      return `${pos}: Fixed stone aqueduct, always open, ${flowDesc}.`;
    }
    const noun = tile.kind === "valve" ? "Brass sluice valve" : "Channel tile";
    const openDesc = tile.open
      ? tile.wet
        ? state.overBudget
          ? "open, flowing over budget"
          : "open and flowing with water"
        : "open and dry"
      : "closed";
    const action = tile.open ? "Press Space or Enter to close." : "Press Space or Enter to open.";
    return `${pos}: ${noun}, ${openDesc}. ${action}`;
  }

  /* =========================================================================
   * Browser UI Mounting
   * ========================================================================= */

  function mountBrowserApp() {
    const gridEl = document.getElementById("garden-grid");
    if (!gridEl) return;

    const subtitleEl = document.getElementById("level-subtitle");
    const waterMeterEl = document.getElementById("water-meter");
    const waterReadoutEl = document.getElementById("water-readout");
    const dropletBarEl = document.getElementById("droplet-bar");
    const plantTrackerEl = document.getElementById("plant-tracker");
    const courtyardFrameEl = document.getElementById("courtyard-frame");
    const statusStripEl = document.getElementById("status-strip");
    const statusTextEl = document.getElementById("status-text");
    const winActionsEl = document.getElementById("win-actions");
    const btnNextEl = document.getElementById("btn-next-level");
    const btnUndoEl = document.getElementById("btn-undo");
    const btnResetEl = document.getElementById("btn-reset");
    const movesPillEl = document.getElementById("moves-pill");
    const levelTabEls = Array.from(document.querySelectorAll(".level-tab"));

    const game = createGardenGame(0);
    let tileButtons = [];

    function buildGridSkeleton(state) {
      gridEl.innerHTML = "";
      tileButtons = [];

      for (let r = 0; r < state.rows; r++) {
        const rowEl = document.createElement("div");
        rowEl.className = "garden-row";
        rowEl.setAttribute("role", "row");

        for (let c = 0; c < state.cols; c++) {
          const idx = r * state.cols + c;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tile";
          btn.setAttribute("role", "gridcell");
          btn.dataset.index = String(idx);
          btn.dataset.row = String(r);
          btn.dataset.col = String(c);

          btn.addEventListener("click", () => {
            game.toggleIndex(idx);
            render(true);
          });

          btn.addEventListener("focus", () => {
            game.setCursor(r, c);
            updateRovingTabIndex(game.getState());
          });

          rowEl.appendChild(btn);
          tileButtons.push(btn);
        }

        gridEl.appendChild(rowEl);
      }
    }

    function updateRovingTabIndex(state) {
      const activeIdx = state.cursor.row * state.cols + state.cursor.col;
      for (let i = 0; i < tileButtons.length; i++) {
        tileButtons[i].tabIndex = i === activeIdx ? 0 : -1;
      }
    }

    function render(focusCursor = false) {
      const state = game.getState();

      if (tileButtons.length !== state.tiles.length) {
        buildGridSkeleton(state);
      }

      // Header & level tabs
      subtitleEl.textContent = `${state.levelId}. ${state.levelName}`;
      for (const tab of levelTabEls) {
        const tabIdx = Number(tab.dataset.level);
        const isCurrent = tabIdx === state.levelIndex;
        const isSolved = state.solvedLevelIds.includes(tabIdx + 1);
        tab.setAttribute("aria-pressed", String(isCurrent));
        tab.classList.toggle("is-solved", isSolved);
        tab.title = LEVELS[tabIdx].name + (isSolved ? " (Solved)" : "");
      }

      // Water budget readout & droplet bar
      waterMeterEl.classList.toggle("is-over", state.overBudget);
      if (state.overBudget) {
        const over = Math.abs(state.waterRemaining);
        waterReadoutEl.innerHTML = `<strong>+${over}</strong> over budget <span class="meter-fraction">(${state.waterUsed}/${state.waterBudget} used)</span>`;
      } else {
        const dropWord = state.waterRemaining === 1 ? "drop" : "drops";
        waterReadoutEl.innerHTML = `<strong>${state.waterRemaining}</strong> ${dropWord} left <span class="meter-fraction">(${state.waterUsed}/${state.waterBudget} used)</span>`;
      }

      const pips = [];
      for (let i = 0; i < state.waterBudget; i++) {
        const isRemaining = i < Math.max(0, state.waterRemaining);
        pips.push(`<span class="droplet-pip ${isRemaining ? "" : "is-used"}" aria-hidden="true"></span>`);
      }
      if (state.overBudget) {
        const extra = Math.min(8, Math.abs(state.waterRemaining));
        for (let i = 0; i < extra; i++) {
          pips.push(`<span class="droplet-pip is-over" aria-hidden="true"></span>`);
        }
      }
      dropletBarEl.innerHTML = pips.join("");
      dropletBarEl.setAttribute(
        "aria-label",
        state.overBudget
          ? `${Math.abs(state.waterRemaining)} drops over the ${state.waterBudget}-drop budget`
          : `${state.waterRemaining} of ${state.waterBudget} water drops remaining`
      );

      // Plant status pills
      plantTrackerEl.innerHTML = state.plants
        .map((p) => {
          const cls = p.hydrated ? "is-hydrated" : p.reached && state.overBudget ? "is-underfed" : "";
          const icon = p.hydrated ? "✓" : p.reached && state.overBudget ? "!" : "○";
          return `<span class="plant-badge ${cls}"><span class="plant-state-icon" aria-hidden="true">${icon}</span>${p.name}</span>`;
        })
        .join("");

      // Frame & grid tiles
      courtyardFrameEl.classList.toggle("is-won", state.won);
      courtyardFrameEl.classList.toggle("is-over", state.overBudget);

      for (let i = 0; i < state.tiles.length; i++) {
        const tile = state.tiles[i];
        const btn = tileButtons[i];

        btn.className = [
          "tile",
          `tile-${tile.kind}`,
          tile.toggleable ? "is-toggleable" : "",
          tile.open ? "tile-open" : "",
          tile.wet ? "tile-wet" : "",
          state.overBudget ? "is-over" : "",
          tile.hydrated ? "is-hydrated" : "",
          tile.reached && state.overBudget ? "is-underfed" : "",
        ]
          .filter(Boolean)
          .join(" ");

        btn.setAttribute("aria-label", buildTileAriaLabel(state, tile));
        if (tile.toggleable) {
          btn.setAttribute("aria-pressed", String(tile.open));
        } else {
          btn.removeAttribute("aria-pressed");
        }
        btn.innerHTML = renderTileSvg(state, tile);
      }

      updateRovingTabIndex(state);

      if (focusCursor) {
        const activeIdx = state.cursor.row * state.cols + state.cursor.col;
        if (tileButtons[activeIdx]) {
          tileButtons[activeIdx].focus();
        }
      }

      // Status strip & win actions
      statusStripEl.classList.toggle("is-won", state.won);
      statusStripEl.classList.toggle("is-over", state.overBudget);
      statusTextEl.textContent = state.statusMessage;

      if (state.won) {
        winActionsEl.hidden = false;
        const hasNext = state.levelIndex < state.totalLevels - 1;
        btnNextEl.textContent = hasNext ? "Next Garden →" : "Replay Garden I";
      } else {
        winActionsEl.hidden = true;
      }

      // Controls
      btnUndoEl.disabled = !state.canUndo;
      movesPillEl.textContent = `Moves: ${state.moveCount}`;
    }

    // Control event listeners
    btnUndoEl.addEventListener("click", () => {
      game.undo();
      render(false);
    });

    btnResetEl.addEventListener("click", () => {
      game.reset();
      render(false);
    });

    btnNextEl.addEventListener("click", () => {
      const cur = game.getState();
      const nextIdx = cur.levelIndex < cur.totalLevels - 1 ? cur.levelIndex + 1 : 0;
      game.selectLevel(nextIdx);
      render(true);
    });

    for (const tab of levelTabEls) {
      tab.addEventListener("click", () => {
        const idx = Number(tab.dataset.level);
        game.selectLevel(idx);
        render(true);
      });
    }

    // Keyboard controls (grid navigation + quick shortcuts)
    gridEl.addEventListener("keydown", (event) => {
      const key = event.key;
      let handled = true;

      if (key === "ArrowUp" || key === "w" || key === "W") {
        game.moveCursor(-1, 0);
      } else if (key === "ArrowDown" || key === "s" || key === "S") {
        game.moveCursor(1, 0);
      } else if (key === "ArrowLeft" || key === "a" || key === "A") {
        game.moveCursor(0, -1);
      } else if (key === "ArrowRight" || key === "d" || key === "D") {
        game.moveCursor(0, 1);
      } else if (key === "Home") {
        const cur = game.getState().cursor;
        game.setCursor(cur.row, 0);
      } else if (key === "End") {
        const st = game.getState();
        game.setCursor(st.cursor.row, st.cols - 1);
      } else {
        handled = false;
      }

      if (handled) {
        event.preventDefault();
        render(true);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.altKey) return;
      const key = event.key.toLowerCase();

      if ((event.ctrlKey || event.metaKey) && key === "z") {
        event.preventDefault();
        game.undo();
        render(false);
        return;
      }

      if (event.ctrlKey || event.metaKey) return;

      if (key === "z" || event.key === "Backspace") {
        event.preventDefault();
        game.undo();
        render(false);
      } else if (key === "r") {
        event.preventDefault();
        game.reset();
        render(false);
      } else if (key === "1" || key === "2" || key === "3") {
        event.preventDefault();
        game.selectLevel(Number(key) - 1);
        render(true);
      }
    });

    // Expose strictly read-only window.__GARDEN_PUZZLE__
    const publicApi = Object.freeze({
      getState() {
        return game.getState();
      },
      reset() {
        game.reset();
        render(false);
        return game.getState();
      },
    });

    if (!Object.prototype.hasOwnProperty.call(window, "__GARDEN_PUZZLE__")) {
      Object.defineProperty(window, "__GARDEN_PUZZLE__", {
        value: publicApi,
        writable: false,
        configurable: false,
        enumerable: true,
      });
    }

    render(false);
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountBrowserApp, { once: true });
    } else {
      mountBrowserApp();
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      LEVELS,
      PLANT_META,
      computeFlow,
      createGardenGame,
    };
  }
})(typeof window !== "undefined" ? window : globalThis);
