(function (root) {
  'use strict';

  const COLS = 23;
  const ROWS = 15;
  const TILE_SIZE = 35;
  const CANVAS_WIDTH = COLS * TILE_SIZE; // 805
  const CANVAS_HEIGHT = ROWS * TILE_SIZE; // 525

  const ROUND_DURATION = 90.0;
  const BASE_SPEED = 2.85; // tiles per second
  const DELAY_DURATION = 2.2; // seconds of obstacle slowdown
  const DELAY_JOLT_DURATION = 0.38;
  const DELAY_JOLT_MULT = 0.1;
  const DELAY_RECOVER_MULT = 0.28;
  const OBSTACLE_HIT_RADIUS = 0.54;
  const OBSTACLE_COOLDOWN = 2.4;
  const INTERACT_RADIUS = 0.56;
  const CORNER_ASSIST_WINDOW = 0.44;
  const DEFAULT_SEED = 20261225;

  const DEPOT = Object.freeze({
    id: 'depot',
    name: 'Post Depot',
    x: 1,
    y: 7,
    color: '#fbbf24',
  });

  const DELIVERY_DEFINITIONS = Object.freeze([
    Object.freeze({
      parcelNumber: 1,
      id: 'bakery',
      name: 'Lantern Bakery',
      shortLabel: '1',
      x: 21,
      y: 5,
      color: '#fb923c',
      roofColor: '#9a3412',
    }),
    Object.freeze({
      parcelNumber: 2,
      id: 'clocktower',
      name: 'Clocktower Inn',
      shortLabel: '2',
      x: 21,
      y: 9,
      color: '#38bdf8',
      roofColor: '#1e3a5f',
    }),
    Object.freeze({
      parcelNumber: 3,
      id: 'harbor',
      name: 'Harbor Books',
      shortLabel: '3',
      x: 21,
      y: 7,
      color: '#c084fc',
      roofColor: '#4c1d95',
    }),
  ]);

  const OBSTACLE_DEFINITIONS = Object.freeze([
    Object.freeze({
      id: 'obs-w1',
      alley: 'west',
      kind: 'barrier',
      x: 4,
      y: 7,
      clearDur: 4.1,
      warnDur: 1.5,
      activeDur: 2.8,
      basePhaseRatio: 0.08,
    }),
    Object.freeze({
      id: 'obs-w2',
      alley: 'west',
      kind: 'steam',
      x: 8,
      y: 7,
      clearDur: 4.4,
      warnDur: 1.6,
      activeDur: 3.2,
      basePhaseRatio: 0.58,
    }),
    Object.freeze({
      id: 'obs-e1',
      alley: 'east',
      kind: 'steam',
      x: 14,
      y: 7,
      clearDur: 4.2,
      warnDur: 1.5,
      activeDur: 3.1,
      basePhaseRatio: 0.34,
    }),
    Object.freeze({
      id: 'obs-e2',
      alley: 'east',
      kind: 'barrier',
      x: 18,
      y: 7,
      clearDur: 4.6,
      warnDur: 1.6,
      activeDur: 3.4,
      basePhaseRatio: 0.78,
    }),
  ]);

  const DECISION_POINTS = Object.freeze([
    Object.freeze({ id: 'west-gate', x: 2, y: 7, alley: 'west', dirToAlley: 1 }),
    Object.freeze({ id: 'west-bridge', x: 10, y: 7, alley: 'west', dirToAlley: -1 }),
    Object.freeze({ id: 'east-bridge', x: 12, y: 7, alley: 'east', dirToAlley: 1 }),
    Object.freeze({ id: 'east-gate', x: 20, y: 7, alley: 'east', dirToAlley: -1 }),
  ]);

  function createRng(seed) {
    let s = (Number.isFinite(seed) ? Math.floor(seed) : DEFAULT_SEED) >>> 0;
    return function next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildGrid() {
    const grid = [];
    for (let y = 0; y < ROWS; y++) {
      const row = [];
      for (let x = 0; x < COLS; x++) {
        row.push('building');
      }
      grid.push(row);
    }

    // West Safe Outer Loop: x=2..10, y=2..12
    for (let x = 2; x <= 10; x++) {
      grid[2][x] = 'safe';
      grid[12][x] = 'safe';
    }
    for (let y = 2; y <= 12; y++) {
      grid[y][2] = 'safe';
      grid[y][10] = 'safe';
    }

    // East Safe Outer Loop: x=12..20, y=2..12
    for (let x = 12; x <= 20; x++) {
      grid[2][x] = 'safe';
      grid[12][x] = 'safe';
    }
    for (let y = 2; y <= 12; y++) {
      grid[y][12] = 'safe';
      grid[y][20] = 'safe';
    }

    // Central Stone Bridge across Canal
    grid[7][11] = 'bridge';

    // Shortcut Alleys (Shorter Route with Changing Obstacles)
    for (let x = 3; x <= 9; x++) {
      grid[7][x] = 'shortcut';
    }
    for (let x = 13; x <= 19; x++) {
      grid[7][x] = 'shortcut';
    }

    // Depot & Delivery Drop-Off Pads
    grid[DEPOT.y][DEPOT.x] = 'depot';
    for (let i = 0; i < DELIVERY_DEFINITIONS.length; i++) {
      const d = DELIVERY_DEFINITIONS[i];
      grid[d.y][d.x] = 'delivery';
    }

    return grid;
  }

  const MAP_GRID = buildGrid();

  function getTileType(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
      return 'building';
    }
    return MAP_GRID[row][col];
  }

  function isWalkable(col, row) {
    return getTileType(col, row) !== 'building';
  }

  const MAP_CONFIG = Object.freeze({
    cols: COLS,
    rows: ROWS,
    tileSize: TILE_SIZE,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    roundDuration: ROUND_DURATION,
    baseSpeed: BASE_SPEED,
    delayDuration: DELAY_DURATION,
    depot: DEPOT,
    deliveries: DELIVERY_DEFINITIONS,
    obstacles: OBSTACLE_DEFINITIONS,
    decisionPoints: DECISION_POINTS,
    getTileType,
    isWalkable,
  });

  function deepFreeze(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    Object.freeze(obj);
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const val = obj[keys[i]];
      if (val && typeof val === 'object' && !Object.isFrozen(val)) {
        deepFreeze(val);
      }
    }
    return obj;
  }

  function computeObstacleState(obs, elapsedTime) {
    const period = obs.clearDur + obs.warnDur + obs.activeDur;
    const localT = ((elapsedTime + obs.phaseOffset) % period + period) % period;
    if (localT < obs.clearDur) {
      return {
        phase: 'clear',
        phaseProgress: localT / obs.clearDur,
        timeToNext: obs.clearDur - localT,
      };
    }
    if (localT < obs.clearDur + obs.warnDur) {
      const t = localT - obs.clearDur;
      return {
        phase: 'warning',
        phaseProgress: t / obs.warnDur,
        timeToNext: obs.warnDur - t,
      };
    }
    const t = localT - obs.clearDur - obs.warnDur;
    return {
      phase: 'active',
      phaseProgress: t / obs.activeDur,
      timeToNext: obs.activeDur - t,
    };
  }

  function getAlleySignal(obstacles, alleyName) {
    let worst = 'clear';
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.alley !== alleyName) continue;
      if (o.phase === 'active') return 'active';
      if (o.phase === 'warning') worst = 'warning';
    }
    return worst;
  }

  function dirToVector(dir) {
    switch (dir) {
      case 'up':
        return { dx: 0, dy: -1, angle: -Math.PI / 2 };
      case 'down':
        return { dx: 0, dy: 1, angle: Math.PI / 2 };
      case 'left':
        return { dx: -1, dy: 0, angle: Math.PI };
      case 'right':
        return { dx: 1, dy: 0, angle: 0 };
      default:
        return { dx: 0, dy: 0, angle: null };
    }
  }

  function createGameEngine(initialSeed) {
    let state = null;
    let rng = createRng(initialSeed !== undefined ? initialSeed : DEFAULT_SEED);

    function createInitialState(seed, startImmediately) {
      const usedSeed = seed !== undefined && seed !== null ? Math.floor(Number(seed)) : DEFAULT_SEED;
      const safeSeed = Number.isFinite(usedSeed) ? usedSeed : DEFAULT_SEED;
      rng = createRng(safeSeed);

      const obstacles = OBSTACLE_DEFINITIONS.map((def) => {
        const period = def.clearDur + def.warnDur + def.activeDur;
        // Seeded jitter around well-spread base phase ratios so alleys feel dynamic right away
        const jitter = (rng() - 0.5) * 0.24;
        const ratio = ((def.basePhaseRatio + jitter) % 1 + 1) % 1;
        const obs = {
          id: def.id,
          alley: def.alley,
          kind: def.kind,
          x: def.x,
          y: def.y,
          clearDur: def.clearDur,
          warnDur: def.warnDur,
          activeDur: def.activeDur,
          period,
          phaseOffset: ratio * period,
          phase: 'clear',
          phaseProgress: 0,
          timeToNext: def.clearDur,
          cooldown: 0,
        };
        const computed = computeObstacleState(obs, 0);
        obs.phase = computed.phase;
        obs.phaseProgress = computed.phaseProgress;
        obs.timeToNext = computed.timeToNext;
        return obs;
      });

      const deliveries = DELIVERY_DEFINITIONS.map((def) => ({
        parcelNumber: def.parcelNumber,
        id: def.id,
        name: def.name,
        shortLabel: def.shortLabel,
        x: def.x,
        y: def.y,
        color: def.color,
        roofColor: def.roofColor,
        delivered: false,
      }));

      // Deterministic decorative lit windows for town ambiance
      const litWindows = [];
      for (let i = 0; i < 64; i++) {
        litWindows.push(rng() > 0.42);
      }

      const fresh = {
        seed: safeSeed,
        phase: startImmediately ? 'playing' : 'ready',
        elapsedTime: 0,
        visualTime: 0,
        timeRemaining: ROUND_DURATION,
        parcelsDelivered: 0,
        totalParcels: deliveries.length,
        carryingParcel: 1,
        activeTargetId: deliveries[0].id,
        obstacleHits: 0,
        safeTilesTraversed: 0,
        shortcutTilesTraversed: 0,
        lastTileKey: `${DEPOT.x},${DEPOT.y}`,
        player: {
          x: DEPOT.x,
          y: DEPOT.y,
          facing: 'right',
          angle: 0,
          moving: false,
          speedRatio: 1,
          delayTimer: 0,
          stepCycle: 0,
          trailAccum: 0,
        },
        deliveries,
        obstacles,
        effects: {
          shakeTimer: 0,
          shakeMagnitude: 0,
          particles: [],
          rings: [],
          floatingTexts: [],
        },
        litWindows,
        lastEvent: {
          type: 'pickup',
          message: 'Parcel 1 loaded at Post Depot. Deliver to Lantern Bakery.',
          timestamp: 0,
        },
      };

      // Initial crisp visual pulse on depot load
      addRing(fresh, DEPOT.x, DEPOT.y, deliveries[0].color, 1.3);
      addFloatingText(fresh, DEPOT.x, DEPOT.y - 0.6, 'PARCEL 1/3', deliveries[0].color);

      return fresh;
    }

    function addRing(st, x, y, color, maxRadius) {
      st.effects.rings.push({
        x,
        y,
        color,
        radius: 0.2,
        maxRadius: maxRadius || 1.6,
        life: 0,
        duration: 0.55,
      });
    }

    function addFloatingText(st, x, y, text, color) {
      st.effects.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 0,
        duration: 1.15,
      });
    }

    function addParticles(st, x, y, color, count, speedScale) {
      const spd = speedScale || 1;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.5;
        const v = (0.9 + rng() * 1.9) * spd;
        st.effects.particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          size: 2.2 + rng() * 2.8,
          color,
          life: 0,
          duration: 0.35 + rng() * 0.35,
        });
      }
    }

    function updateEffects(st, dt) {
      if (st.effects.shakeTimer > 0) {
        st.effects.shakeTimer = Math.max(0, st.effects.shakeTimer - dt);
      }

      for (let i = st.effects.particles.length - 1; i >= 0; i--) {
        const p = st.effects.particles[i];
        p.life += dt;
        if (p.life >= p.duration) {
          st.effects.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
      }

      for (let i = st.effects.rings.length - 1; i >= 0; i--) {
        const r = st.effects.rings[i];
        r.life += dt;
        if (r.life >= r.duration) {
          st.effects.rings.splice(i, 1);
          continue;
        }
        const t = r.life / r.duration;
        r.radius = 0.2 + (r.maxRadius - 0.2) * (1 - Math.pow(1 - t, 3));
      }

      for (let i = st.effects.floatingTexts.length - 1; i >= 0; i--) {
        const ft = st.effects.floatingTexts[i];
        ft.life += dt;
        if (ft.life >= ft.duration) {
          st.effects.floatingTexts.splice(i, 1);
          continue;
        }
        ft.y -= 0.72 * dt;
      }
    }

    function movePlayer(st, dir, dt) {
      const p = st.player;
      const vec = dirToVector(dir);
      if (vec.dx === 0 && vec.dy === 0) {
        p.moving = false;
        return;
      }

      let speedMult = 1;
      if (p.delayTimer > 0) {
        const elapsedDelay = DELAY_DURATION - p.delayTimer;
        speedMult = elapsedDelay < DELAY_JOLT_DURATION ? DELAY_JOLT_MULT : DELAY_RECOVER_MULT;
      }
      p.speedRatio = speedMult;
      const dist = BASE_SPEED * speedMult * dt;

      const startX = p.x;
      const startY = p.y;
      const nearCol = Math.round(p.x);
      const nearRow = Math.round(p.y);

      if (vec.dx !== 0) {
        // Horizontal movement with generous corner assist toward nearest walkable row
        const offsetY = nearRow - p.y;
        const canTurnRow = isWalkable(nearCol, nearRow) && isWalkable(nearCol + vec.dx, nearRow);
        const alignedEnough = Math.abs(offsetY) <= CORNER_ASSIST_WINDOW;

        if (canTurnRow && alignedEnough) {
          if (Math.abs(offsetY) > 0.001) {
            const alignStep = Math.min(Math.abs(offsetY), dist * 1.35);
            p.y += Math.sign(offsetY) * alignStep;
            const remDist = Math.max(0, dist - alignStep * 0.65);
            if (Math.abs(nearRow - p.y) < 0.08) {
              p.y = nearRow;
              p.x += vec.dx * remDist;
            }
          } else {
            p.y = nearRow;
            p.x += vec.dx * dist;
          }
        } else if (Math.abs(offsetY) < 0.08 && isWalkable(nearCol, nearRow)) {
          // Move only up to center of current tile if next tile is blocked
          const targetX = nearCol;
          if ((vec.dx > 0 && p.x < targetX) || (vec.dx < 0 && p.x > targetX)) {
            const stepToCenter = Math.min(Math.abs(targetX - p.x), dist);
            p.x += vec.dx * stepToCenter;
          }
        }
      } else if (vec.dy !== 0) {
        // Vertical movement with generous corner assist toward nearest walkable column
        const offsetX = nearCol - p.x;
        const canTurnCol = isWalkable(nearCol, nearRow) && isWalkable(nearCol, nearRow + vec.dy);
        const alignedEnough = Math.abs(offsetX) <= CORNER_ASSIST_WINDOW;

        if (canTurnCol && alignedEnough) {
          if (Math.abs(offsetX) > 0.001) {
            const alignStep = Math.min(Math.abs(offsetX), dist * 1.35);
            p.x += Math.sign(offsetX) * alignStep;
            const remDist = Math.max(0, dist - alignStep * 0.65);
            if (Math.abs(nearCol - p.x) < 0.08) {
              p.x = nearCol;
              p.y += vec.dy * remDist;
            }
          } else {
            p.x = nearCol;
            p.y += vec.dy * dist;
          }
        } else if (Math.abs(offsetX) < 0.08 && isWalkable(nearCol, nearRow)) {
          const targetY = nearRow;
          if ((vec.dy > 0 && p.y < targetY) || (vec.dy < 0 && p.y > targetY)) {
            const stepToCenter = Math.min(Math.abs(targetY - p.y), dist);
            p.y += vec.dy * stepToCenter;
          }
        }
      }

      // Clamp against walls if we stepped across a center into an unwalkable tile
      const postCol = Math.round(p.x);
      const postRow = Math.round(p.y);
      if (vec.dx > 0 && !isWalkable(postCol + 1, postRow) && p.x > postCol) {
        p.x = postCol;
      } else if (vec.dx < 0 && !isWalkable(postCol - 1, postRow) && p.x < postCol) {
        p.x = postCol;
      }
      if (vec.dy > 0 && !isWalkable(postCol, postRow + 1) && p.y > postRow) {
        p.y = postRow;
      } else if (vec.dy < 0 && !isWalkable(postCol, postRow - 1) && p.y < postRow) {
        p.y = postRow;
      }

      const movedDist = Math.hypot(p.x - startX, p.y - startY);
      p.moving = movedDist > 0.0005;
      if (p.moving) {
        p.facing = dir;
        p.angle = Math.atan2(p.y - startY, p.x - startX);
        p.stepCycle += movedDist * 4.5;
        p.trailAccum += movedDist;
        if (p.trailAccum >= 0.42 && p.delayTimer <= 0) {
          p.trailAccum = 0;
          st.effects.particles.push({
            x: p.x - Math.cos(p.angle) * 0.25,
            y: p.y - Math.sin(p.angle) * 0.25,
            vx: (rng() - 0.5) * 0.25,
            vy: (rng() - 0.5) * 0.25,
            size: 2.1,
            color: 'rgba(148, 163, 184, 0.55)',
            life: 0,
            duration: 0.26,
          });
        }
      }

      // Track tile transitions for route telemetry
      const curCol = Math.round(p.x);
      const curRow = Math.round(p.y);
      const tileKey = `${curCol},${curRow}`;
      if (tileKey !== st.lastTileKey) {
        st.lastTileKey = tileKey;
        const tType = getTileType(curCol, curRow);
        if (tType === 'safe' || tType === 'bridge') {
          st.safeTilesTraversed += 1;
        } else if (tType === 'shortcut') {
          st.shortcutTilesTraversed += 1;
        }
      }
    }

    function tryMoveWithPriority(st, activeDirs, dt) {
      if (!activeDirs || activeDirs.length === 0) {
        st.player.moving = false;
        return;
      }
      // Try most recently pressed direction first; fall back to previous held direction if blocked
      const beforeX = st.player.x;
      const beforeY = st.player.y;
      for (let i = activeDirs.length - 1; i >= 0; i--) {
        movePlayer(st, activeDirs[i], dt);
        if (Math.hypot(st.player.x - beforeX, st.player.y - beforeY) > 0.0005) {
          return;
        }
      }
      // Even if blocked, face the latest requested direction for responsiveness
      const latest = activeDirs[activeDirs.length - 1];
      const vec = dirToVector(latest);
      if (vec.angle !== null) {
        st.player.facing = latest;
        st.player.angle = vec.angle;
      }
      st.player.moving = false;
    }

    function updateObstacles(st, dt, simTime) {
      for (let i = 0; i < st.obstacles.length; i++) {
        const obs = st.obstacles[i];
        if (obs.cooldown > 0) {
          obs.cooldown = Math.max(0, obs.cooldown - dt);
        }
        const computed = computeObstacleState(obs, simTime);
        obs.phase = computed.phase;
        obs.phaseProgress = computed.phaseProgress;
        obs.timeToNext = computed.timeToNext;
      }
    }

    function checkObstacleCollisions(st) {
      const p = st.player;
      for (let i = 0; i < st.obstacles.length; i++) {
        const obs = st.obstacles[i];
        if (obs.phase !== 'active' || obs.cooldown > 0) continue;
        const d = Math.hypot(p.x - obs.x, p.y - obs.y);
        if (d < OBSTACLE_HIT_RADIUS) {
          p.delayTimer = DELAY_DURATION;
          p.speedRatio = DELAY_JOLT_MULT;
          obs.cooldown = OBSTACLE_COOLDOWN;
          st.obstacleHits += 1;
          st.effects.shakeTimer = 0.22;
          st.effects.shakeMagnitude = 4.5;
          const burstColor = obs.kind === 'steam' ? '#e2e8f0' : '#fb7185';
          addParticles(st, obs.x, obs.y, burstColor, 12, 1.15);
          addRing(st, obs.x, obs.y, '#f43f5e', 1.45);
          addFloatingText(st, p.x, p.y - 0.55, 'OBSTACLE DELAY!', '#fda4af');
          st.lastEvent = {
            type: 'obstacle_delay',
            obstacleId: obs.id,
            message:
              obs.kind === 'steam'
                ? 'Hit a steam vent! Brief slowdown.'
                : 'Clipped a crossing gate! Brief slowdown.',
            timestamp: st.elapsedTime,
          };
          break;
        }
      }
    }

    function checkObjectives(st) {
      const p = st.player;

      if (st.carryingParcel !== null) {
        const target = st.deliveries.find((d) => d.id === st.activeTargetId);
        if (target && !target.delivered) {
          const dist = Math.hypot(p.x - target.x, p.y - target.y);
          if (dist < INTERACT_RADIUS) {
            target.delivered = true;
            st.parcelsDelivered += 1;
            const deliveredNum = st.carryingParcel;
            st.carryingParcel = null;

            addParticles(st, target.x, target.y, '#34d399', 16, 1.3);
            addParticles(st, target.x, target.y, target.color, 10, 1.0);
            addRing(st, target.x, target.y, '#34d399', 1.9);
            addFloatingText(
              st,
              target.x - 0.3,
              target.y - 0.65,
              `DELIVERED ${st.parcelsDelivered}/${st.totalParcels}!`,
              '#34d399'
            );

            if (st.parcelsDelivered >= st.totalParcels) {
              st.phase = 'won';
              st.activeTargetId = null;
              st.lastEvent = {
                type: 'win',
                message: `All 3 parcels delivered with ${st.timeRemaining.toFixed(1)}s left!`,
                timestamp: st.elapsedTime,
              };
            } else {
              st.activeTargetId = DEPOT.id;
              st.lastEvent = {
                type: 'delivery',
                parcelNumber: deliveredNum,
                targetId: target.id,
                message: `Delivered Parcel ${deliveredNum} to ${target.name}! Return to Post Depot for Parcel ${
                  st.parcelsDelivered + 1
                }.`,
                timestamp: st.elapsedTime,
              };
            }
          }
        }
      } else if (st.parcelsDelivered < st.totalParcels) {
        const distDepot = Math.hypot(p.x - DEPOT.x, p.y - DEPOT.y);
        if (distDepot < INTERACT_RADIUS) {
          const nextIndex = st.parcelsDelivered;
          const nextTarget = st.deliveries[nextIndex];
          st.carryingParcel = nextTarget.parcelNumber;
          st.activeTargetId = nextTarget.id;

          addParticles(st, DEPOT.x, DEPOT.y, nextTarget.color, 14, 1.15);
          addRing(st, DEPOT.x, DEPOT.y, nextTarget.color, 1.75);
          addFloatingText(
            st,
            DEPOT.x + 0.35,
            DEPOT.y - 0.65,
            `+ PARCEL ${nextTarget.parcelNumber}/3`,
            nextTarget.color
          );
          st.lastEvent = {
            type: 'pickup',
            parcelNumber: nextTarget.parcelNumber,
            targetId: nextTarget.id,
            message: `Picked up Parcel ${nextTarget.parcelNumber}. Deliver to ${nextTarget.name}!`,
            timestamp: st.elapsedTime,
          };
        }
      }
    }

    function step(dtSeconds, inputDirs) {
      const dt = Math.max(0, Number(dtSeconds) || 0);
      if (dt === 0) return state;

      state.visualTime += dt;
      updateEffects(state, dt);

      if (state.phase === 'ready') {
        // Keep obstacles visibly cycling behind the start overlay so player can read the town
        updateObstacles(state, dt, state.visualTime);
        return state;
      }

      if (state.phase !== 'playing') {
        return state;
      }

      state.elapsedTime += dt;
      state.timeRemaining = Math.max(0, ROUND_DURATION - state.elapsedTime);

      if (state.player.delayTimer > 0) {
        state.player.delayTimer = Math.max(0, state.player.delayTimer - dt);
        if (state.player.delayTimer === 0) {
          state.player.speedRatio = 1;
        }
      }

      updateObstacles(state, dt, state.elapsedTime);

      const dirs = Array.isArray(inputDirs)
        ? inputDirs
        : typeof inputDirs === 'string' && inputDirs
        ? [inputDirs]
        : [];
      tryMoveWithPriority(state, dirs, dt);

      checkObstacleCollisions(state);
      checkObjectives(state);

      if (state.phase === 'playing' && state.timeRemaining <= 0) {
        state.timeRemaining = 0;
        state.phase = 'lost';
        state.player.moving = false;
        state.lastEvent = {
          type: 'loss',
          message: `Time is up! Delivered ${state.parcelsDelivered} of ${state.totalParcels} parcels.`,
          timestamp: state.elapsedTime,
        };
      }

      return state;
    }

    function start() {
      if (state.phase === 'ready') {
        state.phase = 'playing';
        // Reset obstacle clock cleanly to match seeded start at elapsedTime=0
        state.elapsedTime = 0;
        state.timeRemaining = ROUND_DURATION;
        updateObstacles(state, 0, 0);
        addRing(state, DEPOT.x, DEPOT.y, state.deliveries[0].color, 1.5);
      }
      return getReadOnlyState();
    }

    function reset(seed, options) {
      const opts = options || {};
      const autoStart = opts.autoStart !== undefined ? Boolean(opts.autoStart) : true;
      const nextSeed = seed !== undefined ? seed : state ? state.seed : DEFAULT_SEED;
      state = createInitialState(nextSeed, autoStart);
      return getReadOnlyState();
    }

    function getReadOnlyState() {
      const totalRouteTiles = state.safeTilesTraversed + state.shortcutTilesTraversed;
      const shortcutShare =
        totalRouteTiles > 0 ? Math.round((state.shortcutTilesTraversed / totalRouteTiles) * 100) : 0;

      const snapshot = {
        seed: state.seed,
        phase: state.phase,
        elapsedTime: Number(state.elapsedTime.toFixed(4)),
        timeRemaining: Number(state.timeRemaining.toFixed(4)),
        roundDuration: ROUND_DURATION,
        parcelsDelivered: state.parcelsDelivered,
        totalParcels: state.totalParcels,
        carryingParcel: state.carryingParcel,
        activeTargetId: state.activeTargetId,
        obstacleHits: state.obstacleHits,
        safeTilesTraversed: state.safeTilesTraversed,
        shortcutTilesTraversed: state.shortcutTilesTraversed,
        shortcutSharePercent: shortcutShare,
        alleySignals: {
          west: getAlleySignal(state.obstacles, 'west'),
          east: getAlleySignal(state.obstacles, 'east'),
        },
        player: {
          x: Number(state.player.x.toFixed(4)),
          y: Number(state.player.y.toFixed(4)),
          facing: state.player.facing,
          moving: state.player.moving,
          delayed: state.player.delayTimer > 0,
          delayTimer: Number(state.player.delayTimer.toFixed(4)),
          speedRatio: Number(state.player.speedRatio.toFixed(4)),
        },
        deliveries: state.deliveries.map((d) => ({
          parcelNumber: d.parcelNumber,
          id: d.id,
          name: d.name,
          x: d.x,
          y: d.y,
          delivered: d.delivered,
        })),
        obstacles: state.obstacles.map((o) => ({
          id: o.id,
          alley: o.alley,
          kind: o.kind,
          x: o.x,
          y: o.y,
          phase: o.phase,
          phaseProgress: Number(o.phaseProgress.toFixed(4)),
          timeToNext: Number(o.timeToNext.toFixed(4)),
          cooldown: Number(o.cooldown.toFixed(4)),
        })),
        lastEvent: state.lastEvent ? { ...state.lastEvent } : null,
      };
      return deepFreeze(snapshot);
    }

    state = createInitialState(initialSeed, false);

    return {
      step,
      start,
      reset,
      getReadOnlyState,
      getInternalState: () => state,
    };
  }

  // ==================== CANVAS 2D RENDERER ====================

  function createRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function configureDpr() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== CANVAS_WIDTH * dpr || canvas.height !== CANVAS_HEIGHT * dpr) {
        canvas.width = CANVAS_WIDTH * dpr;
        canvas.height = CANVAS_HEIGHT * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function tileCenter(col, row) {
      return {
        cx: (col + 0.5) * TILE_SIZE,
        cy: (row + 0.5) * TILE_SIZE,
      };
    }

    function drawRoundedRect(x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }

    function drawTownBackdrop(st) {
      // Deep midnight base
      ctx.fillStyle = '#0d1423';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle grass/park courtyards inside the four town quadrants
      const quadrants = [
        { x: 3, y: 3, w: 7, h: 4 },
        { x: 3, y: 8, w: 7, h: 4 },
        { x: 13, y: 3, w: 7, h: 4 },
        { x: 13, y: 8, w: 7, h: 4 },
      ];
      for (let i = 0; i < quadrants.length; i++) {
        const q = quadrants[i];
        ctx.fillStyle = '#111b2e';
        drawRoundedRect(
          q.x * TILE_SIZE + 4,
          q.y * TILE_SIZE + 4,
          q.w * TILE_SIZE - 8,
          q.h * TILE_SIZE - 8,
          8
        );
        ctx.fill();
      }

      // Midnight Canal running vertically along x = 11
      const canalX = 11 * TILE_SIZE;
      const canalGrad = ctx.createLinearGradient(canalX, 0, canalX + TILE_SIZE, 0);
      canalGrad.addColorStop(0, '#0a192f');
      canalGrad.addColorStop(0.5, '#122c4f');
      canalGrad.addColorStop(1, '#0a192f');
      ctx.fillStyle = canalGrad;
      ctx.fillRect(canalX + 2, 0, TILE_SIZE - 4, CANVAS_HEIGHT);

      // Canal stone embankments
      ctx.fillStyle = '#25354f';
      ctx.fillRect(canalX, 0, 3, CANVAS_HEIGHT);
      ctx.fillRect(canalX + TILE_SIZE - 3, 0, 3, CANVAS_HEIGHT);

      // Gentle animated canal shimmer
      const t = st.visualTime;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
      ctx.lineWidth = 1.4;
      for (let row = 0; row < ROWS; row++) {
        if (row === 7) continue;
        const wy = row * TILE_SIZE + ((t * 14 + row * 19) % TILE_SIZE);
        ctx.beginPath();
        ctx.moveTo(canalX + 9, wy);
        ctx.lineTo(canalX + TILE_SIZE - 9, wy);
        ctx.stroke();
      }

      // Town Building Blocks inside quadrants + outer edges
      const blocks = [
        // West Upper quadrant
        { x: 3.25, y: 3.2, w: 2.8, h: 1.5, roof: '#1e2c45', ridge: '#2b3d5e' },
        { x: 6.55, y: 3.2, w: 3.1, h: 1.5, roof: '#212d42', ridge: '#314261' },
        { x: 3.25, y: 5.05, w: 1.9, h: 1.55, roof: '#252f47', ridge: '#354566' },
        { x: 5.55, y: 5.05, w: 2.0, h: 1.55, roof: '#1b2840', ridge: '#2a3c5c' },
        { x: 7.9, y: 5.05, w: 1.8, h: 1.55, roof: '#24314a', ridge: '#334668' },
        // West Lower quadrant
        { x: 3.25, y: 8.35, w: 2.3, h: 1.6, roof: '#232e46', ridge: '#344465' },
        { x: 5.95, y: 8.35, w: 3.7, h: 1.6, roof: '#1c2a42', ridge: '#2b3e5e' },
        { x: 3.25, y: 10.25, w: 3.1, h: 1.45, roof: '#1f2b44', ridge: '#2d3f61' },
        { x: 6.8, y: 10.25, w: 2.85, h: 1.45, roof: '#26324b', ridge: '#37486a' },
        // East Upper quadrant
        { x: 13.25, y: 3.2, w: 3.0, h: 1.5, roof: '#202d45', ridge: '#2e4061' },
        { x: 16.65, y: 3.2, w: 3.0, h: 1.5, roof: '#253149', ridge: '#364769' },
        { x: 13.25, y: 5.05, w: 1.9, h: 1.55, roof: '#1c2942', ridge: '#2a3d5f' },
        { x: 15.55, y: 5.05, w: 2.0, h: 1.55, roof: '#243048', ridge: '#354668' },
        { x: 17.9, y: 5.05, w: 1.8, h: 1.55, roof: '#1d2b44', ridge: '#2b3f60' },
        // East Lower quadrant
        { x: 13.25, y: 8.35, w: 3.6, h: 1.6, roof: '#1e2c44', ridge: '#2d4061' },
        { x: 17.25, y: 8.35, w: 2.4, h: 1.6, roof: '#24314a', ridge: '#35476a' },
        { x: 13.25, y: 10.25, w: 2.8, h: 1.45, roof: '#25324b', ridge: '#37496c' },
        { x: 16.45, y: 10.25, w: 3.2, h: 1.45, roof: '#1c2a42', ridge: '#2a3d5e' },
        // Outer perimeter cozy town edges
        { x: 2.2, y: 0.35, w: 3.5, h: 1.15, roof: '#18243a', ridge: '#243554' },
        { x: 6.2, y: 0.35, w: 3.8, h: 1.15, roof: '#1d2a42', ridge: '#2a3d5e' },
        { x: 12.2, y: 0.35, w: 3.8, h: 1.15, roof: '#1c2840', ridge: '#283959' },
        { x: 16.5, y: 0.35, w: 3.5, h: 1.15, roof: '#18243a', ridge: '#243554' },
        { x: 2.2, y: 13.45, w: 3.6, h: 1.15, roof: '#18243a', ridge: '#243554' },
        { x: 6.3, y: 13.45, w: 3.7, h: 1.15, roof: '#1d2a42', ridge: '#2a3d5e' },
        { x: 12.2, y: 13.45, w: 3.7, h: 1.15, roof: '#1c2840', ridge: '#283959' },
        { x: 16.4, y: 13.45, w: 3.6, h: 1.15, roof: '#18243a', ridge: '#243554' },
      ];

      let winIdx = 0;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const bx = b.x * TILE_SIZE;
        const by = b.y * TILE_SIZE;
        const bw = b.w * TILE_SIZE;
        const bh = b.h * TILE_SIZE;

        // Soft drop shadow
        ctx.fillStyle = 'rgba(4, 7, 14, 0.55)';
        drawRoundedRect(bx + 3, by + 4, bw, bh, 5);
        ctx.fill();

        // Roof body
        ctx.fillStyle = b.roof;
        drawRoundedRect(bx, by, bw, bh, 5);
        ctx.fill();

        // Roof ridge highlight
        ctx.strokeStyle = b.ridge;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx + 7, by + bh / 2);
        ctx.lineTo(bx + bw - 7, by + bh / 2);
        ctx.stroke();

        // Tiny glowing skylight windows
        const cols = Math.max(1, Math.floor(b.w));
        for (let c = 0; c < cols; c++) {
          const isLit = st.litWindows[winIdx % st.litWindows.length];
          winIdx++;
          const wx = bx + 9 + c * ((bw - 18) / Math.max(1, cols));
          const wy = by + bh - 10;
          ctx.fillStyle = isLit ? 'rgba(251, 191, 36, 0.62)' : 'rgba(148, 163, 184, 0.14)';
          ctx.fillRect(wx, wy, 7, 4);
        }
      }

      // Small dark-teal night trees along outer corners for small-town warmth
      const trees = [
        [0.8, 2.3], [0.8, 4.3], [0.8, 9.8], [0.8, 11.8],
        [21.6, 2.3], [21.6, 12.1], [5.8, 4.1], [16.1, 4.1], [5.5, 9.5], [16.9, 9.5],
      ];
      for (let i = 0; i < trees.length; i++) {
        const tx = trees[i][0] * TILE_SIZE;
        const ty = trees[i][1] * TILE_SIZE;
        ctx.fillStyle = '#0f2930';
        ctx.beginPath();
        ctx.arc(tx, ty, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#173d44';
        ctx.beginPath();
        ctx.arc(tx - 2, ty - 2, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawRoads(st) {
      // Pass 1: Draw road tiles
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const type = MAP_GRID[y][x];
          if (type === 'building') continue;

          const px = x * TILE_SIZE;
          const py = y * TILE_SIZE;

          if (type === 'safe') {
            ctx.fillStyle = '#25324a';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          } else if (type === 'bridge') {
            ctx.fillStyle = '#33415c';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            // Stone bridge parapets
            ctx.fillStyle = '#64748b';
            ctx.fillRect(px, py, TILE_SIZE, 4);
            ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
            // Bridge lantern glow
            ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
            ctx.beginPath();
            ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, TILE_SIZE * 0.55, 0, Math.PI * 2);
            ctx.fill();
          } else if (type === 'shortcut') {
            // Narrower twilight cobblestone alley
            ctx.fillStyle = '#141d30';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#1d2942';
            ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 8);
            // Subtle cobble lines
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px + 4, py + 12);
            ctx.lineTo(px + TILE_SIZE - 4, py + 12);
            ctx.moveTo(px + 8, py + 22);
            ctx.lineTo(px + TILE_SIZE - 6, py + 22);
            ctx.stroke();
          } else if (type === 'depot' || type === 'delivery') {
            ctx.fillStyle = '#243149';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }
        }
      }

      // Pass 2: Road lane dashes on Safe Boulevards
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.2)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 7]);
      const safeSegments = [
        // West outer loop
        [2.5, 2.5, 10.5, 2.5],
        [2.5, 12.5, 10.5, 12.5],
        [2.5, 2.5, 2.5, 12.5],
        [10.5, 2.5, 10.5, 12.5],
        // East outer loop
        [12.5, 2.5, 20.5, 2.5],
        [12.5, 12.5, 20.5, 12.5],
        [12.5, 2.5, 12.5, 12.5],
        [20.5, 2.5, 20.5, 12.5],
      ];
      for (let i = 0; i < safeSegments.length; i++) {
        const s = safeSegments[i];
        ctx.beginPath();
        ctx.moveTo(s[0] * TILE_SIZE, s[1] * TILE_SIZE);
        ctx.lineTo(s[2] * TILE_SIZE, s[3] * TILE_SIZE);
        ctx.stroke();
      }
      ctx.restore();

      // Warm amber streetlamp pools along the Safe Boulevards (visual cue: SAFE & WELL-LIT)
      const lamps = [
        [3.5, 2], [6.5, 2], [9.5, 2],
        [13.5, 2], [16.5, 2], [19.5, 2],
        [3.5, 13], [6.5, 13], [9.5, 13],
        [13.5, 13], [16.5, 13], [19.5, 13],
        [2, 4.5], [2, 10.5], [20.9, 4.5], [20.9, 10.5],
      ];
      for (let i = 0; i < lamps.length; i++) {
        const lx = lamps[i][0] * TILE_SIZE;
        const ly = lamps[i][1] * TILE_SIZE;
        const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clean road labels directly on the map for instant legibility
      ctx.save();
      ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Safe Boulevard labels
      ctx.fillStyle = 'rgba(253, 230, 138, 0.72)';
      ctx.fillText('SAFE BLVD', 6.5 * TILE_SIZE, 2.5 * TILE_SIZE);
      ctx.fillText('SAFE BLVD', 16.5 * TILE_SIZE, 2.5 * TILE_SIZE);
      ctx.fillText('SAFE BLVD', 6.5 * TILE_SIZE, 12.5 * TILE_SIZE);
      ctx.fillText('SAFE BLVD', 16.5 * TILE_SIZE, 12.5 * TILE_SIZE);

      // Shortcut Alley labels
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.fillText('WEST SHORTCUT', 6.5 * TILE_SIZE, 6.76 * TILE_SIZE);
      ctx.fillText('EAST SHORTCUT', 16.5 * TILE_SIZE, 6.76 * TILE_SIZE);

      // Canal Bridge label
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.fillText('BRIDGE', 11.5 * TILE_SIZE, 8.2 * TILE_SIZE);
      ctx.restore();

      // Decision-point junction diamonds + live alley entry signals
      const westSig = getAlleySignal(st.obstacles, 'west');
      const eastSig = getAlleySignal(st.obstacles, 'east');

      for (let i = 0; i < DECISION_POINTS.length; i++) {
        const dp = DECISION_POINTS[i];
        const { cx, cy } = tileCenter(dp.x, dp.y);
        const sig = dp.alley === 'west' ? westSig : eastSig;
        const sigColor =
          sig === 'active' ? '#f43f5e' : sig === 'warning' ? '#fbbf24' : '#34d399';

        // Painted decision diamond on road
        ctx.save();
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 9);
        ctx.lineTo(cx + 9, cy);
        ctx.lineTo(cx, cy + 9);
        ctx.lineTo(cx - 9, cy);
        ctx.closePath();
        ctx.stroke();

        // Entry signal beacon positioned at mouth of shortcut alley
        const bx = cx + dp.dirToAlley * (TILE_SIZE * 0.62);
        const by = cy - TILE_SIZE * 0.48;

        const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 14);
        glow.addColorStop(0, sigColor);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = sig === 'warning' ? 0.5 + 0.4 * Math.sin(st.visualTime * 12) : 0.65;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = sigColor;
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawObstacles(st) {
      const t = st.visualTime;
      for (let i = 0; i < st.obstacles.length; i++) {
        const obs = st.obstacles[i];
        const { cx, cy } = tileCenter(obs.x, obs.y);
        const color =
          obs.phase === 'active'
            ? '#f43f5e'
            : obs.phase === 'warning'
            ? '#fbbf24'
            : '#34d399';

        ctx.save();

        // Hazard zone tile tint
        if (obs.phase === 'active') {
          ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
          ctx.fillRect(obs.x * TILE_SIZE + 1, obs.y * TILE_SIZE + 4, TILE_SIZE - 2, TILE_SIZE - 8);
        } else if (obs.phase === 'warning') {
          const pulse = 0.14 + 0.14 * Math.sin(t * 14);
          ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(3)})`;
          ctx.fillRect(obs.x * TILE_SIZE + 1, obs.y * TILE_SIZE + 4, TILE_SIZE - 2, TILE_SIZE - 8);
        }

        if (obs.kind === 'barrier') {
          // Crossing gate housing at top edge of alley
          ctx.fillStyle = '#334155';
          drawRoundedRect(cx - 6, cy - 16, 12, 7, 2);
          ctx.fill();

          if (obs.phase === 'active') {
            // Lowered red-and-ivory striped barrier arm across the lane
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(cx - 3.5, cy - 11, 7, 23);
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(cx - 3.5, cy - 9, 7, 5);
            ctx.fillRect(cx - 3.5, cy + 1, 7, 5);
            // Flashing red tip lamp
            ctx.fillStyle = '#fda4af';
            ctx.beginPath();
            ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (obs.phase === 'warning') {
            // Partially lowering / twitching amber barrier arm
            const swing = Math.sin(t * 16) * 0.12 + 0.35;
            ctx.save();
            ctx.translate(cx, cy - 11);
            ctx.rotate(-Math.PI / 2 + swing * Math.PI * 0.5);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(-2.5, 0, 5, 17);
            ctx.restore();
          } else {
            // Raised clear arm tucked cleanly to side
            ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
            ctx.fillRect(cx + 3, cy - 14, 10, 3);
          }
        } else {
          // Steam Grate in road center
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = obs.phase === 'active' ? '#f43f5e' : '#475569';
          ctx.lineWidth = 1.4;
          drawRoundedRect(cx - 10, cy - 8, 20, 16, 3);
          ctx.fill();
          ctx.stroke();

          // Grate slats
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          for (let s = -6; s <= 6; s += 4) {
            ctx.beginPath();
            ctx.moveTo(cx + s, cy - 6);
            ctx.lineTo(cx + s, cy + 6);
            ctx.stroke();
          }

          if (obs.phase === 'active') {
            // Billowing active steam plumes
            for (let k = 0; k < 4; k++) {
              const offset = ((t * 2.2 + k * 0.25) % 1);
              const puffR = 5 + offset * 7;
              const puffY = cy + 3 - offset * 14;
              const puffX = cx + Math.sin(t * 6 + k * 2) * 4;
              ctx.fillStyle = `rgba(241, 245, 249, ${(0.72 * (1 - offset)).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (obs.phase === 'warning') {
            // Pre-warning amber hiss wisps
            const wispR = 3 + ((t * 4) % 1) * 4;
            ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
            ctx.beginPath();
            ctx.arc(cx, cy - 3, wispR, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp radial countdown clock below every obstacle so timing is 100% legible before committing
        const clockY = cy + 21;
        ctx.fillStyle = 'rgba(11, 16, 27, 0.9)';
        ctx.beginPath();
        ctx.arc(cx, clockY, 8.5, 0, Math.PI * 2);
        ctx.fill();

        // Remaining arc (empties clockwise)
        const remainingFrac = Math.max(0, 1 - obs.phaseProgress);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, clockY, 6.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(
          cx,
          clockY,
          6.2,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * remainingFrac
        );
        ctx.stroke();

        // Center dot
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, clockY, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    function drawLandmarks(st) {
      const t = st.visualTime;

      // 1. Post Depot (West)
      {
        const { cx, cy } = tileCenter(DEPOT.x, DEPOT.y);
        const isDepotActive = st.activeTargetId === DEPOT.id;

        ctx.save();
        if (isDepotActive) {
          const pulse = 1 + 0.16 * Math.sin(t * 7);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx, cy, 17 * pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Depot structure left of pad
        ctx.fillStyle = '#92400e';
        drawRoundedRect(cx - 28, cy - 19, 20, 38, 4);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(cx - 11, cy - 15, 4, 30);

        // Loading bay pad
        ctx.fillStyle = isDepotActive ? 'rgba(251, 191, 36, 0.28)' : 'rgba(251, 191, 36, 0.12)';
        ctx.strokeStyle = isDepotActive ? '#fbbf24' : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.8;
        drawRoundedRect(cx - 13, cy - 13, 26, 26, 6);
        ctx.fill();
        ctx.stroke();

        // Label
        ctx.font = '800 9px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fef3c7';
        ctx.fillText('DEPOT', cx, cy + 25);

        if (isDepotActive) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillText('PICKUP', cx, cy - 24);
        }
        ctx.restore();
      }

      // 2. Three Delivery Destinations (East)
      for (let i = 0; i < st.deliveries.length; i++) {
        const d = st.deliveries[i];
        const { cx, cy } = tileCenter(d.x, d.y);
        const isActive = st.activeTargetId === d.id;

        ctx.save();

        // Active pulsing beacon ring
        if (isActive) {
          const pulse = 1 + 0.18 * Math.sin(t * 7.5);
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 17 * pulse, 0, Math.PI * 2);
          ctx.stroke();

          const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 28);
          glow.addColorStop(0, d.color);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Building roof beside pad (to the right edge)
        ctx.fillStyle = d.delivered ? '#166534' : d.roofColor;
        drawRoundedRect(cx + 9, cy - 16, 20, 32, 4);
        ctx.fill();
        ctx.fillStyle = d.delivered ? '#4ade80' : d.color;
        ctx.fillRect(cx + 8, cy - 11, 3, 22);

        // Delivery pad
        ctx.fillStyle = d.delivered
          ? 'rgba(52, 211, 153, 0.25)'
          : isActive
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(148, 163, 184, 0.1)';
        ctx.strokeStyle = d.delivered ? '#34d399' : isActive ? d.color : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = isActive ? 2.2 : 1.5;
        drawRoundedRect(cx - 12, cy - 12, 24, 24, 6);
        ctx.fill();
        ctx.stroke();

        // Number badge or Checkmark
        ctx.font = '800 12px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (d.delivered) {
          ctx.fillStyle = '#34d399';
          ctx.fillText('\u2713', cx, cy + 0.5);
        } else {
          ctx.fillStyle = isActive ? '#ffffff' : '#cbd5e1';
          ctx.fillText(d.shortLabel, cx, cy + 0.5);
        }

        // Subtle name label for active target
        if (isActive) {
          ctx.font = '700 9px ui-sans-serif, system-ui, sans-serif';
          ctx.fillStyle = d.color;
          ctx.fillText('DROP #' + d.parcelNumber, cx - 2, cy - 21);
        }

        ctx.restore();
      }
    }

    function drawCourier(st) {
      const p = st.player;
      const { cx, cy } = tileCenter(p.x, p.y);
      const isDelayed = p.delayTimer > 0;

      ctx.save();

      // Subtle compass chevron pointing toward active target so objective direction is always legible
      let targetPos = null;
      let targetColor = '#fbbf24';
      if (st.activeTargetId === DEPOT.id) {
        targetPos = DEPOT;
        targetColor = DEPOT.color;
      } else if (st.activeTargetId) {
        const dest = st.deliveries.find((d) => d.id === st.activeTargetId);
        if (dest) {
          targetPos = dest;
          targetColor = dest.color;
        }
      }

      if (targetPos && st.phase === 'playing') {
        const dx = targetPos.x - p.x;
        const dy = targetPos.y - p.y;
        if (Math.hypot(dx, dy) > 1.8) {
          const toAngle = Math.atan2(dy, dx);
          const gx = cx + Math.cos(toAngle) * 20;
          const gy = cy + Math.sin(toAngle) * 20;
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(toAngle);
          ctx.fillStyle = targetColor;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(5, 0);
          ctx.lineTo(-3, -3.5);
          ctx.lineTo(-1.2, 0);
          ctx.lineTo(-3, 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Warm headlight cone in facing direction
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.angle);

      const coneGrad = ctx.createRadialGradient(8, 0, 2, 34, 0, 46);
      coneGrad.addColorStop(0, 'rgba(254, 243, 199, 0.34)');
      coneGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(54, -22);
      ctx.lineTo(54, 22);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();

      // Slight wobble during obstacle delay
      const wobble = isDelayed && !prefersReducedMotion ? Math.sin(st.visualTime * 36) * 1.8 : 0;
      const bob = p.moving && !isDelayed ? Math.sin(p.stepCycle) * 1.1 : 0;
      ctx.translate(0, wobble + bob * 0.4);

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 12, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Scooter / Bike frame
      ctx.fillStyle = isDelayed ? '#fda4af' : '#e2e8f0';
      drawRoundedRect(-11, -5.5, 22, 11, 5);
      ctx.fill();

      // Rear parcel box when carrying
      if (st.carryingParcel !== null) {
        const parcelDef = st.deliveries[st.carryingParcel - 1];
        ctx.fillStyle = parcelDef ? parcelDef.color : '#fbbf24';
        drawRoundedRect(-11, -5.5, 9, 11, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(-10.5, -5, 8, 10);
      }

      // Rider helmet/hood (crisp ivory so every parcel color stands out)
      ctx.fillStyle = isDelayed ? '#f43f5e' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(2.5, 0, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Bright headlight tip & red tail light
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(10.5, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(-11, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Recovery progress bar beneath courier during obstacle delay
      if (isDelayed) {
        const frac = p.delayTimer / DELAY_DURATION;
        const barW = 28;
        const barH = 4;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(cx - barW / 2, cy + 14, barW, barH);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(cx - barW / 2, cy + 14, barW * frac, barH);
      }

      ctx.restore();
    }

    function drawEffects(st) {
      // Expanding feedback rings
      for (let i = 0; i < st.effects.rings.length; i++) {
        const r = st.effects.rings[i];
        const { cx, cy } = tileCenter(r.x, r.y);
        const alpha = Math.max(0, 1 - r.life / r.duration);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r.radius * TILE_SIZE, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (let i = 0; i < st.effects.particles.length; i++) {
        const pt = st.effects.particles[i];
        const { cx, cy } = tileCenter(pt.x, pt.y);
        const alpha = Math.max(0, 1 - pt.life / pt.duration);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(cx, cy, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Crisp world-space floating feedback labels
      ctx.save();
      ctx.font = '800 12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < st.effects.floatingTexts.length; i++) {
        const ft = st.effects.floatingTexts[i];
        const { cx, cy } = tileCenter(ft.x, ft.y);
        const alpha = Math.max(0, 1 - Math.pow(ft.life / ft.duration, 2));
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(11, 16, 27, 0.92)';
        ctx.strokeText(ft.text, cx, cy);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, cx, cy);
      }
      ctx.restore();
    }

    function render(st) {
      configureDpr();
      ctx.save();

      if (st.effects.shakeTimer > 0 && !prefersReducedMotion) {
        const mag = st.effects.shakeMagnitude * (st.effects.shakeTimer / 0.22);
        const sx = (Math.sin(st.visualTime * 90) * mag);
        const sy = (Math.cos(st.visualTime * 110) * mag * 0.7);
        ctx.translate(sx, sy);
      }

      drawTownBackdrop(st);
      drawRoads(st);
      drawObstacles(st);
      drawLandmarks(st);
      drawCourier(st);
      drawEffects(st);

      ctx.restore();
    }

    return { render };
  }

  // ==================== BROWSER BOOTSTRAP ====================

  function formatClock(seconds) {
    const clamped = Math.max(0, seconds);
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    const tenths = Math.floor((clamped * 10) % 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }

  function initBrowserApp() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;

    const engine = createGameEngine(DEFAULT_SEED);
    const renderer = createRenderer(canvas);

    const els = {
      parcelPips: Array.from(document.querySelectorAll('.parcel-pip')),
      parcelCount: document.getElementById('parcel-count'),
      objectivePill: document.getElementById('objective-pill'),
      objectiveDot: document.getElementById('objective-dot'),
      objectiveText: document.getElementById('objective-text'),
      delayBadge: document.getElementById('delay-badge'),
      timerDisplay: document.getElementById('timer-display'),
      hudRestartBtn: document.getElementById('hud-restart-btn'),
      startOverlay: document.getElementById('start-overlay'),
      startBtn: document.getElementById('start-btn'),
      resultOverlay: document.getElementById('result-overlay'),
      resultKicker: document.getElementById('result-kicker'),
      resultTitle: document.getElementById('result-title'),
      resultSummary: document.getElementById('result-summary'),
      statParcels: document.getElementById('stat-parcels'),
      statTime: document.getElementById('stat-time'),
      statDelays: document.getElementById('stat-delays'),
      statRoute: document.getElementById('stat-route'),
      resultRestartBtn: document.getElementById('result-restart-btn'),
      dpadButtons: Array.from(document.querySelectorAll('.dpad-btn')),
      announcer: document.getElementById('live-announcer'),
    };

    // Active directional input stack ordered by press recency
    const heldSources = {
      keyboard: new Set(),
      pointer: new Map(), // pointerId -> dir
    };
    const dirOrder = [];
    let lastEventKey = '';
    let lastObjectiveText = '';
    let resultShownForPhase = null;

    function recomputeDirOrder(addedDir) {
      const activeNow = new Set(heldSources.keyboard);
      heldSources.pointer.forEach((d) => activeNow.add(d));

      for (let i = dirOrder.length - 1; i >= 0; i--) {
        if (!activeNow.has(dirOrder[i])) {
          dirOrder.splice(i, 1);
        }
      }
      if (addedDir && activeNow.has(addedDir)) {
        const idx = dirOrder.indexOf(addedDir);
        if (idx !== -1) dirOrder.splice(idx, 1);
        dirOrder.push(addedDir);
      }
      activeNow.forEach((d) => {
        if (!dirOrder.includes(d)) dirOrder.push(d);
      });

      // Mirror active direction state onto accessible D-pad buttons
      els.dpadButtons.forEach((btn) => {
        const isActive = activeNow.has(btn.dataset.dir);
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    }

    function clearInputs() {
      heldSources.keyboard.clear();
      heldSources.pointer.clear();
      dirOrder.length = 0;
      recomputeDirOrder(null);
    }

    function mapKeyToDir(key) {
      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          return 'up';
        case 'ArrowDown':
        case 's':
        case 'S':
          return 'down';
        case 'ArrowLeft':
        case 'a':
        case 'A':
          return 'left';
        case 'ArrowRight':
        case 'd':
        case 'D':
          return 'right';
        default:
          return null;
      }
    }

    function syncHud(snap) {
      // Parcel pips
      els.parcelPips.forEach((pip) => {
        const num = Number(pip.dataset.parcel);
        const delivery = snap.deliveries[num - 1];
        pip.classList.toggle('is-delivered', Boolean(delivery && delivery.delivered));
        pip.classList.toggle('is-carrying', snap.carryingParcel === num);
      });
      els.parcelCount.textContent = `${snap.parcelsDelivered}/${snap.totalParcels}`;

      // Objective pill
      let objText = 'Shift Complete!';
      let objColor = '#34d399';
      if (snap.phase === 'lost') {
        objText = 'Time Expired';
        objColor = '#f43f5e';
      } else if (snap.activeTargetId === DEPOT.id) {
        objText = `Return \u2192 Post Depot (Parcel #${snap.parcelsDelivered + 1})`;
        objColor = DEPOT.color;
      } else if (snap.activeTargetId) {
        const dest = DELIVERY_DEFINITIONS.find((d) => d.id === snap.activeTargetId);
        if (dest) {
          objText = `Deliver #${dest.parcelNumber} \u2192 ${dest.name}`;
          objColor = dest.color;
        }
      }

      if (objText !== lastObjectiveText) {
        lastObjectiveText = objText;
        els.objectiveText.textContent = objText;
        els.objectiveDot.style.background = objColor;
        els.objectivePill.classList.add('flash');
        setTimeout(() => els.objectivePill.classList.remove('flash'), 320);
      }

      // Delay badge
      els.delayBadge.hidden = !snap.player.delayed;

      // Timer
      els.timerDisplay.textContent = formatClock(snap.timeRemaining);
      els.timerDisplay.classList.toggle('warn', snap.timeRemaining <= 25 && snap.timeRemaining > 10);
      els.timerDisplay.classList.toggle('urgent', snap.timeRemaining <= 10);

      // Overlays
      els.startOverlay.hidden = snap.phase !== 'ready';
      const isFinished = snap.phase === 'won' || snap.phase === 'lost';
      els.resultOverlay.hidden = !isFinished;

      if (isFinished && resultShownForPhase !== snap.phase) {
        resultShownForPhase = snap.phase;
        clearInputs();
        if (snap.phase === 'won') {
          els.resultKicker.textContent = 'Shift Complete';
          els.resultTitle.textContent = 'All 3 Parcels Delivered!';
          els.resultSummary.textContent = `Finished in ${snap.elapsedTime.toFixed(1)}s with ${snap.timeRemaining.toFixed(
            1
          )}s to spare.`;
          els.resultRestartBtn.textContent = 'Play Again';
        } else {
          els.resultKicker.textContent = 'Shift Over';
          els.resultTitle.textContent = "Time's Up";
          els.resultSummary.textContent = `Delivered ${snap.parcelsDelivered} of ${snap.totalParcels} parcels. Try reading the shortcut signals or taking Safe Blvd!`;
          els.resultRestartBtn.textContent = 'Try Again';
        }
        els.statParcels.textContent = `${snap.parcelsDelivered} / ${snap.totalParcels}`;
        els.statTime.textContent = formatClock(snap.timeRemaining);
        els.statDelays.textContent = String(snap.obstacleHits);
        els.statRoute.textContent = `${snap.shortcutSharePercent}%`;
        els.resultRestartBtn.focus();
      } else if (!isFinished) {
        resultShownForPhase = null;
      }

      // Accessible live announcements
      if (snap.lastEvent) {
        const key = `${snap.lastEvent.type}:${snap.lastEvent.timestamp}:${snap.lastEvent.message}`;
        if (key !== lastEventKey) {
          lastEventKey = key;
          els.announcer.textContent = snap.lastEvent.message;
        }
      }
    }

    function startRound() {
      const snap = engine.start();
      syncHud(snap);
      return snap;
    }

    function resetRound(seed) {
      clearInputs();
      const snap = engine.reset(seed, { autoStart: true });
      resultShownForPhase = null;
      syncHud(snap);
      return snap;
    }

    // Keyboard listeners
    window.addEventListener('keydown', (e) => {
      const dir = mapKeyToDir(e.key);
      if (dir) {
        e.preventDefault();
        const curPhase = engine.getInternalState().phase;
        if (curPhase === 'ready') {
          startRound();
        }
        heldSources.keyboard.add(dir);
        recomputeDirOrder(dir);
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && !e.repeat && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        resetRound();
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        const curPhase = engine.getInternalState().phase;
        if (curPhase === 'ready') {
          e.preventDefault();
          startRound();
        } else if (curPhase === 'won' || curPhase === 'lost') {
          if (document.activeElement !== els.resultRestartBtn) {
            e.preventDefault();
            resetRound();
          }
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const dir = mapKeyToDir(e.key);
      if (dir) {
        heldSources.keyboard.delete(dir);
        recomputeDirOrder(null);
      }
    });

    window.addEventListener('blur', clearInputs);

    // Accessible On-Screen Touch / Pointer D-Pad
    els.dpadButtons.forEach((btn) => {
      const dir = btn.dataset.dir;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (engine.getInternalState().phase === 'ready') {
          startRound();
        }
        if (btn.setPointerCapture) {
          try {
            btn.setPointerCapture(e.pointerId);
          } catch (_) {
            // Ignore synthetic pointer events
          }
        }
        heldSources.pointer.set(e.pointerId, dir);
        recomputeDirOrder(dir);
      });

      const releasePointer = (e) => {
        if (heldSources.pointer.has(e.pointerId)) {
          heldSources.pointer.delete(e.pointerId);
          recomputeDirOrder(null);
        }
      };

      btn.addEventListener('pointerup', releasePointer);
      btn.addEventListener('pointercancel', releasePointer);
      btn.addEventListener('lostpointercapture', releasePointer);

      // Keyboard activation on focused D-pad button (short pulse)
      btn.addEventListener('click', (e) => {
        if (e.detail === 0) {
          if (engine.getInternalState().phase === 'ready') {
            startRound();
          }
          engine.step(0.18, [dir]);
          syncHud(engine.getReadOnlyState());
        }
      });
    });

    // Buttons
    els.startBtn.addEventListener('click', () => startRound());
    els.hudRestartBtn.addEventListener('click', () => resetRound());
    els.resultRestartBtn.addEventListener('click', () => resetRound());

    // Expose deterministic testing & inspection API
    window.__NIGHT_COURIER__ = Object.freeze({
      get state() {
        return engine.getReadOnlyState();
      },
      getState() {
        return engine.getReadOnlyState();
      },
      reset(seed) {
        return resetRound(seed);
      },
      start() {
        return startRound();
      },
      step(dtSeconds, inputOverride) {
        engine.step(dtSeconds, inputOverride !== undefined ? inputOverride : dirOrder);
        const snap = engine.getReadOnlyState();
        renderer.render(engine.getInternalState());
        syncHud(snap);
        return snap;
      },
      map: MAP_CONFIG,
    });

    // Initial render & animation loop
    syncHud(engine.getReadOnlyState());
    renderer.render(engine.getInternalState());

    let lastFrameTime = performance.now();
    function frame(now) {
      const rawDt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      engine.step(dt, dirOrder);
      renderer.render(engine.getInternalState());
      syncHud(engine.getReadOnlyState());

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserApp);
    } else {
      initBrowserApp();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      createGameEngine,
      createRng,
      MAP_CONFIG,
      DEFAULT_SEED,
    };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
