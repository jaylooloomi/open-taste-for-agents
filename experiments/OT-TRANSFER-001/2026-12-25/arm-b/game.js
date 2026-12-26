(function (root) {
  'use strict';

  const DIRS = {
    N: { dr: -1, dc: 0, opp: 'S', x: 50, y: 0 },
    E: { dr: 0, dc: 1, opp: 'W', x: 100, y: 50 },
    S: { dr: 1, dc: 0, opp: 'N', x: 50, y: 100 },
    W: { dr: 0, dc: -1, opp: 'E', x: 0, y: 50 }
  };

  // Handcrafted 6x5 sunlit terrace garden puzzle:
  // - Fixed water supply: 13 drops
  // - 8 interactive reversible tiles (5 sluice valves + 3 pivot stone diverters)
  // - 3 genuinely distinct winning routes (Central Aqueduct, Shaded Rim, Terrace Uplift), all 13/13 drops
  // - Zero dead tiles, zero dead orientations, zero timers or hazards
  const PUZZLE_CONFIG = Object.freeze({
    title: 'Sunlit Channels',
    rows: 5,
    cols: 6,
    waterBudget: 13,
    spring: Object.freeze({ row: 2, col: 0 }),
    cells: [
      // Row 0
      [
        { kind: 'garden', decor: 'fern', cost: 0, states: [''] },
        { kind: 'stone', cost: 1, states: ['ES'] },
        {
          id: 'V0',
          kind: 'valve',
          label: 'North Rim Valve',
          cost: 1,
          states: ['', 'EW'],
          stateLabels: ['Closed', 'Open'],
          channelDirs: 'EW',
          initialState: 1
        },
        {
          id: 'P1',
          kind: 'plant',
          plantKey: 'marigold',
          name: 'Marigold',
          cost: 1,
          states: ['WES']
        },
        {
          id: 'V1',
          kind: 'valve',
          label: 'Northeast Terrace Valve',
          cost: 1,
          states: ['', 'WS'],
          stateLabels: ['Closed', 'Open'],
          channelDirs: 'WS',
          initialState: 0
        },
        { kind: 'garden', decor: 'pebbles', cost: 0, states: [''] }
      ],
      // Row 1
      [
        { kind: 'garden', decor: 'paver', cost: 0, states: [''] },
        { kind: 'stone', cost: 1, states: ['NS'] },
        { kind: 'garden', decor: 'herb', cost: 0, states: [''] },
        {
          id: 'V2',
          kind: 'valve',
          label: 'Upper Sandstone Valve',
          sandstone: true,
          cost: 2,
          states: ['', 'NS'],
          stateLabels: ['Closed', 'Open (2 drops)'],
          channelDirs: 'NS',
          initialState: 1
        },
        { kind: 'stone', cost: 1, states: ['NS'] },
        { kind: 'garden', decor: 'paver', cost: 0, states: [''] }
      ],
      // Row 2
      [
        { kind: 'spring', label: 'Hillside Spring', cost: 0, states: ['E'] },
        {
          id: 'D1',
          kind: 'diverter',
          label: 'West Stone Diverter',
          cost: 1,
          states: ['WNS', 'WE'],
          stateLabels: ['Rim Split (N & S)', 'Central Ridge (E)'],
          initialState: 1
        },
        { kind: 'sand', sandstone: true, label: 'Sun-Baked Sandstone', cost: 2, states: ['EW'] },
        {
          id: 'D2',
          kind: 'diverter',
          label: 'Center Hub Diverter',
          cost: 1,
          states: ['WNS', 'NES'],
          stateLabels: ['West Split (N & S)', 'East Uplift (N, E & S)'],
          initialState: 0
        },
        {
          id: 'D3',
          kind: 'diverter',
          label: 'East Stone Diverter',
          cost: 1,
          states: ['WE', 'NE'],
          stateLabels: ['Straight (W to E)', 'North Bend (N to E)'],
          initialState: 0
        },
        {
          id: 'P2',
          kind: 'plant',
          plantKey: 'lavender',
          name: 'Lavender',
          cost: 1,
          states: ['W']
        }
      ],
      // Row 3
      [
        { kind: 'garden', decor: 'paver', cost: 0, states: [''] },
        { kind: 'stone', cost: 1, states: ['NS'] },
        { kind: 'garden', decor: 'pebbles', cost: 0, states: [''] },
        {
          id: 'V6',
          kind: 'valve',
          label: 'South Hub Valve',
          cost: 1,
          states: ['', 'NS'],
          stateLabels: ['Closed', 'Open'],
          channelDirs: 'NS',
          initialState: 0
        },
        { kind: 'garden', decor: 'herb', cost: 0, states: [''] },
        { kind: 'garden', decor: 'paver', cost: 0, states: [''] }
      ],
      // Row 4
      [
        { kind: 'garden', decor: 'herb', cost: 0, states: [''] },
        { kind: 'stone', cost: 1, states: ['NE'] },
        {
          id: 'V7',
          kind: 'valve',
          label: 'South Rim Valve',
          cost: 1,
          states: ['', 'EW'],
          stateLabels: ['Closed', 'Open'],
          channelDirs: 'EW',
          initialState: 0
        },
        {
          id: 'P3',
          kind: 'plant',
          plantKey: 'verbena',
          name: 'Verbena',
          cost: 1,
          states: ['WN']
        },
        { kind: 'garden', decor: 'pebbles', cost: 0, states: [''] },
        { kind: 'garden', decor: 'fern', cost: 0, states: [''] }
      ]
    ]
  });

  function cellKey(row, col) {
    return row + ',' + col;
  }

  function getInteractiveSpecs(config) {
    const list = [];
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        const cell = config.cells[r][c];
        if (cell.kind === 'valve' || cell.kind === 'diverter') {
          list.push({ row: r, col: c, cell });
        }
      }
    }
    return list;
  }

  function getPlantSpecs(config) {
    const list = [];
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        const cell = config.cells[r][c];
        if (cell.kind === 'plant') {
          list.push({ row: r, col: c, cell });
        }
      }
    }
    return list;
  }

  function createInitialControlMap(config) {
    const map = {};
    for (const item of getInteractiveSpecs(config)) {
      map[item.cell.id] = item.cell.initialState;
    }
    return map;
  }

  function identifyRoute(wetSet) {
    if (wetSet.has('2,2') && wetSet.has('1,3')) {
      return {
        name: 'Central Aqueduct',
        summary: '11 wet tiles — bridged the warm sandstone to keep the path compact.'
      };
    }
    if (wetSet.has('0,4') && wetSet.has('1,4') && !wetSet.has('2,2')) {
      return {
        name: 'Shaded Rim',
        summary: '13 wet tiles — bypassed all dry sandstone around the cool stone terrace.'
      };
    }
    if (wetSet.has('3,3') && wetSet.has('2,3') && !wetSet.has('2,2')) {
      return {
        name: 'Terrace Uplift',
        summary: '13 wet tiles — routed through Verbena up into the central hub without touching sandstone.'
      };
    }
    return {
      name: 'Balanced Terrace',
      summary: 'All 3 plants blooming within the 13-drop spring supply.'
    };
  }

  function evaluateBoard(config, controlStates) {
    const conns = new Map();
    const costs = new Map();

    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        const cell = config.cells[r][c];
        const key = cellKey(r, c);
        if (cell.kind === 'valve' || cell.kind === 'diverter') {
          const idx = controlStates[cell.id] ? 1 : 0;
          const dirs = cell.states[idx];
          conns.set(key, dirs);
          costs.set(key, dirs.length > 0 ? cell.cost : 0);
        } else {
          conns.set(key, cell.states[0]);
          costs.set(key, cell.cost);
        }
      }
    }

    const springKey = cellKey(config.spring.row, config.spring.col);
    const wetSet = new Set([springKey]);
    const queue = [{ row: config.spring.row, col: config.spring.col }];

    while (queue.length > 0) {
      const cur = queue.shift();
      const curKey = cellKey(cur.row, cur.col);
      const curDirs = conns.get(curKey) || '';

      for (let i = 0; i < curDirs.length; i++) {
        const d = curDirs[i];
        const info = DIRS[d];
        const nr = cur.row + info.dr;
        const nc = cur.col + info.dc;
        if (nr < 0 || nr >= config.rows || nc < 0 || nc >= config.cols) continue;
        const nKey = cellKey(nr, nc);
        if (wetSet.has(nKey)) continue;
        const nDirs = conns.get(nKey) || '';
        if (nDirs.includes(info.opp)) {
          wetSet.add(nKey);
          queue.push({ row: nr, col: nc });
        }
      }
    }

    let waterUsed = 0;
    const wetTiles = [];
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.cols; c++) {
        const key = cellKey(r, c);
        if (wetSet.has(key)) {
          const tileCost = costs.get(key) || 0;
          waterUsed += tileCost;
          wetTiles.push({ row: r, col: c, cost: tileCost });
        }
      }
    }

    const overBudget = waterUsed > config.waterBudget;
    const pressure = overBudget ? 'low' : 'full';

    const plantSpecs = getPlantSpecs(config);
    const plants = plantSpecs.map(({ row, col, cell }) => {
      const reached = wetSet.has(cellKey(row, col));
      const hydrated = reached && !overBudget;
      const status = hydrated ? 'hydrated' : reached ? 'low-pressure' : 'thirsty';
      return {
        id: cell.id,
        plantKey: cell.plantKey,
        name: cell.name,
        row,
        col,
        reached,
        hydrated,
        status
      };
    });

    const plantsHydrated = plants.filter((p) => p.hydrated).length;
    const plantsReached = plants.filter((p) => p.reached).length;
    const won = plantsHydrated === plants.length && !overBudget;
    const route = won ? identifyRoute(wetSet) : null;

    const controls = getInteractiveSpecs(config).map(({ row, col, cell }) => {
      const stateIndex = controlStates[cell.id] ? 1 : 0;
      const key = cellKey(row, col);
      return {
        id: cell.id,
        kind: cell.kind,
        label: cell.label,
        row,
        col,
        stateIndex,
        stateLabel: cell.stateLabels[stateIndex],
        nextStateLabel: cell.stateLabels[stateIndex === 0 ? 1 : 0],
        connections: cell.states[stateIndex],
        nextConnections: cell.states[stateIndex === 0 ? 1 : 0],
        cost: cell.cost,
        sandstone: Boolean(cell.sandstone),
        wet: wetSet.has(key)
      };
    });

    return {
      waterUsed,
      waterBudget: config.waterBudget,
      waterRemaining: config.waterBudget - waterUsed,
      overBudget,
      pressure,
      plants,
      plantsHydrated,
      plantsReached,
      totalPlants: plants.length,
      won,
      routeName: route ? route.name : null,
      routeSummary: route ? route.summary : null,
      wetSet,
      wetTiles,
      controls
    };
  }

  function computePreview(config, controlStates, tileId, currentEval) {
    if (!tileId || !(tileId in controlStates)) return null;
    const cur = currentEval || evaluateBoard(config, controlStates);
    const nextStates = Object.assign({}, controlStates, {
      [tileId]: controlStates[tileId] ? 0 : 1
    });
    const next = evaluateBoard(config, nextStates);
    const control = cur.controls.find((c) => c.id === tileId);
    if (!control) return null;

    const gainedTiles = [];
    const lostTiles = [];
    for (const key of next.wetSet) {
      if (!cur.wetSet.has(key)) gainedTiles.push(key);
    }
    for (const key of cur.wetSet) {
      if (!next.wetSet.has(key)) lostTiles.push(key);
    }

    const plantChanges = next.plants.map((np, idx) => {
      const cp = cur.plants[idx];
      return {
        id: np.id,
        name: np.name,
        before: cp.status,
        after: np.status,
        willBloom: !cp.hydrated && np.hydrated,
        willDry: cp.hydrated && !np.hydrated
      };
    });

    return {
      tileId,
      label: control.label,
      kind: control.kind,
      nextStateLabel: control.nextStateLabel,
      nextConnections: control.nextConnections,
      waterUsed: next.waterUsed,
      waterDelta: next.waterUsed - cur.waterUsed,
      overBudget: next.overBudget,
      plantsHydrated: next.plantsHydrated,
      won: next.won,
      routeName: next.routeName,
      gainedTiles,
      lostTiles,
      plantChanges
    };
  }

  function createEngine(config) {
    const cfg = config || PUZZLE_CONFIG;
    let controlStates = createInitialControlMap(cfg);
    let history = [];
    let moves = 0;
    let previewTileId = null;
    const discoveredRoutes = new Set();

    function getEvaluation() {
      return evaluateBoard(cfg, controlStates);
    }

    function snapshot() {
      const evalRes = getEvaluation();
      if (evalRes.won && evalRes.routeName) {
        discoveredRoutes.add(evalRes.routeName);
      }
      const preview = previewTileId
        ? computePreview(cfg, controlStates, previewTileId, evalRes)
        : null;

      return {
        title: cfg.title,
        rows: cfg.rows,
        cols: cfg.cols,
        waterBudget: evalRes.waterBudget,
        waterUsed: evalRes.waterUsed,
        waterRemaining: evalRes.waterRemaining,
        overBudget: evalRes.overBudget,
        pressure: evalRes.pressure,
        plantsHydrated: evalRes.plantsHydrated,
        plantsReached: evalRes.plantsReached,
        totalPlants: evalRes.totalPlants,
        won: evalRes.won,
        routeName: evalRes.routeName,
        routeSummary: evalRes.routeSummary,
        discoveredRoutes: Array.from(discoveredRoutes),
        totalDistinctRoutes: 3,
        moves,
        canUndo: history.length > 0,
        historyLength: history.length,
        timer: null,
        plants: evalRes.plants.map((p) => Object.assign({}, p)),
        controls: evalRes.controls.map((c) => Object.assign({}, c)),
        wetTiles: evalRes.wetTiles.map((t) => Object.assign({}, t)),
        wetKeys: Array.from(evalRes.wetSet),
        preview: preview
          ? Object.assign({}, preview, {
              gainedTiles: preview.gainedTiles.slice(),
              lostTiles: preview.lostTiles.slice(),
              plantChanges: preview.plantChanges.map((pc) => Object.assign({}, pc))
            })
          : null
      };
    }

    function toggle(tileId) {
      if (!(tileId in controlStates)) {
        return { changed: false, state: snapshot() };
      }
      history.push(Object.assign({}, controlStates));
      controlStates[tileId] = controlStates[tileId] ? 0 : 1;
      moves += 1;
      previewTileId = null;
      return { changed: true, state: snapshot() };
    }

    function undo() {
      if (history.length === 0) {
        return { changed: false, state: snapshot() };
      }
      controlStates = history.pop();
      moves = Math.max(0, moves - 1);
      return { changed: true, state: snapshot() };
    }

    function reset() {
      controlStates = createInitialControlMap(cfg);
      history = [];
      moves = 0;
      previewTileId = null;
      return snapshot();
    }

    function setPreview(tileId) {
      previewTileId = tileId && tileId in controlStates ? tileId : null;
      return snapshot();
    }

    return {
      getState: snapshot,
      toggle,
      undo,
      reset,
      setPreview,
      getConfig: () => cfg
    };
  }

  // ---- Pure SVG Rendering Helpers ----

  function dirSegmentPath(d) {
    if (d === 'N') return 'M 50 50 L 50 0';
    if (d === 'E') return 'M 50 50 L 100 50';
    if (d === 'S') return 'M 50 50 L 50 100';
    if (d === 'W') return 'M 50 50 L 0 50';
    return '';
  }

  function buildChannelPaths(dirs) {
    let path = '';
    for (let i = 0; i < dirs.length; i++) {
      path += dirSegmentPath(dirs[i]) + ' ';
    }
    return path.trim();
  }

  function renderGardenDecorSvg(decor) {
    if (decor === 'fern') {
      return `
        <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="8" y="8" width="84" height="84" rx="10" fill="#e5dbc5" stroke="#d5c8ad" stroke-width="1.5" />
          <path d="M30 68 Q45 48 66 34" fill="none" stroke="#a6b58f" stroke-width="2.5" stroke-linecap="round" />
          <ellipse cx="42" cy="52" rx="8" ry="4" transform="rotate(-38 42 52)" fill="#b9c6a3" />
          <ellipse cx="54" cy="43" rx="8" ry="4" transform="rotate(-34 54 43)" fill="#b9c6a3" />
          <ellipse cx="47" cy="60" rx="7" ry="3.6" transform="rotate(14 47 60)" fill="#c3cfaf" />
          <ellipse cx="60" cy="51" rx="7" ry="3.6" transform="rotate(10 60 51)" fill="#c3cfaf" />
        </svg>`;
    }
    if (decor === 'herb') {
      return `
        <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="8" y="8" width="84" height="84" rx="10" fill="#e6dcc8" stroke="#d6c9ae" stroke-width="1.5" />
          <circle cx="38" cy="44" r="6" fill="#c6d0b4" />
          <circle cx="48" cy="39" r="5" fill="#b7c5a2" />
          <circle cx="45" cy="50" r="5.5" fill="#cfd8bf" />
          <circle cx="64" cy="64" r="4" fill="#d3c5aa" />
        </svg>`;
    }
    if (decor === 'pebbles') {
      return `
        <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
          <rect x="8" y="8" width="84" height="84" rx="10" fill="#e6dcc8" stroke="#d6c9ae" stroke-width="1.5" />
          <ellipse cx="38" cy="48" rx="9" ry="6" transform="rotate(-12 38 48)" fill="#d6cab3" />
          <ellipse cx="56" cy="57" rx="7" ry="5" transform="rotate(18 56 57)" fill="#cfc2a9" />
          <ellipse cx="54" cy="40" rx="5" ry="3.5" fill="#dbcfb9" />
        </svg>`;
    }
    return `
      <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="8" y="8" width="84" height="84" rx="10" fill="#e6dcc8" stroke="#d6c9ae" stroke-width="1.5" />
        <line x1="16" y1="50" x2="84" y2="50" stroke="#ddd1b9" stroke-width="1.2" />
      </svg>`;
  }

  function renderTroughLayers(dirs, isSandstone, isWet, isLowPressure) {
    if (!dirs) return '';
    const d = buildChannelPaths(dirs);
    const lipColor = isSandstone ? '#bf7f3f' : '#b8a88c';
    const bedColor = isSandstone ? '#dfa96e' : '#cfc2aa';
    const waterColor = isLowPressure ? '#c98634' : '#1a94b0';
    const hiColor = isLowPressure ? '#f1cf96' : '#85e0f0';

    let html = `
      <path d="${d}" fill="none" stroke="${lipColor}" stroke-width="34" stroke-linecap="butt" stroke-linejoin="round" />
      <circle cx="50" cy="50" r="17" fill="${lipColor}" />
      <path d="${d}" fill="none" stroke="${bedColor}" stroke-width="24" stroke-linecap="butt" stroke-linejoin="round" />
      <circle cx="50" cy="50" r="12" fill="${bedColor}" />
    `;

    if (isSandstone) {
      html += `
        <circle cx="42" cy="44" r="1.6" fill="#a8682c" opacity="0.5" />
        <circle cx="58" cy="55" r="1.8" fill="#a8682c" opacity="0.45" />
        <circle cx="52" cy="36" r="1.4" fill="#a8682c" opacity="0.4" />
        <circle cx="44" cy="63" r="1.5" fill="#a8682c" opacity="0.4" />
      `;
    }

    if (isWet) {
      html += `
        <path d="${d}" fill="none" stroke="${waterColor}" stroke-width="19" stroke-linecap="butt" stroke-linejoin="round" />
        <circle cx="50" cy="50" r="9.5" fill="${waterColor}" />
        <path class="water-shimmer" d="${d}" fill="none" stroke="${hiColor}" stroke-width="${isLowPressure ? 4 : 5}" stroke-linecap="round" ${isLowPressure ? 'stroke-dasharray="4 9"' : ''} opacity="${isLowPressure ? 0.85 : 0.78}" />
      `;
    }
    return html;
  }

  function renderSpringSvg(state) {
    const isLow = state.overBudget;
    const waterColor = isLow ? '#c98634' : '#1a94b0';
    const hiColor = isLow ? '#f2d097' : '#8be3f2';
    return `
      <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${renderTroughLayers('E', false, true, isLow)}
        <circle cx="46" cy="50" r="34" fill="#cfc1a6" stroke="#a69374" stroke-width="3" />
        <circle cx="46" cy="50" r="26" fill="${waterColor}" />
        <circle cx="46" cy="50" r="18" fill="none" stroke="${hiColor}" stroke-width="2.5" opacity="0.8" />
        <circle cx="46" cy="50" r="12" fill="#eefcff" />
        <text x="46" y="55" text-anchor="middle" font-size="14" font-weight="800" fill="#104958">${state.waterBudget}</text>
      </svg>
    `;
  }

  function renderPlantArt(plantKey, status) {
    const hydrated = status === 'hydrated';
    const low = status === 'low-pressure';

    if (plantKey === 'marigold') {
      if (hydrated) {
        return `
          <g>
            <path d="M50 66 L50 48" stroke="#2f7d43" stroke-width="4" stroke-linecap="round" />
            <ellipse cx="40" cy="60" rx="9" ry="4.5" transform="rotate(-24 40 60)" fill="#409655" />
            <ellipse cx="60" cy="60" rx="9" ry="4.5" transform="rotate(24 60 60)" fill="#409655" />
            <g transform="translate(50 41)">
              <circle cx="0" cy="-10" r="6.5" fill="#f2a218" />
              <circle cx="9.5" cy="-3.5" r="6.5" fill="#f2a218" />
              <circle cx="6" cy="8" r="6.5" fill="#f2a218" />
              <circle cx="-6" cy="8" r="6.5" fill="#f2a218" />
              <circle cx="-9.5" cy="-3.5" r="6.5" fill="#f2a218" />
              <circle cx="0" cy="0" r="7" fill="#ffd257" stroke="#c96f0e" stroke-width="1.5" />
            </g>
          </g>`;
      }
      return `
        <g opacity="${low ? 0.92 : 0.78}">
          <path d="M50 66 Q51 54 57 46" fill="none" stroke="${low ? '#8f7d3a' : '#8a8668'}" stroke-width="3.5" stroke-linecap="round" />
          <ellipse cx="42" cy="60" rx="8" ry="3.5" transform="rotate(14 42 60)" fill="#9b9879" />
          <path d="M53 45 Q60 36 65 45 Q59 51 53 45 Z" fill="${low ? '#d6a449' : '#b89f68'}" />
        </g>`;
    }

    if (plantKey === 'lavender') {
      if (hydrated) {
        return `
          <g>
            <path d="M50 66 L50 31 M42 64 L39 39 M58 64 L61 39" stroke="#3f8551" stroke-width="3" stroke-linecap="round" />
            <ellipse cx="50" cy="31" rx="4.5" ry="7" fill="#7c56bd" />
            <ellipse cx="50" cy="40" rx="5" ry="6.5" fill="#9572d1" />
            <ellipse cx="39" cy="39" rx="4" ry="6" fill="#8963c9" />
            <ellipse cx="61" cy="39" rx="4" ry="6" fill="#8963c9" />
            <ellipse cx="50" cy="48" rx="4.2" ry="5" fill="#b397e3" />
          </g>`;
      }
      return `
        <g opacity="${low ? 0.92 : 0.78}">
          <path d="M50 66 Q53 50 60 40 M44 65 Q42 54 37 46" fill="none" stroke="#8a8668" stroke-width="3" stroke-linecap="round" />
          <ellipse cx="60" cy="40" rx="4" ry="5.5" transform="rotate(24 60 40)" fill="${low ? '#a38db8' : '#9c92a3'}" />
          <ellipse cx="37" cy="46" rx="3.5" ry="5" transform="rotate(-22 37 46)" fill="#9c92a3" />
        </g>`;
    }

    // Verbena
    if (hydrated) {
      return `
        <g>
          <path d="M50 66 L50 42" stroke="#2f7d43" stroke-width="3.5" stroke-linecap="round" />
          <ellipse cx="37" cy="54" rx="10" ry="5.2" transform="rotate(-26 37 54)" fill="#4ca356" />
          <ellipse cx="63" cy="54" rx="10" ry="5.2" transform="rotate(26 63 54)" fill="#4ca356" />
          <ellipse cx="42" cy="43" rx="8.5" ry="4.5" transform="rotate(-14 42 43)" fill="#6ec067" />
          <ellipse cx="58" cy="43" rx="8.5" ry="4.5" transform="rotate(14 58 43)" fill="#6ec067" />
          <circle cx="50" cy="36" r="5" fill="#fffdf4" stroke="#53a45b" stroke-width="1.6" />
          <circle cx="43" cy="40" r="3.6" fill="#fffdf4" stroke="#53a45b" stroke-width="1.3" />
          <circle cx="57" cy="40" r="3.6" fill="#fffdf4" stroke="#53a45b" stroke-width="1.3" />
        </g>`;
    }
    return `
      <g opacity="${low ? 0.92 : 0.78}">
        <path d="M50 66 Q47 54 41 47" fill="none" stroke="#878868" stroke-width="3.2" stroke-linecap="round" />
        <ellipse cx="38" cy="53" rx="8.5" ry="3.8" transform="rotate(20 38 53)" fill="#9aa17d" />
        <ellipse cx="59" cy="57" rx="8" ry="3.6" transform="rotate(-18 59 57)" fill="#9aa17d" />
      </g>`;
  }

  function renderPlantSvg(cell, plantState, isLowPressure) {
    const basinRing =
      plantState.status === 'hydrated'
        ? '#459a5e'
        : plantState.status === 'low-pressure'
          ? '#c98634'
          : '#b2a183';
    const basinFill =
      plantState.status === 'hydrated'
        ? '#d9f2e6'
        : plantState.status === 'low-pressure'
          ? '#faecd4'
          : '#e7decb';

    const statusBadge =
      plantState.status === 'hydrated'
        ? `<circle cx="80" cy="20" r="10" fill="#2f7d43" /><path d="M75.5 20 L78.8 23.2 L84.8 16.8" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`
        : plantState.status === 'low-pressure'
          ? `<circle cx="80" cy="20" r="10" fill="#c97f2b" /><text x="80" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">!</text>`
          : `<circle cx="80" cy="20" r="9.5" fill="#f7f1e3" stroke="#9e8a6b" stroke-width="1.8" /><path d="M80 14.5 C83.5 18.8 84 22.8 80 24.5 C76 22.8 76.5 18.8 80 14.5 Z" fill="none" stroke="#786a56" stroke-width="1.6" />`;

    return `
      <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${renderTroughLayers(cell.states[0], false, plantState.reached, isLowPressure)}
        <circle cx="50" cy="50" r="29" fill="${basinFill}" stroke="${basinRing}" stroke-width="3.2" />
        ${renderPlantArt(cell.plantKey, plantState.status)}
        ${statusBadge}
      </svg>
    `;
  }

  function renderValveSvg(cell, control, isLowPressure, isPreviewTarget) {
    const isOpen = control.stateIndex === 1;
    const baseDirs = cell.channelDirs;
    const isSand = Boolean(cell.sandstone);

    // Valve gate geometry: sits cleanly across the trough when closed, retracts when open
    let gateSvg = '';
    if (baseDirs === 'EW') {
      gateSvg = isOpen
        ? `
          <rect x="43" y="14" width="14" height="16" rx="3" fill="#c99742" stroke="#6f4c19" stroke-width="2" />
          <rect x="43" y="70" width="14" height="16" rx="3" fill="#c99742" stroke="#6f4c19" stroke-width="2" />
          <circle cx="50" cy="22" r="2.2" fill="#fff4d6" />
          <circle cx="50" cy="78" r="2.2" fill="#fff4d6" />`
        : `
          <rect x="41" y="20" width="18" height="60" rx="5" fill="#9c6b27" stroke="#5b3b10" stroke-width="2.4" />
          <line x1="50" y1="26" x2="50" y2="74" stroke="#e4bc72" stroke-width="2.5" stroke-linecap="round" />
          <circle cx="50" cy="50" r="5" fill="#e4bc72" stroke="#5b3b10" stroke-width="1.8" />`;
    } else if (baseDirs === 'NS') {
      gateSvg = isOpen
        ? `
          <rect x="14" y="43" width="16" height="14" rx="3" fill="#c99742" stroke="#6f4c19" stroke-width="2" />
          <rect x="70" y="43" width="16" height="14" rx="3" fill="#c99742" stroke="#6f4c19" stroke-width="2" />
          <circle cx="22" cy="50" r="2.2" fill="#fff4d6" />
          <circle cx="78" cy="50" r="2.2" fill="#fff4d6" />`
        : `
          <rect x="20" y="41" width="60" height="18" rx="5" fill="#9c6b27" stroke="#5b3b10" stroke-width="2.4" />
          <line x1="26" y1="50" x2="74" y2="50" stroke="#e4bc72" stroke-width="2.5" stroke-linecap="round" />
          <circle cx="50" cy="50" r="5" fill="#e4bc72" stroke="#5b3b10" stroke-width="1.8" />`;
    } else {
      // Corner valve (WS)
      gateSvg = isOpen
        ? `
          <rect x="58" y="22" width="16" height="16" rx="4" transform="rotate(45 66 30)" fill="#c99742" stroke="#6f4c19" stroke-width="2" />
          <circle cx="66" cy="30" r="2.4" fill="#fff4d6" />`
        : `
          <g transform="rotate(-45 50 50)">
            <rect x="24" y="41" width="52" height="18" rx="5" fill="#9c6b27" stroke="#5b3b10" stroke-width="2.4" />
            <circle cx="50" cy="50" r="5" fill="#e4bc72" stroke="#5b3b10" stroke-width="1.8" />
          </g>`;
    }

    const ghostPreview = isPreviewTarget
      ? `<circle cx="50" cy="50" r="26" fill="none" stroke="${isOpen ? '#b8622c' : '#117a94'}" stroke-width="2.8" stroke-dasharray="5 4" />`
      : '';

    return `
      <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${renderTroughLayers(baseDirs, isSand, isOpen && control.wet, isLowPressure)}
        ${gateSvg}
        ${ghostPreview}
        <circle cx="11" cy="11" r="2.5" fill="#a8772c" opacity="0.7" />
        <circle cx="89" cy="11" r="2.5" fill="#a8772c" opacity="0.7" />
        <circle cx="11" cy="89" r="2.5" fill="#a8772c" opacity="0.7" />
        <circle cx="89" cy="89" r="2.5" fill="#a8772c" opacity="0.7" />
      </svg>
    `;
  }

  function renderDiverterSvg(control, isLowPressure, isPreviewTarget) {
    const nextPath = buildChannelPaths(control.nextConnections);
    return `
      <svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="43" fill="#efe6d3" stroke="#a8772c" stroke-width="2.8" />
        <circle cx="50" cy="50" r="37" fill="none" stroke="#d5c29e" stroke-width="1.6" stroke-dasharray="6 5" />
        ${
          isPreviewTarget
            ? `<path d="${nextPath}" fill="none" stroke="#117a94" stroke-width="11" stroke-linecap="round" stroke-dasharray="4 7" opacity="0.45" />`
            : ''
        }
        ${renderTroughLayers(control.connections, false, control.wet, isLowPressure)}
        <circle cx="50" cy="50" r="7.5" fill="#d8a956" stroke="#6f4c19" stroke-width="2.2" />
        <circle cx="50" cy="50" r="2.5" fill="#fff6de" />
        <path d="M18 22 A38 38 0 0 1 28 14" fill="none" stroke="#8a6021" stroke-width="2" stroke-linecap="round" />
        <path d="M82 78 A38 38 0 0 1 72 86" fill="none" stroke="#8a6021" stroke-width="2" stroke-linecap="round" />
      </svg>
    `;
  }

  // ---- Browser UI Controller ----

  function initBrowserApp() {
    const boardEl = document.getElementById('board');
    if (!boardEl) return null;

    const boardStageEl = boardEl.closest('.board-stage');
    const waterReadoutEl = document.getElementById('water-readout');
    const waterMeterEl = document.getElementById('water-meter');
    const supplyPanelEl = waterMeterEl.closest('.supply-panel');
    const plantsPanelEl = document.getElementById('plants-panel');
    const previewBarEl = document.getElementById('preview-bar');
    const winBannerEl = document.getElementById('win-banner');
    const winRouteNameEl = document.getElementById('win-route-name');
    const winDetailEl = document.getElementById('win-detail');
    const routesPillEl = document.getElementById('routes-pill');
    const undoBtn = document.getElementById('undo-btn');
    const resetBtn = document.getElementById('reset-btn');
    const winResetBtn = document.getElementById('win-reset-btn');
    const announcerEl = document.getElementById('sr-announcer');

    const engine = createEngine(PUZZLE_CONFIG);
    const config = engine.getConfig();
    const cellNodes = new Map();
    const controlButtons = new Map();

    function announce(message) {
      if (!announcerEl) return;
      announcerEl.textContent = '';
      window.setTimeout(() => {
        announcerEl.textContent = message;
      }, 20);
    }

    function moveFocusSpatially(fromId, key) {
      const state = engine.getState();
      const from = state.controls.find((c) => c.id === fromId);
      if (!from) return;

      const dirVec = {
        ArrowUp: { dr: -1, dc: 0 },
        ArrowDown: { dr: 1, dc: 0 },
        ArrowLeft: { dr: 0, dc: -1 },
        ArrowRight: { dr: 0, dc: 1 }
      }[key];
      if (!dirVec) return;

      let best = null;
      let bestScore = Infinity;

      for (const cand of state.controls) {
        if (cand.id === fromId) continue;
        const dr = cand.row - from.row;
        const dc = cand.col - from.col;
        const primary = dr * dirVec.dr + dc * dirVec.dc;
        if (primary <= 0) continue;
        const ortho = Math.abs(dr * dirVec.dc) + Math.abs(dc * dirVec.dr);
        const score = primary * 10 + ortho * 16;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      }

      if (best) {
        const btn = controlButtons.get(best.id);
        if (btn) btn.focus();
      }
    }

    // Build static 6x5 DOM grid once so focus never drops on re-render
    function buildGridDom() {
      boardEl.innerHTML = '';
      for (let r = 0; r < config.rows; r++) {
        for (let c = 0; c < config.cols; c++) {
          const cell = config.cells[r][c];
          const key = cellKey(r, c);
          const isInteractive = cell.kind === 'valve' || cell.kind === 'diverter';
          const el = document.createElement(isInteractive ? 'button' : 'div');
          el.className = 'cell cell--' + cell.kind + (cell.sandstone ? ' cell--sand' : '');
          el.dataset.row = String(r);
          el.dataset.col = String(c);

          if (isInteractive) {
            el.type = 'button';
            el.classList.add('cell--interactive');
            el.dataset.tileId = cell.id;
            el.setAttribute('role', 'gridcell');

            el.addEventListener('click', () => {
              const res = engine.toggle(cell.id);
              render(res.state);
              const updated = res.state.controls.find((item) => item.id === cell.id);
              const budgetNote = res.state.overBudget
                ? `${res.state.waterUsed} of ${res.state.waterBudget} drops — ${res.state.waterUsed - res.state.waterBudget} over budget.`
                : `${res.state.waterUsed} of ${res.state.waterBudget} drops used.`;
              const winNote = res.state.won
                ? ` Garden in bloom via ${res.state.routeName}!`
                : ` ${res.state.plantsHydrated} of 3 plants hydrated.`;
              announce(`${updated.label} set to ${updated.stateLabel}. ${budgetNote}${winNote}`);
            });

            el.addEventListener('pointerenter', () => {
              render(engine.setPreview(cell.id));
            });

            el.addEventListener('pointerleave', () => {
              if (document.activeElement !== el) {
                render(engine.setPreview(null));
              }
            });

            el.addEventListener('focus', () => {
              render(engine.setPreview(cell.id));
            });

            el.addEventListener('blur', () => {
              render(engine.setPreview(null));
            });

            el.addEventListener('keydown', (evt) => {
              if (
                evt.key === 'ArrowUp' ||
                evt.key === 'ArrowDown' ||
                evt.key === 'ArrowLeft' ||
                evt.key === 'ArrowRight'
              ) {
                evt.preventDefault();
                moveFocusSpatially(cell.id, evt.key);
              }
            });

            controlButtons.set(cell.id, el);
          } else {
            el.setAttribute('role', 'gridcell');
            if (cell.kind === 'spring') {
              el.setAttribute('aria-label', 'Hillside Spring, 13 drops fixed water supply');
            } else if (cell.kind === 'sand') {
              el.setAttribute('aria-label', 'Sun-baked dry sandstone channel, costs 2 drops');
            } else if (cell.kind === 'garden') {
              el.setAttribute('aria-hidden', 'true');
            }
          }

          boardEl.appendChild(el);
          cellNodes.set(key, el);
        }
      }
    }

    function renderWaterMeter(state) {
      const preview = state.preview;
      supplyPanelEl.classList.toggle('is-over', state.overBudget);
      waterMeterEl.setAttribute('aria-valuenow', String(state.waterUsed));
      waterMeterEl.setAttribute('aria-valuemax', String(state.waterBudget));

      if (state.overBudget) {
        const over = state.waterUsed - state.waterBudget;
        waterReadoutEl.textContent = `${state.waterUsed} / ${state.waterBudget} drops (+${over} over)`;
      } else {
        const left = state.waterBudget - state.waterUsed;
        waterReadoutEl.textContent = `${state.waterUsed} / ${state.waterBudget} drops (${left} left)`;
      }

      let pipsHtml = '';
      for (let i = 1; i <= state.waterBudget; i++) {
        let cls = 'drop-pip';
        if (i <= state.waterUsed) {
          cls += state.overBudget ? ' is-over' : ' is-used';
        }
        if (preview) {
          if (preview.waterUsed > state.waterUsed && i > state.waterUsed && i <= preview.waterUsed) {
            cls += ' is-preview-add';
          } else if (preview.waterUsed < state.waterUsed && i > preview.waterUsed && i <= state.waterUsed) {
            cls += ' is-preview-drop';
          }
        }
        pipsHtml += `<span class="${cls}" aria-hidden="true"></span>`;
      }
      waterMeterEl.innerHTML = pipsHtml;
    }

    function renderPlantsPanel(state) {
      const preview = state.preview;
      plantsPanelEl.innerHTML = state.plants
        .map((p) => {
          const pc = preview ? preview.plantChanges.find((c) => c.id === p.id) : null;
          let cls = 'plant-chip';
          if (p.hydrated) cls += ' is-hydrated';
          else if (p.status === 'low-pressure') cls += ' is-low';
          if (pc && pc.willBloom) cls += ' is-preview-bloom';
          if (pc && pc.willDry) cls += ' is-preview-dry';

          const statusText = p.hydrated
            ? 'Blooming ✓'
            : p.status === 'low-pressure'
              ? 'Low flow'
              : 'Thirsty';
          return `
            <div class="${cls}">
              <span class="plant-chip__name">${p.name}</span>
              <span class="plant-chip__status">${statusText}</span>
            </div>`;
        })
        .join('');
    }

    function renderPreviewBar(state) {
      const preview = state.preview;
      previewBarEl.className = 'preview-bar';

      if (!preview) {
        if (state.overBudget) {
          const over = state.waterUsed - state.waterBudget;
          previewBarEl.classList.add('is-preview-warn');
          previewBarEl.innerHTML = `<span>Pressure too thin — save <strong>${over} drop${over === 1 ? '' : 's'}</strong> by closing a leak or bypassing dry sandstone.</span><span class="preview-delta">${state.waterUsed} / ${state.waterBudget}</span>`;
        } else if (state.won) {
          previewBarEl.classList.add('is-preview-win');
          previewBarEl.innerHTML = `<span><strong>${state.routeName}:</strong> ${state.routeSummary}</span><span class="preview-delta">13 / 13 ✓</span>`;
        } else {
          previewBarEl.textContent =
            'Hover or focus any valve or stone diverter to preview its flow and water delta before toggling.';
        }
        return;
      }

      const deltaSign = preview.waterDelta > 0 ? '+' : '';
      const deltaStr = `${state.waterUsed} → ${preview.waterUsed} / ${state.waterBudget} (${deltaSign}${preview.waterDelta})`;

      let effectNote = '';
      const bloomingNames = preview.plantChanges.filter((c) => c.willBloom).map((c) => c.name);
      const dryingNames = preview.plantChanges.filter((c) => c.willDry).map((c) => c.name);

      if (preview.won) {
        previewBarEl.classList.add('is-preview-win');
        effectNote = `All 3 plants bloom (${preview.routeName})!`;
      } else if (preview.overBudget) {
        previewBarEl.classList.add('is-preview-warn');
        const over = preview.waterUsed - state.waterBudget;
        effectNote = `${over} drop${over === 1 ? '' : 's'} over spring supply`;
      } else {
        previewBarEl.classList.add('is-previewing');
        if (bloomingNames.length > 0 && dryingNames.length === 0) {
          effectNote = `Hydrates ${bloomingNames.join(' & ')}`;
        } else if (dryingNames.length > 0 && bloomingNames.length === 0) {
          effectNote = `Dries ${dryingNames.join(' & ')}`;
        } else if (bloomingNames.length > 0 && dryingNames.length > 0) {
          effectNote = `+${bloomingNames.join(', ')} / -${dryingNames.join(', ')}`;
        } else if (preview.waterDelta < 0) {
          effectNote = `Saves ${Math.abs(preview.waterDelta)} drop${Math.abs(preview.waterDelta) === 1 ? '' : 's'}`;
        } else if (preview.waterDelta > 0) {
          effectNote = `Uses ${preview.waterDelta} more drop${preview.waterDelta === 1 ? '' : 's'}`;
        } else {
          effectNote = 'Redirects channel alignment';
        }
      }

      previewBarEl.innerHTML = `<span><strong>${preview.label}</strong> → ${preview.nextStateLabel} · ${effectNote}</span><span class="preview-delta">${deltaStr}</span>`;
    }

    function render(state) {
      const wetSet = new Set(state.wetKeys);
      const preview = state.preview;
      const gainSet = new Set(preview ? preview.gainedTiles : []);
      const lossSet = new Set(preview ? preview.lostTiles : []);

      boardEl.classList.toggle('is-won', state.won);
      if (boardStageEl) {
        boardStageEl.classList.toggle('has-win', state.won);
      }
      undoBtn.disabled = !state.canUndo;

      if (state.won) {
        winBannerEl.hidden = false;
        winRouteNameEl.textContent = `Garden in Bloom — ${state.routeName}`;
        winDetailEl.textContent = `All 3 plants hydrated (${state.waterUsed} / ${state.waterBudget} drops, ${state.moves} move${state.moves === 1 ? '' : 's'}).`;
        routesPillEl.textContent = `${state.discoveredRoutes.length} / ${state.totalDistinctRoutes} routes found`;
      } else {
        winBannerEl.hidden = true;
      }

      renderWaterMeter(state);
      renderPlantsPanel(state);
      renderPreviewBar(state);

      for (let r = 0; r < config.rows; r++) {
        for (let c = 0; c < config.cols; c++) {
          const cell = config.cells[r][c];
          const key = cellKey(r, c);
          const el = cellNodes.get(key);
          const isWet = wetSet.has(key);

          el.classList.toggle('is-wet', isWet);
          el.classList.toggle('is-preview-gain', gainSet.has(key));
          el.classList.toggle('is-preview-loss', lossSet.has(key));

          if (cell.kind === 'garden') {
            if (el.dataset.renderSig !== 'garden') {
              el.innerHTML = renderGardenDecorSvg(cell.decor);
              el.dataset.renderSig = 'garden';
            }
          } else if (cell.kind === 'spring') {
            const sig = `spring:${state.overBudget}`;
            if (el.dataset.renderSig !== sig) {
              el.innerHTML = renderSpringSvg(state);
              el.dataset.renderSig = sig;
            }
          } else if (cell.kind === 'stone' || cell.kind === 'sand') {
            const sig = `${cell.kind}:${isWet}:${state.overBudget}`;
            if (el.dataset.renderSig !== sig) {
              const badge = cell.sandstone ? '<span class="cost-badge" aria-hidden="true">2</span>' : '';
              el.innerHTML =
                `<svg class="cell-svg" viewBox="0 0 100 100" aria-hidden="true">${renderTroughLayers(cell.states[0], Boolean(cell.sandstone), isWet, state.overBudget)}</svg>` +
                badge;
              el.dataset.renderSig = sig;
            }
          } else if (cell.kind === 'plant') {
            const pState = state.plants.find((p) => p.id === cell.id);
            const sig = `plant:${pState.status}:${pState.reached}:${state.overBudget}`;
            if (el.dataset.renderSig !== sig) {
              el.setAttribute(
                'aria-label',
                `${pState.name}: ${pState.hydrated ? 'blooming and hydrated' : pState.status === 'low-pressure' ? 'low pressure trickle, reduce water use' : 'thirsty'}`
              );
              el.innerHTML =
                renderPlantSvg(cell, pState, state.overBudget) +
                `<span class="plant-label">${pState.name}</span>`;
              el.dataset.renderSig = sig;
            }
          } else if (cell.kind === 'valve') {
            const ctrl = state.controls.find((item) => item.id === cell.id);
            const isTarget = Boolean(preview && preview.tileId === cell.id);
            const sig = `valve:${ctrl.stateIndex}:${ctrl.wet}:${state.overBudget}:${isTarget}`;
            if (el.dataset.renderSig !== sig) {
              const badge = cell.sandstone ? '<span class="cost-badge" aria-hidden="true">2</span>' : '';
              el.setAttribute('aria-pressed', String(ctrl.stateIndex === 1));
              el.setAttribute(
                'aria-label',
                `${ctrl.label}, currently ${ctrl.stateLabel}. Activate to switch to ${ctrl.nextStateLabel}.`
              );
              el.innerHTML = renderValveSvg(cell, ctrl, state.overBudget, isTarget) + badge;
              el.dataset.renderSig = sig;
            }
          } else if (cell.kind === 'diverter') {
            const ctrl = state.controls.find((item) => item.id === cell.id);
            const isTarget = Boolean(preview && preview.tileId === cell.id);
            const sig = `diverter:${ctrl.stateIndex}:${ctrl.wet}:${state.overBudget}:${isTarget}`;
            if (el.dataset.renderSig !== sig) {
              el.setAttribute('aria-pressed', String(ctrl.stateIndex === 1));
              el.setAttribute(
                'aria-label',
                `${ctrl.label}, currently ${ctrl.stateLabel}. Activate to pivot to ${ctrl.nextStateLabel}.`
              );
              el.innerHTML = renderDiverterSvg(ctrl, state.overBudget, isTarget);
              el.dataset.renderSig = sig;
            }
          }
        }
      }
    }

    undoBtn.addEventListener('click', () => {
      const res = engine.undo();
      if (res.changed) {
        render(res.state);
        announce(`Undid move. ${res.state.waterUsed} of ${res.state.waterBudget} drops used.`);
      }
    });

    function handleReset() {
      const fresh = engine.reset();
      render(fresh);
      announce('Garden puzzle reset to starting layout.');
    }

    resetBtn.addEventListener('click', handleReset);
    winResetBtn.addEventListener('click', handleReset);

    document.addEventListener('keydown', (evt) => {
      if (evt.altKey) return;
      const key = evt.key.toLowerCase();
      if ((evt.ctrlKey || evt.metaKey) && key === 'z') {
        evt.preventDefault();
        const res = engine.undo();
        if (res.changed) {
          render(res.state);
          announce(`Undid move. ${res.state.waterUsed} of ${res.state.waterBudget} drops used.`);
        }
        return;
      }
      if (evt.ctrlKey || evt.metaKey) return;
      if (key === 'z') {
        evt.preventDefault();
        const res = engine.undo();
        if (res.changed) {
          render(res.state);
          announce(`Undid move. ${res.state.waterUsed} of ${res.state.waterBudget} drops used.`);
        }
      } else if (key === 'r') {
        evt.preventDefault();
        handleReset();
      }
    });

    buildGridDom();
    render(engine.getState());

    // Expose read-only window.__GARDEN_PUZZLE__ with getState() and reset()
    const publicApi = Object.freeze({
      getState: () => engine.getState(),
      reset: () => {
        const fresh = engine.reset();
        render(fresh);
        return fresh;
      }
    });

    if (!Object.prototype.hasOwnProperty.call(window, '__GARDEN_PUZZLE__')) {
      Object.defineProperty(window, '__GARDEN_PUZZLE__', {
        value: publicApi,
        writable: false,
        configurable: false,
        enumerable: true
      });
    }

    return publicApi;
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserApp, { once: true });
    } else {
      initBrowserApp();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      PUZZLE_CONFIG,
      createEngine,
      evaluateBoard,
      computePreview,
      identifyRoute
    };
  } else if (root) {
    root.__SUNLIT_CHANNELS_ENGINE__ = {
      PUZZLE_CONFIG,
      createEngine,
      evaluateBoard,
      computePreview,
      identifyRoute
    };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
