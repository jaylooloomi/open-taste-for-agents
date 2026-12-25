// Night Courier — Pure Vanilla JS Game Engine, Renderer & Accessible Controls

export const CONFIG = Object.freeze({
  COLS: 33,
  ROWS: 21,
  TILE: 28,
  WIDTH: 33 * 28,
  HEIGHT: 21 * 28,
  ROUND_DURATION: 90,
  PLAYER_SPEED: 2.65,
  PLAYER_RADIUS: 0.28,
  DELIVERY_RADIUS: 0.56,
  SWEEPER_SPEED: 2.0,
  SWEEPER_HIT_RADIUS: 0.62,
  STAGGER_DURATION: 0.7,
  GRACE_DURATION: 1.6,
  DEFAULT_SEED: 20261225,
  MAX_DT: 0.05,
});

export const LANDMARKS = Object.freeze({
  depot: Object.freeze({ id: 'depot', name: 'Courier Depot', shortName: 'DEPOT', x: 5, y: 14, corner: 'SW' }),
  deliveries: Object.freeze([
    Object.freeze({ id: 'bakery', num: 1, name: 'Moon Bakery', shortName: '1. BAKERY', x: 27, y: 6, corner: 'NE' }),
    Object.freeze({ id: 'apothecary', num: 2, name: 'Bell Apothecary', shortName: '2. APOTHECARY', x: 5, y: 6, corner: 'NW' }),
    Object.freeze({ id: 'harbor', num: 3, name: 'Harbor Post', shortName: '3. HARBOR', x: 27, y: 14, corner: 'SE' }),
  ]),
});

export function createRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTownMap() {
  const { COLS, ROWS } = CONFIG;
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('#'));

  // Moonlit canal running vertically down column 16
  for (let y = 0; y < ROWS; y += 1) {
    grid[y][16] = 'W';
  }

  // Outer Safe Street ("Lantern Boulevard") — continuous perimeter loop
  for (let x = 1; x <= 31; x += 1) {
    grid[1][x] = 'S';
    grid[19][x] = 'S';
  }
  for (let y = 1; y <= 19; y += 1) {
    grid[y][1] = 'S';
    grid[y][31] = 'S';
  }

  // Safe Street spurs connecting outer boulevard directly to the 4 landmarks
  for (let x = 2; x <= 4; x += 1) {
    grid[6][x] = 'S';
    grid[14][x] = 'S';
  }
  for (let x = 28; x <= 30; x += 1) {
    grid[6][x] = 'S';
    grid[14][x] = 'S';
  }

  // Inner Shortcut Network ("Shadow Cut") — three canal bridges + two canal walks
  for (let x = 6; x <= 26; x += 1) {
    grid[6][x] = 'A';
    grid[14][x] = 'A';
  }
  for (let x = 10; x <= 22; x += 1) {
    grid[10][x] = 'A';
  }
  for (let y = 2; y <= 18; y += 1) {
    grid[y][10] = 'A';
    grid[y][22] = 'A';
  }

  // Decision junctions where Safe Street and Shortcut meet
  const junctions = [
    [5, 14], // Courier Depot (SW)
    [27, 6], // Moon Bakery (NE)
    [5, 6],  // Bell Apothecary (NW)
    [27, 14], // Harbor Post (SE)
    [10, 1], // North-West mid-ring pivot
    [22, 1], // North-East mid-ring pivot
    [10, 19], // South-West mid-ring pivot
    [22, 19], // South-East mid-ring pivot
  ];
  for (const [jx, jy] of junctions) {
    grid[jy][jx] = 'J';
  }

  return grid;
}

const TOWN_GRID = buildTownMap();

export function getTileAt(col, row) {
  if (col < 0 || col >= CONFIG.COLS || row < 0 || row >= CONFIG.ROWS) {
    return '#';
  }
  return TOWN_GRID[row][col];
}

export function getZoneName(col, row) {
  const tile = getTileAt(col, row);
  if (tile === 'S') return 'safe';
  if (tile === 'A') return 'shortcut';
  if (tile === 'J') return 'junction';
  return 'blocked';
}

function createInitialGates(rng) {
  // Stagger the three canal bridges evenly across a 12s period so at least 1-2 bridges remain open
  const bridgeOffset = rng() * 12;
  const alleyOffset = rng() * 10;
  return [
    {
      id: 'gate-north-bridge',
      label: 'North Bridge',
      x: 16,
      y: 6,
      orientation: 'horizontal',
      period: 12.0,
      openDuration: 5.5,
      warningDuration: 2.0,
      phase: bridgeOffset % 12.0,
      state: 'open',
      stateProgress: 0,
    },
    {
      id: 'gate-center-bridge',
      label: 'Market Bridge',
      x: 16,
      y: 10,
      orientation: 'horizontal',
      period: 12.0,
      openDuration: 5.5,
      warningDuration: 2.0,
      phase: (bridgeOffset + 4.0) % 12.0,
      state: 'open',
      stateProgress: 0,
    },
    {
      id: 'gate-south-bridge',
      label: 'South Bridge',
      x: 16,
      y: 14,
      orientation: 'horizontal',
      period: 12.0,
      openDuration: 5.5,
      warningDuration: 2.0,
      phase: (bridgeOffset + 8.0) % 12.0,
      state: 'open',
      stateProgress: 0,
    },
    {
      id: 'gate-nw-cut',
      label: 'NW Alley Cut',
      x: 10,
      y: 4,
      orientation: 'vertical',
      period: 10.0,
      openDuration: 5.0,
      warningDuration: 1.8,
      phase: alleyOffset % 10.0,
      state: 'open',
      stateProgress: 0,
    },
    {
      id: 'gate-se-cut',
      label: 'SE Alley Cut',
      x: 22,
      y: 16,
      orientation: 'vertical',
      period: 10.0,
      openDuration: 5.0,
      warningDuration: 1.8,
      phase: (alleyOffset + 5.0) % 10.0,
      state: 'open',
      stateProgress: 0,
    },
  ];
}

function createInitialSweepers(rng) {
  const westStart = 6 + rng() * 8;
  const eastStart = 14 - (westStart - 6);
  const westDir = rng() < 0.5 ? 1 : -1;
  return [
    {
      id: 'sweeper-west',
      x: 10,
      y: westStart,
      minY: 6,
      maxY: 14,
      dirY: westDir,
      speed: CONFIG.SWEEPER_SPEED,
    },
    {
      id: 'sweeper-east',
      x: 22,
      y: eastStart,
      minY: 6,
      maxY: 14,
      dirY: -westDir,
      speed: CONFIG.SWEEPER_SPEED,
    },
  ];
}

function evaluateGateState(gate, elapsed) {
  const t = (elapsed + gate.phase) % gate.period;
  const warnEnd = gate.openDuration + gate.warningDuration;
  if (t < gate.openDuration) {
    gate.state = 'open';
    gate.stateProgress = t / gate.openDuration;
  } else if (t < warnEnd) {
    gate.state = 'warning';
    gate.stateProgress = (t - gate.openDuration) / gate.warningDuration;
  } else {
    gate.state = 'closed';
    gate.stateProgress = (t - warnEnd) / (gate.period - warnEnd);
  }
}

export function createGame(seed = CONFIG.DEFAULT_SEED) {
  let state;

  function initState(nextSeed) {
    const normalizedSeed = (Number(nextSeed) >>> 0) || CONFIG.DEFAULT_SEED;
    const rng = createRng(normalizedSeed);
    const gates = createInitialGates(rng);
    for (const gate of gates) {
      evaluateGateState(gate, 0);
    }
    const sweepers = createInitialSweepers(rng);

    state = {
      seed: normalizedSeed,
      status: 'ready', // 'ready' | 'playing' | 'won' | 'lost'
      elapsed: 0,
      timeLeft: CONFIG.ROUND_DURATION,
      currentTargetIndex: 0,
      deliveries: LANDMARKS.deliveries.map((d) => ({
        ...d,
        delivered: false,
        deliveredAt: null,
      })),
      player: {
        x: LANDMARKS.depot.x,
        y: LANDMARKS.depot.y,
        facingX: 1,
        facingY: 0,
        moving: false,
        stride: 0,
        zone: 'junction',
        staggerTimer: 0,
        graceTimer: 0,
      },
      gates,
      sweepers,
      stats: {
        safeTime: 0,
        shortcutTime: 0,
        junctionTime: 0,
        usedSafeStreet: false,
        usedShortcut: false,
        bumps: 0,
        distanceTiles: 0,
      },
      feedback: {
        message: 'Ready at Courier Depot. Deliver Parcel 1 to Moon Bakery (NE).',
        tone: 'neutral', // 'neutral' | 'positive' | 'alert'
        shakeTimer: 0,
        toasts: [],
        particles: [],
      },
    };
  }

  initState(seed);

  function addToast(text, x, y, color = '#fbbf24') {
    state.feedback.toasts.push({
      text,
      x,
      y,
      color,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.18;
      const speed = 1.2 + (i % 4) * 0.65;
      state.feedback.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 0.55 + (i % 3) * 0.14,
        maxLife: 0.75,
        size: 2.5 + (i % 3),
      });
    }
  }

  function isTilePassable(col, row) {
    const tile = getTileAt(col, row);
    if (tile === '#' || tile === 'W') return false;
    for (const gate of state.gates) {
      if (gate.state === 'closed' && gate.x === col && gate.y === row) {
        return false;
      }
    }
    return true;
  }

  function canStandAt(x, y) {
    const r = CONFIG.PLAYER_RADIUS;
    const minCol = Math.round(x - r);
    const maxCol = Math.round(x + r);
    const minRow = Math.round(y - r);
    const maxRow = Math.round(y + r);
    for (let row = minRow; row <= maxRow; row += 1) {
      for (let col = minCol; col <= maxCol; col += 1) {
        if (!isTilePassable(col, row)) {
          return false;
        }
      }
    }
    return true;
  }

  function attemptAxisMove(dirX, dirY, dist) {
    const p = state.player;
    const r = CONFIG.PLAYER_RADIUS;
    const prevX = p.x;
    const prevY = p.y;

    if (dirX !== 0) {
      const currentRow = Math.round(p.y);
      const nextCol = Math.round(p.x + dirX * (r + 0.24));
      let guideRow = currentRow;

      if (!isTilePassable(nextCol, currentRow)) {
        // Check if player is slightly off-center near an adjacent open corridor
        const altRow = p.y > currentRow ? currentRow + 1 : currentRow - 1;
        if (Math.abs(p.y - altRow) <= 0.45 && isTilePassable(nextCol, altRow)) {
          guideRow = altRow;
        }
      }

      const dyToGuide = guideRow - p.y;
      if (Math.abs(dyToGuide) > 0.001) {
        const alignStep = Math.sign(dyToGuide) * Math.min(Math.abs(dyToGuide), dist * 1.25);
        if (canStandAt(p.x, p.y + alignStep)) {
          p.y += alignStep;
        }
      }

      const candidateX = p.x + dirX * dist;
      if (canStandAt(candidateX, p.y)) {
        p.x = candidateX;
      } else {
        // Clamp flush to obstacle boundary
        const edgeX = Math.round(p.x) + dirX * (0.5 - r - 0.004);
        if ((dirX > 0 && edgeX > p.x) || (dirX < 0 && edgeX < p.x)) {
          if (canStandAt(edgeX, p.y)) {
            p.x = edgeX;
          }
        }
      }
    } else if (dirY !== 0) {
      const currentCol = Math.round(p.x);
      const nextRow = Math.round(p.y + dirY * (r + 0.24));
      let guideCol = currentCol;

      if (!isTilePassable(currentCol, nextRow)) {
        const altCol = p.x > currentCol ? currentCol + 1 : currentCol - 1;
        if (Math.abs(p.x - altCol) <= 0.45 && isTilePassable(altCol, nextRow)) {
          guideCol = altCol;
        }
      }

      const dxToGuide = guideCol - p.x;
      if (Math.abs(dxToGuide) > 0.001) {
        const alignStep = Math.sign(dxToGuide) * Math.min(Math.abs(dxToGuide), dist * 1.25);
        if (canStandAt(p.x + alignStep, p.y)) {
          p.x += alignStep;
        }
      }

      const candidateY = p.y + dirY * dist;
      if (canStandAt(p.x, candidateY)) {
        p.y = candidateY;
      } else {
        const edgeY = Math.round(p.y) + dirY * (0.5 - r - 0.004);
        if ((dirY > 0 && edgeY > p.y) || (dirY < 0 && edgeY < p.y)) {
          if (canStandAt(p.x, edgeY)) {
            p.y = edgeY;
          }
        }
      }
    }

    const moved = Math.hypot(p.x - prevX, p.y - prevY);
    if (moved > 0.0005) {
      p.facingX = dirX;
      p.facingY = dirY;
      return moved;
    }
    return 0;
  }

  function ejectFromClosedGates() {
    const p = state.player;
    const r = CONFIG.PLAYER_RADIUS;
    for (const gate of state.gates) {
      if (gate.state !== 'closed') continue;
      const overlapsX = Math.abs(p.x - gate.x) < 0.5 + r;
      const overlapsY = Math.abs(p.y - gate.y) < 0.5 + r;
      if (!overlapsX || !overlapsY) continue;

      const candidates = gate.orientation === 'horizontal'
        ? [
            { x: gate.x - (0.5 + r + 0.04), y: gate.y },
            { x: gate.x + (0.5 + r + 0.04), y: gate.y },
          ]
        : [
            { x: gate.x, y: gate.y - (0.5 + r + 0.04) },
            { x: gate.x, y: gate.y + (0.5 + r + 0.04) },
          ];

      candidates.sort(
        (a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y),
      );
      for (const spot of candidates) {
        if (canStandAt(spot.x, spot.y)) {
          p.x = spot.x;
          p.y = spot.y;
          state.feedback.message = `${gate.label} closed! Pick an open bridge or Safe Street.`;
          state.feedback.tone = 'alert';
          addToast('GATE CLOSED!', gate.x, gate.y - 0.6, '#fb7185');
          break;
        }
      }
    }
  }

  function updateSweepers(dt) {
    for (const sw of state.sweepers) {
      sw.y += sw.dirY * sw.speed * dt;
      if (sw.y >= sw.maxY) {
        sw.y = sw.maxY;
        sw.dirY = -1;
      } else if (sw.y <= sw.minY) {
        sw.y = sw.minY;
        sw.dirY = 1;
      }
    }
  }

  function checkSweeperCollision() {
    const p = state.player;
    if (p.graceTimer > 0) return;

    for (const sw of state.sweepers) {
      const dx = p.x - sw.x;
      const dy = p.y - sw.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CONFIG.SWEEPER_HIT_RADIUS) {
        state.stats.bumps += 1;
        p.staggerTimer = CONFIG.STAGGER_DURATION;
        p.graceTimer = CONFIG.GRACE_DURATION;
        state.feedback.shakeTimer = 0.22;
        state.feedback.message = 'Bumped by night sweeper! Brief recovery delay.';
        state.feedback.tone = 'alert';
        addToast('BUMPED!', p.x, p.y - 0.55, '#fb7185');
        spawnParticles(p.x, p.y, '#fb7185', 10);

        // Nudge away cleanly into a valid corridor tile
        const pushDirs = [
          { x: Math.sign(dx) || 0, y: 0 },
          { x: 0, y: Math.sign(dy) || -sw.dirY },
          { x: -1, y: 0 },
          { x: 1, y: 0 },
          { x: 0, y: -1 },
          { x: 0, y: 1 },
        ];
        for (const dir of pushDirs) {
          if (dir.x === 0 && dir.y === 0) continue;
          let pushed = false;
          for (let step = 0.55; step >= 0.15; step -= 0.1) {
            const nx = p.x + dir.x * step;
            const ny = p.y + dir.y * step;
            if (canStandAt(nx, ny)) {
              p.x = nx;
              p.y = ny;
              pushed = true;
              break;
            }
          }
          if (pushed) break;
        }
        return;
      }
    }
  }

  function checkDelivery() {
    const target = state.deliveries[state.currentTargetIndex];
    if (!target || target.delivered) return;

    const p = state.player;
    const dist = Math.hypot(p.x - target.x, p.y - target.y);
    if (dist <= CONFIG.DELIVERY_RADIUS) {
      target.delivered = true;
      target.deliveredAt = Number(state.elapsed.toFixed(2));
      spawnParticles(target.x, target.y, '#34d399', 18);
      addToast(`#${target.num} DELIVERED!`, target.x, target.y - 0.65, '#34d399');

      const nextIndex = state.currentTargetIndex + 1;
      if (nextIndex >= state.deliveries.length) {
        state.status = 'won';
        state.feedback.message = `Shift complete! All 3 parcels delivered with ${state.timeLeft.toFixed(1)}s left.`;
        state.feedback.tone = 'positive';
      } else {
        state.currentTargetIndex = nextIndex;
        const nextTarget = state.deliveries[nextIndex];
        state.feedback.message = `Delivered #${target.num} (${target.name})! Next: #${nextTarget.num} ${nextTarget.name} (${nextTarget.corner}).`;
        state.feedback.tone = 'positive';
      }
    }
  }

  function updateEffects(dt) {
    if (state.feedback.shakeTimer > 0) {
      state.feedback.shakeTimer = Math.max(0, state.feedback.shakeTimer - dt);
    }
    for (let i = state.feedback.toasts.length - 1; i >= 0; i -= 1) {
      const toast = state.feedback.toasts[i];
      toast.life -= dt;
      toast.y -= dt * 0.7;
      if (toast.life <= 0) state.feedback.toasts.splice(i, 1);
    }
    for (let i = state.feedback.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.feedback.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) state.feedback.particles.splice(i, 1);
    }
  }

  function normalizeDirections(input) {
    if (!input) return [];
    if (Array.isArray(input.priorityDirs) && input.priorityDirs.length > 0) {
      return input.priorityDirs.map((d) => {
        if (d === 'up') return { x: 0, y: -1 };
        if (d === 'down') return { x: 0, y: 1 };
        if (d === 'left') return { x: -1, y: 0 };
        if (d === 'right') return { x: 1, y: 0 };
        return null;
      }).filter(Boolean);
    }
    const dirs = [];
    if (input.up) dirs.push({ x: 0, y: -1 });
    if (input.down) dirs.push({ x: 0, y: 1 });
    if (input.left) dirs.push({ x: -1, y: 0 });
    if (input.right) dirs.push({ x: 1, y: 0 });
    return dirs;
  }

  function step(rawDt, input = null) {
    const dt = Math.min(Math.max(Number(rawDt) || 0, 0), CONFIG.MAX_DT);
    if (dt <= 0) return;

    updateEffects(dt);

    const dirs = normalizeDirections(input);
    if (state.status === 'ready') {
      if (dirs.length > 0) {
        state.status = 'playing';
        state.feedback.message = 'Shift started! Deliver Parcel 1 to Moon Bakery (NE).';
        state.feedback.tone = 'neutral';
      } else {
        return;
      }
    }

    if (state.status !== 'playing') {
      return;
    }

    state.elapsed += dt;
    state.timeLeft = Math.max(0, CONFIG.ROUND_DURATION - state.elapsed);

    for (const gate of state.gates) {
      evaluateGateState(gate, state.elapsed);
    }
    ejectFromClosedGates();
    updateSweepers(dt);

    const p = state.player;
    if (p.graceTimer > 0) p.graceTimer = Math.max(0, p.graceTimer - dt);
    if (p.staggerTimer > 0) p.staggerTimer = Math.max(0, p.staggerTimer - dt);

    p.moving = false;
    if (p.staggerTimer <= 0 && dirs.length > 0) {
      const dist = CONFIG.PLAYER_SPEED * dt;
      for (const dir of dirs) {
        const moved = attemptAxisMove(dir.x, dir.y, dist);
        if (moved > 0) {
          p.moving = true;
          p.stride += moved * 5.2;
          state.stats.distanceTiles += moved;
          break;
        }
      }
    }

    // Track current route zone
    const zone = getZoneName(Math.round(p.x), Math.round(p.y));
    p.zone = zone;
    if (zone === 'safe') {
      state.stats.safeTime += dt;
      state.stats.usedSafeStreet = true;
    } else if (zone === 'shortcut') {
      state.stats.shortcutTime += dt;
      state.stats.usedShortcut = true;
    } else if (zone === 'junction') {
      state.stats.junctionTime += dt;
    }

    checkSweeperCollision();
    checkDelivery();

    if (state.status === 'playing' && state.timeLeft <= 0) {
      state.status = 'lost';
      const deliveredCount = state.deliveries.filter((d) => d.delivered).length;
      state.feedback.message = `Time's up! You delivered ${deliveredCount} of ${state.deliveries.length} parcels.`;
      state.feedback.tone = 'alert';
    }
  }

  function reset(nextSeed = state.seed) {
    initState(nextSeed);
    return getState();
  }

  function getState() {
    const deliveredCount = state.deliveries.filter((d) => d.delivered).length;
    const currentTarget = state.status === 'won'
      ? null
      : state.deliveries[state.currentTargetIndex] || null;

    return Object.freeze({
      seed: state.seed,
      status: state.status,
      elapsed: Number(state.elapsed.toFixed(3)),
      timeLeft: Number(state.timeLeft.toFixed(3)),
      deliveredCount,
      totalParcels: state.deliveries.length,
      currentTargetIndex: state.currentTargetIndex,
      currentTarget: currentTarget ? Object.freeze({ ...currentTarget }) : null,
      deliveries: Object.freeze(state.deliveries.map((d) => Object.freeze({ ...d }))),
      player: Object.freeze({ ...state.player }),
      gates: Object.freeze(state.gates.map((g) => Object.freeze({ ...g }))),
      sweepers: Object.freeze(state.sweepers.map((s) => Object.freeze({ ...s }))),
      stats: Object.freeze({ ...state.stats }),
      feedback: Object.freeze({
        message: state.feedback.message,
        tone: state.feedback.tone,
      }),
    });
  }

  function getInternalState() {
    return state;
  }

  return {
    step,
    reset,
    getState,
    getInternalState,
    isTilePassable,
  };
}

// ============================================================================
// Canvas Renderer & Browser Controller
// ============================================================================

function buildDecorMap() {
  const blocks = [];
  const lamps = [];

  for (let y = 0; y < CONFIG.ROWS; y += 1) {
    for (let x = 0; x < CONFIG.COLS; x += 1) {
      const tile = getTileAt(x, y);
      if (tile === '#') {
        const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        const kind = (x === 15 || x === 17) && y >= 2 && y <= 18 && hash % 3 === 0
          ? 'tree'
          : (hash % 7 === 0 ? 'courtyard' : 'building');
        blocks.push({
          x,
          y,
          kind,
          shade: hash % 3,
          litWindow: hash % 5 === 0,
          winOffset: (hash >> 3) % 2,
          ridgeHorizontal: (hash >> 5) % 2 === 0,
        });
      }
    }
  }

  // Streetlamps lining Lantern Boulevard (Safe Street)
  for (let x = 3; x <= 29; x += 4) {
    lamps.push({ x, y: 1 });
    lamps.push({ x, y: 19 });
  }
  for (let y = 3; y <= 17; y += 4) {
    lamps.push({ x: 1, y });
    lamps.push({ x: 31, y });
  }

  return { blocks, lamps };
}

const DECOR = buildDecorMap();

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderGame(ctx, state, visualTime) {
  const T = CONFIG.TILE;
  ctx.save();

  // Micro screen shake on sweeper bump
  if (state.feedback.shakeTimer > 0) {
    const mag = 4.5 * (state.feedback.shakeTimer / 0.22);
    const sx = Math.sin(visualTime * 68) * mag;
    const sy = Math.cos(visualTime * 54) * mag;
    ctx.translate(sx, sy);
  }

  // Base night background
  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // 1. Roads, Canal & Decision Junctions
  for (let y = 0; y < CONFIG.ROWS; y += 1) {
    for (let x = 0; x < CONFIG.COLS; x += 1) {
      const tile = getTileAt(x, y);
      const px = x * T;
      const py = y * T;

      if (tile === 'W') {
        // Moonlit canal water
        ctx.fillStyle = '#091a30';
        ctx.fillRect(px, py, T, T);
        // Stone quay edges
        ctx.fillStyle = '#243550';
        ctx.fillRect(px, py, 3, T);
        ctx.fillRect(px + T - 3, py, 3, T);
        // Shimmering ripples
        const wave = Math.sin(visualTime * 2.1 + y * 0.9) * 3;
        ctx.fillStyle = 'rgba(125, 211, 252, 0.22)';
        ctx.fillRect(px + 6 + wave * 0.4, py + 8, 12, 2);
        ctx.fillRect(px + 9 - wave * 0.4, py + 19, 9, 2);
      } else if (tile === 'S') {
        // Safe Street — Lantern Boulevard
        ctx.fillStyle = '#293245';
        ctx.fillRect(px, py, T, T);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
        ctx.lineWidth = 1.5;
        if (y === 1 || y === 19 || ((y === 6 || y === 14) && (x <= 4 || x >= 28))) {
          ctx.beginPath();
          ctx.moveTo(px + 4, py + T / 2);
          ctx.lineTo(px + T - 4, py + T / 2);
          ctx.stroke();
        }
        if (x === 1 || x === 31) {
          ctx.beginPath();
          ctx.moveTo(px + T / 2, py + 4);
          ctx.lineTo(px + T / 2, py + T - 4);
          ctx.stroke();
        }
        // Stone bridge deck accents over canal
        if (x === 16) {
          ctx.fillStyle = '#39455e';
          ctx.fillRect(px, py + 2, T, T - 4);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(px, py, T, 2);
          ctx.fillRect(px, py + T - 2, T, 2);
        }
      } else if (tile === 'A') {
        // Shortcut Alley — Shadow Cut
        ctx.fillStyle = '#1b273b';
        ctx.fillRect(px, py, T, T);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 2, py + 2, T - 4, T - 4);
        if (x === 16) {
          // Wooden/iron shortcut canal footbridge
          ctx.fillStyle = '#223650';
          ctx.fillRect(px, py + 2, T, T - 4);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.48)';
          ctx.fillRect(px, py + 1, T, 2);
          ctx.fillRect(px, py + T - 3, T, 2);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          for (let sx = 4; sx < T; sx += 6) {
            ctx.beginPath();
            ctx.moveTo(px + sx, py + 3);
            ctx.lineTo(px + sx, py + T - 3);
            ctx.stroke();
          }
        }
      } else if (tile === 'J') {
        // Decision junction plaza
        ctx.fillStyle = '#2d3952';
        ctx.fillRect(px, py, T, T);
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 2, py + 2, T - 4, T - 4);
      }
    }
  }

  // 2. Town Buildings, Rooftops & Trees
  const roofPalette = ['#131d31', '#17233a', '#111a2b'];
  for (const b of DECOR.blocks) {
    const px = b.x * T;
    const py = b.y * T;
    if (b.kind === 'tree') {
      ctx.fillStyle = '#101b2c';
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = '#13312f';
      ctx.beginPath();
      ctx.arc(px + T / 2, py + T / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c4743';
      ctx.beginPath();
      ctx.arc(px + T / 2 - 2, py + T / 2 - 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'courtyard') {
      ctx.fillStyle = '#0f1829';
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = '#16243a';
      ctx.fillRect(px + 4, py + 4, T - 8, T - 8);
    } else {
      ctx.fillStyle = roofPalette[b.shade];
      ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 1.5, py + 1.5, T - 3, T - 3);

      // Subtle roof ridge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      if (b.ridgeHorizontal) {
        ctx.moveTo(px + 4, py + T / 2);
        ctx.lineTo(px + T - 4, py + T / 2);
      } else {
        ctx.moveTo(px + T / 2, py + 4);
        ctx.lineTo(px + T / 2, py + T - 4);
      }
      ctx.stroke();

      if (b.litWindow) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.42)';
        const wx = b.winOffset === 0 ? px + 6 : px + T - 11;
        ctx.fillRect(wx, py + 7, 5, 4);
      }
    }
  }

  // 3. Streetlamp Pools on Safe Street
  for (const lamp of DECOR.lamps) {
    const cx = (lamp.x + 0.5) * T;
    const cy = (lamp.y + 0.5) * T;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, T * 1.45);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, T * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Subtle In-Map Route Labels & Decision Signposts
  ctx.save();
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawMapTag = (text, cx, cy, fg, border) => {
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = 'rgba(8, 13, 24, 0.84)';
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, cx - w / 2, cy - 8, w, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.fillText(text, cx, cy + 0.5);
  };

  drawMapTag('SAFE STREET  •  LANTERN BLVD', 16.5 * T, 0.5 * T, '#fde68a', 'rgba(251, 191, 36, 0.45)');
  drawMapTag('SAFE STREET  •  LANTERN BLVD', 16.5 * T, 20.5 * T, '#fde68a', 'rgba(251, 191, 36, 0.45)');
  drawMapTag('SHORTCUT  •  SHADOW CUT', 16.5 * T, 8.35 * T, '#bae6fd', 'rgba(56, 189, 248, 0.48)');

  // Subtle pavement cues at West & East decision points
  ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(253, 230, 138, 0.65)';
  ctx.fillText('← SAFE', 3.4 * T, 14.5 * T);
  ctx.fillText('← SAFE', 3.4 * T, 6.5 * T);
  ctx.fillText('SAFE →', 29.6 * T, 6.5 * T);
  ctx.fillText('SAFE →', 29.6 * T, 14.5 * T);

  ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
  ctx.fillText('CUT →', 7.8 * T, 14.5 * T);
  ctx.fillText('CUT →', 7.8 * T, 6.5 * T);
  ctx.fillText('← CUT', 25.2 * T, 6.5 * T);
  ctx.fillText('← CUT', 25.2 * T, 14.5 * T);
  ctx.restore();

  // 5. Landmarks (Depot + 3 Parcel Destinations)
  drawLandmark(ctx, LANDMARKS.depot, {
    isDepot: true,
    isActive: false,
    isDelivered: false,
    visualTime,
  });

  state.deliveries.forEach((delivery, idx) => {
    const isActive = state.status !== 'won' && idx === state.currentTargetIndex && !delivery.delivered;
    drawLandmark(ctx, delivery, {
      isDepot: false,
      isActive,
      isDelivered: delivery.delivered,
      visualTime,
    });
  });

  // 6. Changing Obstacles — Cycling Gates
  for (const gate of state.gates) {
    drawGate(ctx, gate, visualTime);
  }

  // 7. Changing Obstacles — Patrolling Night Sweepers
  for (const sweeper of state.sweepers) {
    drawSweeper(ctx, sweeper, visualTime);
  }

  // 8. Courier Character + Headlamp Cone + Target Pointer
  drawCourier(ctx, state, visualTime);

  // 9. Particles & Floating Toasts
  for (const pt of state.feedback.particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc((pt.x + 0.5) * T, (pt.y + 0.5) * T, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const toast of state.feedback.toasts) {
    const alpha = Math.min(1, toast.life / (toast.maxLife * 0.45));
    const tx = (toast.x + 0.5) * T;
    const ty = (toast.y + 0.5) * T;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8, 13, 24, 0.85)';
    const w = ctx.measureText(toast.text).width + 14;
    drawRoundedRect(ctx, tx - w / 2, ty - 10, w, 20, 6);
    ctx.fill();
    ctx.fillStyle = toast.color;
    ctx.fillText(toast.text, tx, ty + 0.5);
    ctx.restore();
  }

  ctx.restore();
}

function drawLandmark(ctx, lm, { isDepot, isActive, isDelivered, visualTime }) {
  const T = CONFIG.TILE;
  const cx = (lm.x + 0.5) * T;
  const cy = (lm.y + 0.5) * T;

  if (isActive) {
    const pulse = (visualTime * 1.4) % 1;
    ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - pulse) * 0.85})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 12 + pulse * 18, 0, Math.PI * 2);
    ctx.stroke();

    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 28);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Plaza pad
  let fill = '#334155';
  let stroke = '#94a3b8';
  if (isDepot) {
    fill = '#1e3a5f';
    stroke = '#60a5fa';
  } else if (isDelivered) {
    fill = '#065f46';
    stroke = '#34d399';
  } else if (isActive) {
    fill = '#b45309';
    stroke = '#fde047';
  }

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = isActive ? 2.5 : 1.8;
  drawRoundedRect(ctx, cx - 12, cy - 12, 24, 24, 6);
  ctx.fill();
  ctx.stroke();

  // Center symbol
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  if (isDepot) {
    ctx.fillText('D', cx, cy + 0.5);
  } else if (isDelivered) {
    ctx.fillText('✓', cx, cy + 0.5);
  } else {
    ctx.fillText(String(lm.num), cx, cy + 0.5);
  }

  // Crisp pill tag above/below landmark
  const labelY = lm.y < 10 ? cy - 23 : cy + 23;
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  const labelText = isActive ? `DROP ${lm.shortName}` : lm.shortName;
  const textW = ctx.measureText(labelText).width + 12;

  ctx.fillStyle = isActive
    ? 'rgba(180, 83, 9, 0.94)'
    : isDelivered
      ? 'rgba(6, 78, 59, 0.9)'
      : 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = isActive ? '#fde047' : isDelivered ? '#34d399' : '#334155';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, cx - textW / 2, labelY - 8.5, textW, 17, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isActive ? '#fef9c3' : isDelivered ? '#d1fae5' : '#cbd5e1';
  ctx.fillText(labelText, cx, labelY + 0.5);
}

function drawGate(ctx, gate, visualTime) {
  const T = CONFIG.TILE;
  const px = gate.x * T;
  const py = gate.y * T;

  if (gate.state === 'open') {
    // Retracted bollards + subtle green clearance dots
    ctx.fillStyle = '#34d399';
    if (gate.orientation === 'horizontal') {
      ctx.fillRect(px + T / 2 - 4, py + 1, 8, 3);
      ctx.fillRect(px + T / 2 - 4, py + T - 4, 8, 3);
    } else {
      ctx.fillRect(px + 1, py + T / 2 - 4, 3, 8);
      ctx.fillRect(px + T - 4, py + T / 2 - 4, 3, 8);
    }
    return;
  }

  if (gate.state === 'warning') {
    const flash = 0.45 + 0.45 * Math.sin(visualTime * 16);
    ctx.fillStyle = `rgba(245, 158, 11, ${flash * 0.42})`;
    ctx.fillRect(px + 2, py + 2, T - 4, T - 4);

    ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 + flash * 0.45})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(px + 3, py + 3, T - 6, T - 6);
    ctx.setLineDash([]);

    // Countdown bar showing time until gate closes
    const remain = Math.max(0, 1 - gate.stateProgress);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(px + 2, py - 6, T - 4, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px + 2, py - 6, (T - 4) * remain, 4);
    return;
  }

  // Closed solid barrier
  ctx.fillStyle = '#7f1d1d';
  drawRoundedRect(ctx, px + 2, py + 2, T - 4, T - 4, 4);
  ctx.fill();

  // Diagonal hazard stripes
  ctx.save();
  ctx.beginPath();
  ctx.rect(px + 3, py + 3, T - 6, T - 6);
  ctx.clip();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  for (let offset = -T; offset < T * 2; offset += 9) {
    ctx.beginPath();
    ctx.moveTo(px + offset, py);
    ctx.lineTo(px + offset + T, py + T);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, px + 2, py + 2, T - 4, T - 4, 4);
  ctx.stroke();

  // Reopen countdown progress bar
  const remain = Math.max(0, 1 - gate.stateProgress);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(px + 2, py - 6, T - 4, 4);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(px + 2, py - 6, (T - 4) * remain, 4);
}

function drawSweeper(ctx, sw, visualTime) {
  const T = CONFIG.TILE;
  const cx = (sw.x + 0.5) * T;
  const cy = (sw.y + 0.5) * T;

  // Forward headlight cone
  ctx.save();
  const beamLen = T * 1.65;
  const dir = sw.dirY;
  const grad = ctx.createLinearGradient(cx, cy, cx, cy + dir * beamLen);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
  grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy + dir * 7);
  ctx.lineTo(cx + 5, cy + dir * 7);
  ctx.lineTo(cx + 15, cy + dir * beamLen);
  ctx.lineTo(cx - 15, cy + dir * beamLen);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Spinning front brushes
  const brushY = cy + dir * 10;
  const spin = visualTime * 10;
  ctx.fillStyle = '#94a3b8';
  for (const side of [-6, 6]) {
    ctx.beginPath();
    ctx.arc(cx + side, brushY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + side + Math.cos(spin) * 3.5, brushY + Math.sin(spin) * 3.5);
    ctx.lineTo(cx + side - Math.cos(spin) * 3.5, brushY - Math.sin(spin) * 3.5);
    ctx.stroke();
  }

  // Sweeper body
  ctx.fillStyle = '#ea580c';
  ctx.strokeStyle = '#fed7aa';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, cx - 9, cy - 10, 18, 20, 5);
  ctx.fill();
  ctx.stroke();

  // Cab windshield
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cx - 6, dir > 0 ? cy + 1 : cy - 7, 12, 6);

  // Rotating amber strobe beacon
  const pulse = 0.55 + 0.45 * Math.sin(visualTime * 14);
  ctx.fillStyle = `rgba(251, 191, 36, ${0.4 + pulse * 0.6})`;
  ctx.beginPath();
  ctx.arc(cx, cy - dir * 3, 4.5 + pulse * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx, cy - dir * 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCourier(ctx, state, visualTime) {
  const T = CONFIG.TILE;
  const p = state.player;
  const cx = (p.x + 0.5) * T;
  const cy = (p.y + 0.5) * T;
  const bob = p.moving ? Math.sin(p.stride) * 1.4 : 0;

  // Directional headlamp beam
  const angle = Math.atan2(p.facingY, p.facingX);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const beam = ctx.createRadialGradient(4, 0, 2, 26, 0, 48);
  beam.addColorStop(0, 'rgba(254, 249, 195, 0.35)');
  beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 54, -0.44, 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle guidance chevron toward active parcel destination
  const activeTarget = state.status !== 'won' ? state.deliveries[state.currentTargetIndex] : null;
  if (activeTarget && !activeTarget.delivered) {
    const dx = activeTarget.x - p.x;
    const dy = activeTarget.y - p.y;
    if (Math.hypot(dx, dy) > 1.4) {
      const targetAngle = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(cx + Math.cos(targetAngle) * 16, cy + Math.sin(targetAngle) * 16);
      ctx.rotate(targetAngle);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-3, -3.5);
      ctx.lineTo(-3, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Stagger / grace ring feedback
  if (p.staggerTimer > 0) {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
  }

  const flicker = p.graceTimer > 0 && Math.floor(visualTime * 16) % 2 === 0;
  ctx.save();
  if (flicker) ctx.globalAlpha = 0.55;

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 7, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Parcel satchel count behind courier
  const remaining = state.deliveries.filter((d) => !d.delivered).length;
  if (remaining > 0) {
    const bagX = cx - p.facingX * 6;
    const bagY = cy - p.facingY * 6 + bob;
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, bagX - 4.5, bagY - 4.5, 9, 9, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Courier body
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor / headlamp dot
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx + p.facingX * 4.5, cy + bob + p.facingY * 4.5, 2.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function mountBrowserGame() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const timerPill = document.getElementById('timer-pill');
  const timerValue = document.getElementById('timer-value');
  const routePill = document.getElementById('route-pill');
  const routeValue = document.getElementById('route-value');
  const statusFeed = document.getElementById('status-feed');
  const startHint = document.getElementById('start-hint');
  const restartBtn = document.getElementById('restart-btn');
  const overlayRestartBtn = document.getElementById('overlay-restart-btn');
  const resultOverlay = document.getElementById('result-overlay');
  const resultCard = resultOverlay.querySelector('.result-card');
  const resultKicker = document.getElementById('result-kicker');
  const resultTitle = document.getElementById('result-title');
  const resultSummary = document.getElementById('result-summary');
  const resultMetrics = document.getElementById('result-metrics');
  const parcelChips = Array.from(document.querySelectorAll('.parcel-chip'));
  const dpadButtons = Array.from(document.querySelectorAll('.dpad-btn'));

  let currentSeed = CONFIG.DEFAULT_SEED;
  const game = createGame(currentSeed);

  // Track active directional inputs with most-recently-pressed priority
  const activeDirs = [];
  let lastRenderedStatus = '';
  let lastFeedbackText = '';

  function pressDir(dir) {
    const idx = activeDirs.indexOf(dir);
    if (idx !== -1) activeDirs.splice(idx, 1);
    activeDirs.unshift(dir);
    syncDpadClasses();
  }

  function releaseDir(dir) {
    const idx = activeDirs.indexOf(dir);
    if (idx !== -1) activeDirs.splice(idx, 1);
    syncDpadClasses();
  }

  function clearInputs() {
    activeDirs.length = 0;
    syncDpadClasses();
  }

  function syncDpadClasses() {
    for (const btn of dpadButtons) {
      btn.classList.toggle('is-pressed', activeDirs.includes(btn.dataset.dir));
    }
  }

  const keyToDir = {
    ArrowUp: 'up',
    KeyW: 'up',
    w: 'up',
    W: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    s: 'down',
    S: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    a: 'left',
    A: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    d: 'right',
    D: 'right',
  };

  window.addEventListener('keydown', (e) => {
    const dir = keyToDir[e.code] || keyToDir[e.key];
    if (dir) {
      e.preventDefault();
      pressDir(dir);
      return;
    }
    const snap = game.getState();
    if ((e.key === 'Enter' || e.key === ' ') && (snap.status === 'won' || snap.status === 'lost')) {
      if (document.activeElement !== restartBtn && document.activeElement !== overlayRestartBtn) {
        e.preventDefault();
        handleRestart(currentSeed + 1);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    const dir = keyToDir[e.code] || keyToDir[e.key];
    if (dir) {
      releaseDir(dir);
    }
  });

  window.addEventListener('blur', clearInputs);

  // Accessible on-screen touch / pointer directional controls
  for (const btn of dpadButtons) {
    const dir = btn.dataset.dir;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btn.setPointerCapture) {
        try { btn.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      }
      pressDir(dir);
    });
    const endPointer = () => releaseDir(dir);
    btn.addEventListener('pointerup', endPointer);
    btn.addEventListener('pointercancel', endPointer);
    btn.addEventListener('lostpointercapture', endPointer);

    // Keyboard support for focused touch buttons
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pressDir(dir);
      }
    });
    btn.addEventListener('keyup', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        releaseDir(dir);
      }
    });
  }

  function handleRestart(nextSeed = currentSeed + 1) {
    currentSeed = (Number(nextSeed) >>> 0) || CONFIG.DEFAULT_SEED;
    clearInputs();
    game.reset(currentSeed);
    lastRenderedStatus = '';
    lastFeedbackText = '';
    syncHud();
    return game.getState();
  }

  restartBtn.addEventListener('click', () => handleRestart(currentSeed + 1));
  overlayRestartBtn.addEventListener('click', () => handleRestart(currentSeed + 1));

  function syncHud() {
    const s = game.getState();

    // Timer display & urgency states
    timerValue.textContent = `${s.timeLeft.toFixed(1)}s`;
    timerPill.classList.toggle('is-warning', s.status === 'playing' && s.timeLeft <= 25 && s.timeLeft > 10);
    timerPill.classList.toggle('is-critical', s.status === 'playing' && s.timeLeft <= 10);

    // Parcel chips
    parcelChips.forEach((chip, idx) => {
      const delivery = s.deliveries[idx];
      const isDelivered = Boolean(delivery && delivery.delivered);
      const isActive = s.status !== 'won' && idx === s.currentTargetIndex && !isDelivered;
      chip.classList.toggle('is-delivered', isDelivered);
      chip.classList.toggle('is-active', isActive);
      const numEl = chip.querySelector('.parcel-num');
      if (numEl) numEl.textContent = isDelivered ? '✓' : String(idx + 1);
    });

    // Current route zone
    routePill.dataset.zone = s.player.zone;
    if (s.status === 'ready') {
      routeValue.textContent = 'Depot';
    } else if (s.player.zone === 'safe') {
      routeValue.textContent = 'Safe Street';
    } else if (s.player.zone === 'shortcut') {
      routeValue.textContent = 'Shortcut';
    } else {
      routeValue.textContent = 'Junction';
    }

    // Start hint visibility
    startHint.classList.toggle('is-hidden', s.status !== 'ready');

    // Live feedback status line
    if (s.feedback.message !== lastFeedbackText) {
      lastFeedbackText = s.feedback.message;
      statusFeed.textContent = s.feedback.message;
      statusFeed.classList.toggle('is-positive', s.feedback.tone === 'positive');
      statusFeed.classList.toggle('is-alert', s.feedback.tone === 'alert');
    }

    // Win / Loss overlay
    if (s.status !== lastRenderedStatus) {
      lastRenderedStatus = s.status;
      if (s.status === 'won' || s.status === 'lost') {
        const isWin = s.status === 'won';
        resultOverlay.hidden = false;
        resultCard.classList.toggle('is-win', isWin);
        resultCard.classList.toggle('is-loss', !isWin);
        resultKicker.textContent = isWin ? 'Shift Complete' : 'Shift Expired';
        resultTitle.textContent = isWin ? 'All Parcels Delivered!' : 'Time Ran Out';
        resultSummary.textContent = isWin
          ? `Great run! You completed all 3 deliveries with ${s.timeLeft.toFixed(1)}s remaining.`
          : `You delivered ${s.deliveredCount} of ${s.totalParcels} parcels. Use open shortcut bridges to cut travel time.`;

        const totalRouteTime = Math.max(0.01, s.stats.safeTime + s.stats.shortcutTime);
        const shortcutPct = Math.round((s.stats.shortcutTime / totalRouteTime) * 100);
        resultMetrics.innerHTML = `
          <div class="result-metric"><dt>Time Left</dt><dd>${s.timeLeft.toFixed(1)}s</dd></div>
          <div class="result-metric"><dt>Shortcut</dt><dd>${shortcutPct}%</dd></div>
          <div class="result-metric"><dt>Bumps</dt><dd>${s.stats.bumps}</dd></div>
        `;
        overlayRestartBtn.textContent = isWin ? 'Play Again' : 'Try Again';
        overlayRestartBtn.focus();
      } else {
        resultOverlay.hidden = true;
      }
    }
  }

  // Expose read-only state & deterministic reset helper for automated testing
  const testApi = Object.freeze({
    get state() {
      return game.getState();
    },
    getState() {
      return game.getState();
    },
    reset(seed = CONFIG.DEFAULT_SEED) {
      return handleRestart(seed);
    },
  });
  Object.defineProperty(window, '__NIGHT_COURIER__', {
    value: testApi,
    writable: false,
    configurable: false,
  });

  // HiDPI canvas setup + aspect-ratio fit within single-screen stage
  const canvasFrame = canvas.parentElement;
  function setupCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CONFIG.WIDTH * dpr;
    canvas.height = CONFIG.HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (canvasFrame) {
      const frameStyle = getComputedStyle(canvasFrame);
      const padX = parseFloat(frameStyle.paddingLeft) + parseFloat(frameStyle.paddingRight);
      const padY = parseFloat(frameStyle.paddingTop) + parseFloat(frameStyle.paddingBottom);
      const availW = Math.max(180, canvasFrame.clientWidth - padX);
      const availH = Math.max(120, canvasFrame.clientHeight - padY);
      const scale = Math.min(availW / CONFIG.WIDTH, availH / CONFIG.HEIGHT);
      canvas.style.width = `${Math.floor(CONFIG.WIDTH * scale)}px`;
      canvas.style.height = `${Math.floor(CONFIG.HEIGHT * scale)}px`;
    }
  }
  setupCanvasResolution();
  window.addEventListener('resize', setupCanvasResolution);

  let lastTime = performance.now();
  let visualTime = 0;

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, CONFIG.MAX_DT);
    lastTime = now;
    visualTime += dt;

    game.step(dt, { priorityDirs: activeDirs });
    syncHud();
    renderGame(ctx, game.getInternalState(), visualTime);
    requestAnimationFrame(frame);
  }

  syncHud();
  requestAnimationFrame(frame);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBrowserGame);
  } else {
    mountBrowserGame();
  }
}
