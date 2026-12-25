(function (root) {
  'use strict';

  const COLS = 25;
  const ROWS = 15;
  const TILE_SIZE = 36;
  const TIME_LIMIT = 90;
  const PLAYER_SPEED = 1.82; // tiles per second (Revision v2: tuned for safe-vs-shortcut balance)
  const PLAYER_RADIUS = 0.27;
  const CORNER_ASSIST = 0.38;
  const STUMBLE_DURATION = 1.65;
  const INVULN_DURATION = 1.9;

  // Tile legend:
  // '#' building/block, '~' canal, 'S' safe street, 'B' canal bridge,
  // 'A' shortcut alley, 'J' decision junction, 'L' sweeper service lane
  const MAP_ROWS = [
    '############~############', // y=0
    '############~############', // y=1
    '############~############', // y=2
    '#SSSSSSSSSSS~SSSSSSSSSSS#', // y=3  North Lantern Boulevard (Safe Street)
    '#S#########S~S#########S#', // y=4
    '#S######L##S~S##L######S#', // y=5  Sweeper service lanes at x=8 and x=16
    '#S######L##S~S##L######S#', // y=6  Depot (1,6), Parcel 1 (23,6)
    '#JAAAAAAAAAJBJAAAAAAAAAJ#', // y=7  West & East Shortcut Alleys + Bridge (12,7)
    '#S######L##S~S##L######S#', // y=8  Parcel 2 (1,8), Parcel 3 (23,8)
    '#S######L##S~S##L######S#', // y=9
    '#S#########S~S#########S#', // y=10
    '#SSSSSSSSSSS~SSSSSSSSSSS#', // y=11 South Lantern Boulevard (Safe Street)
    '############~############', // y=12
    '############~############', // y=13
    '############~############', // y=14
  ];

  const DEPOT = { x: 1, y: 6, name: 'West Dispatch' };

  const PARCEL_DEFS = [
    { id: 1, x: 23, y: 6, name: 'Moon Bakery', item: 'Warm Sourdough' },
    { id: 2, x: 1, y: 8, name: 'Old Mill Inn', item: 'Lantern Oil' },
    { id: 3, x: 23, y: 8, name: 'Harbor Books', item: 'Midnight Post' },
  ];

  const JUNCTIONS = [
    { id: 'W_OUTER', x: 1, y: 7, district: 'west' },
    { id: 'W_CANAL', x: 11, y: 7, district: 'west' },
    { id: 'E_CANAL', x: 13, y: 7, district: 'east' },
    { id: 'E_OUTER', x: 23, y: 7, district: 'east' },
  ];

  const GATE_DEFS = [
    {
      id: 'west_gate',
      label: 'West Gate',
      x: 5,
      y: 7,
      openDur: 4.6,
      warnDur: 1.4,
      closedDur: 4.8,
    },
    {
      id: 'east_gate',
      label: 'East Gate',
      x: 19,
      y: 7,
      openDur: 4.4,
      warnDur: 1.4,
      closedDur: 5.0,
    },
  ];

  const SWEEPER_DEFS = [
    {
      id: 'west_sweeper',
      label: 'West Sweeper',
      x: 8,
      minY: 5.4,
      maxY: 9.6,
      speed: 1.85,
      pauseDur: 0.25,
    },
    {
      id: 'east_sweeper',
      label: 'East Sweeper',
      x: 16,
      minY: 5.4,
      maxY: 9.6,
      speed: 2.0,
      pauseDur: 0.25,
    },
  ];

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tileAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return '#';
    return MAP_ROWS[ty][tx];
  }

  function isWalkableBaseTile(ch) {
    return ch === 'S' || ch === 'A' || ch === 'J' || ch === 'B';
  }

  function computeGatePhase(gate) {
    const total = gate.openDur + gate.warnDur + gate.closedDur;
    const pos = ((gate.cyclePos % total) + total) % total;
    if (pos < gate.openDur) {
      return { phase: 'open', phaseTimeRemaining: gate.openDur - pos };
    }
    if (pos < gate.openDur + gate.warnDur) {
      return { phase: 'warning', phaseTimeRemaining: gate.openDur + gate.warnDur - pos };
    }
    return { phase: 'closed', phaseTimeRemaining: total - pos };
  }

  function createEngine(initialSeed) {
    let state = null;
    let currentInput = { up: false, down: false, left: false, right: false };

    function buildInitialState(seed) {
      const normalizedSeed = Number.isFinite(seed) ? Math.floor(seed) : 1;
      const rng = mulberry32(normalizedSeed);

      const gates = GATE_DEFS.map((def, idx) => {
        const total = def.openDur + def.warnDur + def.closedDur;
        // Offset East gate slightly from West gate so they rarely lock-step
        const offset = (rng() * total + idx * (total * 0.42)) % total;
        const g = {
          id: def.id,
          label: def.label,
          x: def.x,
          y: def.y,
          openDur: def.openDur,
          warnDur: def.warnDur,
          closedDur: def.closedDur,
          cyclePos: offset,
          phase: 'open',
          phaseTimeRemaining: def.openDur,
        };
        const ph = computeGatePhase(g);
        g.phase = ph.phase;
        g.phaseTimeRemaining = ph.phaseTimeRemaining;
        return g;
      });

      const sweepers = SWEEPER_DEFS.map((def) => {
        const span = def.maxY - def.minY;
        const startY = def.minY + rng() * span;
        const dir = rng() < 0.5 ? 1 : -1;
        return {
          id: def.id,
          label: def.label,
          x: def.x + 0.5,
          tileX: def.x,
          y: startY,
          minY: def.minY,
          maxY: def.maxY,
          speed: def.speed,
          pauseDur: def.pauseDur,
          pauseTimer: 0,
          dir,
          crossingBlocked: Math.abs(startY - 7.5) < 0.9,
        };
      });

      const parcels = PARCEL_DEFS.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        name: p.name,
        item: p.item,
        delivered: false,
        deliveredAt: null,
      }));

      return {
        version: 'v2-revised',
        seed: normalizedSeed,
        status: 'playing', // 'playing' | 'won' | 'lost'
        timeLimit: TIME_LIMIT,
        timeRemaining: TIME_LIMIT,
        elapsed: 0,
        player: {
          x: DEPOT.x + 0.5,
          y: DEPOT.y + 0.5,
          tileX: DEPOT.x,
          tileY: DEPOT.y,
          facing: 'down',
          stride: 0,
          stumbleTimer: 0,
          invulnTimer: 0,
          lastTileType: 'S',
        },
        parcels,
        nextParcelIndex: 0,
        deliveredCount: 0,
        gates,
        sweepers,
        effects: [], // transient visual particles & floating callouts
        lastFeedback: {
          text: 'Deliver #1 Warm Sourdough to Moon Bakery. Choose safe boulevard or inner alleys.',
          tone: 'info',
          at: 0,
        },
        stats: {
          bumps: 0,
          gateBlocks: 0,
          safeTilesEntered: 0,
          alleyTilesEntered: 0,
          shortcutDecisions: 0,
          safeDecisions: 0,
          distanceTraveled: 0,
          idleOrBlockedTime: 0,
          gateWaitTime: 0,
          stumbleTime: 0,
        },
        _lastGateBlockAt: -10,
      };
    }

    function setFeedback(text, tone) {
      state.lastFeedback = {
        text,
        tone: tone || 'info',
        at: Number(state.elapsed.toFixed(2)),
      };
    }

    function spawnCallout(x, y, text, color) {
      state.effects.push({
        kind: 'callout',
        x,
        y,
        text,
        color: color || '#ffe299',
        age: 0,
        ttl: 1.35,
      });
    }

    function spawnBurst(x, y, color, count) {
      const n = count || 12;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n;
        state.effects.push({
          kind: 'spark',
          x,
          y,
          vx: Math.cos(angle) * (1.2 + (i % 3) * 0.45),
          vy: Math.sin(angle) * (1.2 + (i % 3) * 0.45),
          color: color || '#f6c453',
          age: 0,
          ttl: 0.65,
        });
      }
    }

    function isTileBlockedForPlayer(tx, ty) {
      const ch = tileAt(tx, ty);
      if (!isWalkableBaseTile(ch)) return true;
      for (let i = 0; i < state.gates.length; i++) {
        const g = state.gates[i];
        if (g.x === tx && g.y === ty && g.phase === 'closed') {
          return true;
        }
      }
      return false;
    }

    function canOccupy(nx, ny) {
      const r = PLAYER_RADIUS;
      const minTx = Math.floor(nx - r);
      const maxTx = Math.floor(nx + r);
      const minTy = Math.floor(ny - r);
      const maxTy = Math.floor(ny + r);
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (isTileBlockedForPlayer(tx, ty)) {
            return false;
          }
        }
      }
      return true;
    }

    function hitsClosedGate(nx, ny) {
      const r = PLAYER_RADIUS;
      const minTx = Math.floor(nx - r);
      const maxTx = Math.floor(nx + r);
      const minTy = Math.floor(ny - r);
      const maxTy = Math.floor(ny + r);
      for (let i = 0; i < state.gates.length; i++) {
        const g = state.gates[i];
        if (g.phase !== 'closed') continue;
        if (g.x >= minTx && g.x <= maxTx && g.y >= minTy && g.y <= maxTy) {
          return g;
        }
      }
      return null;
    }

    function updateObstacles(dt) {
      const p = state.player;
      for (let i = 0; i < state.gates.length; i++) {
        const g = state.gates[i];
        const prevPhase = g.phase;
        const total = g.openDur + g.warnDur + g.closedDur;
        g.cyclePos = (g.cyclePos + dt) % total;
        const ph = computeGatePhase(g);
        g.phase = ph.phase;
        g.phaseTimeRemaining = ph.phaseTimeRemaining;

        // Prevent player from being trapped inside a gate that just closed
        if (prevPhase !== 'closed' && g.phase === 'closed') {
          if (
            Math.floor(p.x - PLAYER_RADIUS) <= g.x &&
            Math.floor(p.x + PLAYER_RADIUS) >= g.x &&
            Math.floor(p.y - PLAYER_RADIUS) <= g.y &&
            Math.floor(p.y + PLAYER_RADIUS) >= g.y
          ) {
            const centerGateX = g.x + 0.5;
            if (p.x < centerGateX) {
              p.x = g.x - PLAYER_RADIUS - 0.04;
            } else {
              p.x = g.x + 1 + PLAYER_RADIUS + 0.04;
            }
            p.tileX = Math.floor(p.x);
            state.stats.gateBlocks += 1;
            setFeedback(`${g.label} closed just in time — nudged clear.`, 'warn');
            spawnCallout(g.x + 0.5, g.y + 0.2, 'Gate shut!', '#f6c453');
          }
        }
      }

      for (let i = 0; i < state.sweepers.length; i++) {
        const s = state.sweepers[i];
        if (s.pauseTimer > 0) {
          s.pauseTimer = Math.max(0, s.pauseTimer - dt);
        } else {
          s.y += s.dir * s.speed * dt;
          if (s.y >= s.maxY) {
            s.y = s.maxY;
            s.dir = -1;
            s.pauseTimer = s.pauseDur;
          } else if (s.y <= s.minY) {
            s.y = s.minY;
            s.dir = 1;
            s.pauseTimer = s.pauseDur;
          }
        }
        s.crossingBlocked = Math.abs(s.y - 7.5) < 0.9;
      }
    }

    function updatePlayer(dt, input) {
      const p = state.player;
      if (p.invulnTimer > 0) {
        p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      }
      if (p.stumbleTimer > 0) {
        p.stumbleTimer = Math.max(0, p.stumbleTimer - dt);
        state.stats.stumbleTime += dt;
        state.stats.idleOrBlockedTime += dt;
        return;
      }

      let dx = 0;
      let dy = 0;
      if (input.left) dx -= 1;
      if (input.right) dx += 1;
      if (input.up) dy -= 1;
      if (input.down) dy += 1;

      if (dx === 0 && dy === 0) {
        state.stats.idleOrBlockedTime += dt;
        return;
      }

      // Prefer single axis if diagonal is pressed to match crisp 4-way street layout
      if (dx !== 0 && dy !== 0) {
        if (canOccupy(p.x + dx * 0.1, p.y) && !canOccupy(p.x, p.y + dy * 0.1)) {
          dy = 0;
        } else if (canOccupy(p.x, p.y + dy * 0.1) && !canOccupy(p.x + dx * 0.1, p.y)) {
          dx = 0;
        } else {
          // Keep axis aligned with current facing if possible
          if (p.facing === 'up' || p.facing === 'down') {
            dx = 0;
          } else {
            dy = 0;
          }
        }
      }

      if (dx < 0) p.facing = 'left';
      else if (dx > 0) p.facing = 'right';
      else if (dy < 0) p.facing = 'up';
      else if (dy > 0) p.facing = 'down';

      const prevX = p.x;
      const prevY = p.y;
      const stepDist = PLAYER_SPEED * dt;

      let targetX = p.x + dx * stepDist;
      let targetY = p.y + dy * stepDist;

      // Smooth corner assist so turns onto perpendicular streets never snag
      if (dx !== 0) {
        const rowCenter = Math.floor(p.y) + 0.5;
        const diffY = rowCenter - p.y;
        if (Math.abs(diffY) > 0.001 && Math.abs(diffY) <= CORNER_ASSIST) {
          const nextTx = Math.floor(targetX + Math.sign(dx) * PLAYER_RADIUS);
          if (!isTileBlockedForPlayer(nextTx, Math.floor(rowCenter))) {
            const pull = Math.sign(diffY) * Math.min(Math.abs(diffY), stepDist * 1.4);
            targetY = p.y + pull;
          }
        }
      } else if (dy !== 0) {
        const colCenter = Math.floor(p.x) + 0.5;
        const diffX = colCenter - p.x;
        if (Math.abs(diffX) > 0.001 && Math.abs(diffX) <= CORNER_ASSIST) {
          const nextTy = Math.floor(targetY + Math.sign(dy) * PLAYER_RADIUS);
          if (!isTileBlockedForPlayer(Math.floor(colCenter), nextTy)) {
            const pull = Math.sign(diffX) * Math.min(Math.abs(diffX), stepDist * 1.4);
            targetX = p.x + pull;
          }
        }
      }

      let moved = false;
      if (canOccupy(targetX, targetY)) {
        p.x = targetX;
        p.y = targetY;
        moved = true;
      } else if (dx !== 0 && canOccupy(targetX, p.y)) {
        p.x = targetX;
        moved = true;
      } else if (dy !== 0 && canOccupy(p.x, targetY)) {
        p.y = targetY;
        moved = true;
      } else {
        // Check if blocked specifically by a closed roadwork gate
        const blockedGate = hitsClosedGate(targetX, targetY);
        if (blockedGate) {
          state.stats.gateWaitTime += dt;
          if (state.elapsed - state._lastGateBlockAt > 1.2) {
            state._lastGateBlockAt = state.elapsed;
            state.stats.gateBlocks += 1;
            setFeedback(
              `${blockedGate.label} is closed (${blockedGate.phaseTimeRemaining.toFixed(1)}s) — wait or take the safe boulevard.`,
              'warn'
            );
            spawnCallout(blockedGate.x + 0.5, blockedGate.y + 0.1, 'Closed!', '#f6c453');
          }
        }
      }

      const dist = Math.hypot(p.x - prevX, p.y - prevY);
      if (moved && dist > 0.0005) {
        state.stats.distanceTraveled += dist;
        p.stride = (p.stride + dist * 4.5) % (Math.PI * 2);
      } else {
        state.stats.idleOrBlockedTime += dt;
      }

      const newTileX = Math.floor(p.x);
      const newTileY = Math.floor(p.y);
      if (newTileX !== p.tileX || newTileY !== p.tileY) {
        const prevType = tileAt(p.tileX, p.tileY);
        const newType = tileAt(newTileX, newTileY);
        p.tileX = newTileX;
        p.tileY = newTileY;
        p.lastTileType = newType;

        if (newType === 'S') state.stats.safeTilesEntered += 1;
        if (newType === 'A') state.stats.alleyTilesEntered += 1;

        // Track decision-point choices when leaving a Decision Junction ('J')
        if (prevType === 'J' && newType === 'A') {
          state.stats.shortcutDecisions += 1;
        } else if (prevType === 'J' && newType === 'S') {
          state.stats.safeDecisions += 1;
        }
      }
    }

    function checkSweeperCollisions() {
      const p = state.player;
      if (p.invulnTimer > 0) return;

      for (let i = 0; i < state.sweepers.length; i++) {
        const s = state.sweepers[i];
        const dist = Math.hypot(p.x - s.x, p.y - s.y);
        if (dist < 0.62) {
          p.stumbleTimer = STUMBLE_DURATION;
          p.invulnTimer = INVULN_DURATION;
          state.stats.bumps += 1;

          // Gently nudge courier clear of the sweeper crossing along the alley
          const pushDir = p.x <= s.x ? -1 : 1;
          const nudgedX = s.x + pushDir * 0.92;
          if (canOccupy(nudgedX, p.y)) {
            p.x = nudgedX;
            p.tileX = Math.floor(p.x);
          }

          setFeedback(`Bumped ${s.label}! Stalled briefly — time the crossing.`, 'danger');
          spawnCallout(p.x, p.y - 0.35, 'Bumped!', '#f06e6e');
          spawnBurst(p.x, p.y, '#f06e6e', 8);
          return;
        }
      }
    }

    function checkParcelDelivery() {
      if (state.nextParcelIndex === null) return;
      const target = state.parcels[state.nextParcelIndex];
      const p = state.player;
      const dist = Math.hypot(p.x - (target.x + 0.5), p.y - (target.y + 0.5));
      if (dist <= 0.55) {
        target.delivered = true;
        target.deliveredAt = Number(state.elapsed.toFixed(2));
        state.deliveredCount += 1;

        spawnBurst(target.x + 0.5, target.y + 0.5, '#52d69b', 16);
        spawnCallout(target.x + 0.5, target.y + 0.1, `Delivered #${target.id}!`, '#52d69b');

        if (state.deliveredCount >= state.parcels.length) {
          state.nextParcelIndex = null;
          state.status = 'won';
          setFeedback(
            `All 3 parcels delivered with ${state.timeRemaining.toFixed(1)}s to spare!`,
            'good'
          );
        } else {
          state.nextParcelIndex += 1;
          const next = state.parcels[state.nextParcelIndex];
          setFeedback(
            `Delivered #${target.id} to ${target.name}! Next: #${next.id} ${next.name}.`,
            'good'
          );
        }
      }
    }

    function updateEffects(dt) {
      for (let i = state.effects.length - 1; i >= 0; i--) {
        const e = state.effects[i];
        e.age += dt;
        if (e.kind === 'spark') {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        } else if (e.kind === 'callout') {
          e.y -= 0.55 * dt;
        }
        if (e.age >= e.ttl) {
          state.effects.splice(i, 1);
        }
      }
    }

    function step(dt, inputOverride) {
      const clampedDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
      if (clampedDt === 0) return getState();

      updateEffects(clampedDt);
      if (state.status !== 'playing') {
        return getState();
      }

      const activeInput = inputOverride || currentInput;

      state.elapsed += clampedDt;
      state.timeRemaining = Math.max(0, TIME_LIMIT - state.elapsed);

      updateObstacles(clampedDt);
      updatePlayer(clampedDt, activeInput);
      checkSweeperCollisions();
      checkParcelDelivery();

      if (state.status === 'playing' && state.timeRemaining <= 0) {
        state.timeRemaining = 0;
        state.status = 'lost';
        const remaining = state.parcels.length - state.deliveredCount;
        setFeedback(
          `Midnight struck with ${remaining} parcel${remaining === 1 ? '' : 's'} left undelivered.`,
          'danger'
        );
      }

      return getState();
    }

    function reset(seed) {
      const nextSeed = seed !== undefined ? seed : state ? state.seed : 1;
      currentInput = { up: false, down: false, left: false, right: false };
      state = buildInitialState(nextSeed);
      return getState();
    }

    function setInput(partial) {
      if (!partial) return;
      if ('up' in partial) currentInput.up = Boolean(partial.up);
      if ('down' in partial) currentInput.down = Boolean(partial.down);
      if ('left' in partial) currentInput.left = Boolean(partial.left);
      if ('right' in partial) currentInput.right = Boolean(partial.right);
    }

    function getState() {
      return {
        version: state.version,
        seed: state.seed,
        status: state.status,
        timeLimit: state.timeLimit,
        timeRemaining: Number(state.timeRemaining.toFixed(3)),
        elapsed: Number(state.elapsed.toFixed(3)),
        player: {
          x: Number(state.player.x.toFixed(4)),
          y: Number(state.player.y.toFixed(4)),
          tileX: state.player.tileX,
          tileY: state.player.tileY,
          facing: state.player.facing,
          stumbleTimer: Number(state.player.stumbleTimer.toFixed(3)),
          invulnTimer: Number(state.player.invulnTimer.toFixed(3)),
        },
        parcels: state.parcels.map((p) => ({ ...p })),
        nextParcelIndex: state.nextParcelIndex,
        deliveredCount: state.deliveredCount,
        gates: state.gates.map((g) => ({
          id: g.id,
          label: g.label,
          x: g.x,
          y: g.y,
          phase: g.phase,
          phaseTimeRemaining: Number(g.phaseTimeRemaining.toFixed(3)),
          cyclePos: Number(g.cyclePos.toFixed(3)),
          openDur: g.openDur,
          warnDur: g.warnDur,
          closedDur: g.closedDur,
        })),
        sweepers: state.sweepers.map((s) => ({
          id: s.id,
          label: s.label,
          x: Number(s.x.toFixed(3)),
          tileX: s.tileX,
          y: Number(s.y.toFixed(3)),
          dir: s.dir,
          speed: s.speed,
          crossingBlocked: s.crossingBlocked,
        })),
        lastFeedback: { ...state.lastFeedback },
        stats: {
          bumps: state.stats.bumps,
          gateBlocks: state.stats.gateBlocks,
          safeTilesEntered: state.stats.safeTilesEntered,
          alleyTilesEntered: state.stats.alleyTilesEntered,
          shortcutDecisions: state.stats.shortcutDecisions,
          safeDecisions: state.stats.safeDecisions,
          distanceTraveled: Number(state.stats.distanceTraveled.toFixed(3)),
          idleOrBlockedTime: Number(state.stats.idleOrBlockedTime.toFixed(3)),
          gateWaitTime: Number(state.stats.gateWaitTime.toFixed(3)),
          stumbleTime: Number(state.stats.stumbleTime.toFixed(3)),
        },
      };
    }

    function getRawState() {
      return state;
    }

    function getMapMeta() {
      return {
        cols: COLS,
        rows: ROWS,
        tileSize: TILE_SIZE,
        timeLimit: TIME_LIMIT,
        playerSpeed: PLAYER_SPEED,
        depot: { ...DEPOT },
        parcels: PARCEL_DEFS.map((p) => ({ ...p })),
        junctions: JUNCTIONS.map((j) => ({ ...j })),
        rowsGrid: MAP_ROWS.slice(),
      };
    }

    state = buildInitialState(initialSeed !== undefined ? initialSeed : 1);

    return {
      getState,
      getRawState,
      reset,
      step,
      setInput,
      getMapMeta,
    };
  }

  // Browser canvas renderer & UI wiring
  function initBrowserApp() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const timerCard = document.getElementById('timer-card');
    const timerValue = document.getElementById('timer-value');
    const objectiveText = document.getElementById('objective-text');
    const parcelPills = Array.from(document.querySelectorAll('.parcel-pill'));
    const feedbackBar = document.getElementById('feedback-bar');
    const resultOverlay = document.getElementById('result-overlay');
    const resultCard = resultOverlay.querySelector('.result-card');
    const resultEyebrow = document.getElementById('result-eyebrow');
    const resultTitle = document.getElementById('result-title');
    const resultSummary = document.getElementById('result-summary');
    const resultStats = document.getElementById('result-stats');
    const hudRestartBtn = document.getElementById('hud-restart-btn');
    const overlayRestartBtn = document.getElementById('overlay-restart-btn');
    const dpadButtons = Array.from(document.querySelectorAll('.dpad-btn'));

    let seedCounter = 1;
    const engine = createEngine(seedCounter);

    const keyInput = { up: false, down: false, left: false, right: false };
    const touchInput = { up: false, down: false, left: false, right: false };

    function syncInput() {
      engine.setInput({
        up: keyInput.up || touchInput.up,
        down: keyInput.down || touchInput.down,
        left: keyInput.left || touchInput.left,
        right: keyInput.right || touchInput.right,
      });
    }

    function clearInputs() {
      keyInput.up = keyInput.down = keyInput.left = keyInput.right = false;
      touchInput.up = touchInput.down = touchInput.left = touchInput.right = false;
      dpadButtons.forEach((btn) => btn.classList.remove('pressed'));
      syncInput();
    }

    function restartRound(explicitSeed) {
      clearInputs();
      if (explicitSeed !== undefined) {
        seedCounter = explicitSeed;
      } else {
        seedCounter += 1;
      }
      engine.reset(seedCounter);
      overlayShownForStatus = null;
      resultOverlay.classList.add('hidden');
      updateHud();
    }

    const keyMap = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    };

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        restartRound();
        return;
      }
      const dir = keyMap[e.code];
      if (dir) {
        e.preventDefault();
        keyInput[dir] = true;
        syncInput();
      }
    });

    window.addEventListener('keyup', (e) => {
      const dir = keyMap[e.code];
      if (dir) {
        keyInput[dir] = false;
        syncInput();
      }
    });

    window.addEventListener('blur', clearInputs);

    // Accessible touch/pointer D-pad (supports hold AND keyboard Enter/Space pulse)
    let pulseTimer = null;
    dpadButtons.forEach((btn) => {
      const dir = btn.dataset.dir;
      const press = (e) => {
        if (e && e.cancelable) e.preventDefault();
        touchInput[dir] = true;
        btn.classList.add('pressed');
        syncInput();
      };
      const release = () => {
        touchInput[dir] = false;
        btn.classList.remove('pressed');
        syncInput();
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);

      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          touchInput[dir] = true;
          btn.classList.add('pressed');
          syncInput();
          clearTimeout(pulseTimer);
          pulseTimer = setTimeout(release, 240);
        }
      });
    });

    hudRestartBtn.addEventListener('click', () => restartRound());
    overlayRestartBtn.addEventListener('click', () => restartRound());

    // Precompute decorative roof windows deterministically
    const buildingBlocks = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (MAP_ROWS[y][x] === '#') {
          const hash = (x * 37 + y * 73) % 11;
          buildingBlocks.push({
            x,
            y,
            lit: hash < 4,
            tone: hash % 3,
          });
        }
      }
    }

    const streetLamps = [
      [1, 3], [6, 3], [11, 3], [13, 3], [18, 3], [23, 3],
      [1, 5], [11, 5], [13, 5], [23, 5],
      [1, 9], [11, 9], [13, 9], [23, 9],
      [1, 11], [6, 11], [11, 11], [13, 11], [18, 11], [23, 11],
      [12, 7],
    ];

    let overlayShownForStatus = null;

    function updateHud() {
      const st = engine.getState();
      timerValue.textContent = `${st.timeRemaining.toFixed(1)}s`;
      timerCard.classList.toggle('warn', st.timeRemaining <= 25 && st.timeRemaining > 12);
      timerCard.classList.toggle('urgent', st.timeRemaining <= 12);

      if (st.nextParcelIndex !== null) {
        const target = st.parcels[st.nextParcelIndex];
        objectiveText.textContent = `#${target.id} ${target.name}`;
      } else if (st.status === 'won') {
        objectiveText.textContent = 'All Delivered!';
      } else {
        objectiveText.textContent = 'Shift Ended';
      }

      parcelPills.forEach((pill, idx) => {
        const p = st.parcels[idx];
        pill.classList.toggle('delivered', p.delivered);
        pill.classList.toggle('active', !p.delivered && st.nextParcelIndex === idx);
        pill.textContent = p.delivered ? '✓' : String(p.id);
      });

      if (feedbackBar.textContent !== st.lastFeedback.text) {
        feedbackBar.textContent = st.lastFeedback.text;
        feedbackBar.className = `feedback-bar tone-${st.lastFeedback.tone}`;
      }

      if (st.status !== 'playing' && overlayShownForStatus !== st.status) {
        overlayShownForStatus = st.status;
        const won = st.status === 'won';
        resultCard.classList.toggle('loss', !won);
        resultEyebrow.textContent = won ? 'SHIFT COMPLETE' : 'MIDNIGHT CURFEW';
        resultTitle.textContent = won ? 'All 3 Parcels Delivered!' : 'Out of Time';
        resultSummary.textContent = won
          ? `You finished your midnight route in ${st.elapsed.toFixed(1)}s with ${st.timeRemaining.toFixed(1)}s remaining.`
          : `You delivered ${st.deliveredCount} of 3 parcels before the 90-second shift ended.`;

        resultStats.innerHTML = [
          ['Time Used', `${st.elapsed.toFixed(1)}s`],
          ['Parcels', `${st.deliveredCount} / 3`],
          ['Alley Shortcuts', `${st.stats.shortcutDecisions}`],
          ['Sweeper Bumps', `${st.stats.bumps}`],
        ]
          .map(
            ([label, val]) =>
              `<div class="result-stat"><dt>${label}</dt><dd>${val}</dd></div>`
          )
          .join('');

        resultOverlay.classList.remove('hidden');
        overlayRestartBtn.focus();
      }
    }

    function render() {
      const raw = engine.getRawState();
      const t = raw.elapsed;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw base tiles
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const ch = MAP_ROWS[y][x];
          const px = x * TILE_SIZE;
          const py = y * TILE_SIZE;

          if (ch === '#') {
            ctx.fillStyle = '#111a2e';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          } else if (ch === '~') {
            ctx.fillStyle = '#0e293f';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            // Animated moonlight ripples
            const shimmer = Math.sin(t * 2.2 + y * 0.9) * 4;
            ctx.strokeStyle = 'rgba(130, 200, 235, 0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px + 6 + shimmer, py + 12);
            ctx.lineTo(px + 22 + shimmer, py + 12);
            ctx.moveTo(px + 10 - shimmer, py + 25);
            ctx.lineTo(px + 28 - shimmer, py + 25);
            ctx.stroke();
          } else if (ch === 'S') {
            ctx.fillStyle = '#2b3854';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            // Subtle boulevard lane dash
            ctx.fillStyle = 'rgba(246, 196, 83, 0.18)';
            if (y === 3 || y === 11) {
              ctx.fillRect(px + 10, py + 17, 16, 2);
            } else {
              ctx.fillRect(px + 17, py + 10, 2, 16);
            }
          } else if (ch === 'B') {
            // Wooden/stone Lantern Bridge over the canal
            ctx.fillStyle = '#534339';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#6f5948';
            for (let slat = 3; slat < TILE_SIZE; slat += 7) {
              ctx.fillRect(px + slat, py + 3, 4, TILE_SIZE - 6);
            }
            ctx.fillStyle = '#c9a66b';
            ctx.fillRect(px, py + 1, TILE_SIZE, 3);
            ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 3);
          } else if (ch === 'A') {
            // Cobblestone shortcut alley
            ctx.fillStyle = '#1f283d';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = 'rgba(87, 196, 212, 0.24)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 2, py + 4, TILE_SIZE - 4, TILE_SIZE - 8);
            // Subtle shortcut chevron dash
            ctx.fillStyle = 'rgba(87, 196, 212, 0.28)';
            ctx.fillRect(px + 11, py + 17, 14, 2);
          } else if (ch === 'J') {
            // Decision junction marker
            ctx.fillStyle = '#314162';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = 'rgba(246, 196, 83, 0.55)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px + 18, py + 5);
            ctx.lineTo(px + 31, py + 18);
            ctx.lineTo(px + 18, py + 31);
            ctx.lineTo(px + 5, py + 18);
            ctx.closePath();
            ctx.stroke();
          } else if (ch === 'L') {
            // Sweeper vertical service track
            ctx.fillStyle = '#182034';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = 'rgba(233, 154, 70, 0.28)';
            ctx.setLineDash([4, 5]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px + 18, py);
            ctx.lineTo(px + 18, py + TILE_SIZE);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      // 2. Cozy rooftop details & warm lit windows
      for (let i = 0; i < buildingBlocks.length; i++) {
        const b = buildingBlocks[i];
        const px = b.x * TILE_SIZE;
        const py = b.y * TILE_SIZE;
        ctx.fillStyle = b.tone === 0 ? '#18243d' : b.tone === 1 ? '#152038' : '#1b2844';
        ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 3.5, py + 3.5, TILE_SIZE - 7, TILE_SIZE - 7);
        if (b.lit) {
          ctx.fillStyle = 'rgba(246, 196, 83, 0.45)';
          ctx.fillRect(px + 10, py + 11, 5, 6);
          ctx.fillRect(px + 20, py + 11, 5, 6);
        }
      }

      // 3. Warm lantern pools along the Safe Boulevard
      for (let i = 0; i < streetLamps.length; i++) {
        const [lx, ly] = streetLamps[i];
        const cx = (lx + 0.5) * TILE_SIZE;
        const cy = (ly + 0.5) * TILE_SIZE;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, TILE_SIZE * 0.95);
        grad.addColorStop(0, 'rgba(246, 196, 83, 0.20)');
        grad.addColorStop(1, 'rgba(246, 196, 83, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, TILE_SIZE * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Depot marker
      {
        const dx = (DEPOT.x + 0.5) * TILE_SIZE;
        const dy = (DEPOT.y + 0.5) * TILE_SIZE;
        ctx.fillStyle = 'rgba(139, 228, 240, 0.16)';
        ctx.fillRect(DEPOT.x * TILE_SIZE + 3, DEPOT.y * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6);
        ctx.fillStyle = '#8be4f0';
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('DEPOT', dx, dy);
      }

      // 5. Parcel drop-off zones
      for (let i = 0; i < raw.parcels.length; i++) {
        const parcel = raw.parcels[i];
        const cx = (parcel.x + 0.5) * TILE_SIZE;
        const cy = (parcel.y + 0.5) * TILE_SIZE;
        const isActive = raw.nextParcelIndex === i;

        if (isActive) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
          ctx.strokeStyle = `rgba(246, 196, 83, ${0.45 + pulse * 0.45})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 13 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = 'rgba(246, 196, 83, 0.25)';
          ctx.beginPath();
          ctx.arc(cx, cy, 13, 0, Math.PI * 2);
          ctx.fill();
        } else if (parcel.delivered) {
          ctx.fillStyle = 'rgba(82, 214, 155, 0.24)';
          ctx.beginPath();
          ctx.arc(cx, cy, 12, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(158, 176, 209, 0.15)';
          ctx.beginPath();
          ctx.arc(cx, cy, 11, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = parcel.delivered ? '#52d69b' : isActive ? '#ffe299' : '#9eb0d1';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(parcel.delivered ? '✓' : String(parcel.id), cx, cy + 0.5);
      }

      // 6. Roadwork Gates (with clear visual phase + countdown bar)
      for (let i = 0; i < raw.gates.length; i++) {
        const g = raw.gates[i];
        const px = g.x * TILE_SIZE;
        const py = g.y * TILE_SIZE;
        const dur =
          g.phase === 'open' ? g.openDur : g.phase === 'warning' ? g.warnDur : g.closedDur;
        const frac = Math.max(0, Math.min(1, g.phaseTimeRemaining / dur));

        if (g.phase === 'closed') {
          // Solid striped hazard gate
          ctx.fillStyle = '#2d2324';
          ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = '#f06e6e';
          ctx.fillRect(px + 13, py + 3, 10, TILE_SIZE - 6);
          ctx.fillStyle = '#1b1d2b';
          for (let sy = 5; sy < TILE_SIZE - 6; sy += 8) {
            ctx.fillRect(px + 13, py + sy, 10, 4);
          }
          ctx.strokeStyle = '#f06e6e';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
        } else if (g.phase === 'warning') {
          const blink = Math.floor(t * 9) % 2 === 0;
          ctx.fillStyle = blink ? 'rgba(246, 196, 83, 0.34)' : 'rgba(246, 196, 83, 0.12)';
          ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          ctx.strokeStyle = '#f6c453';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
          ctx.setLineDash([]);
        } else {
          // Open gate bollards retracted to curbs
          ctx.fillStyle = '#52d69b';
          ctx.beginPath();
          ctx.arc(px + 18, py + 4, 3.5, 0, Math.PI * 2);
          ctx.arc(px + 18, py + TILE_SIZE - 4, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Countdown progress bar and readable status badge above the gate tile
        const barW = TILE_SIZE + 4;
        const barX = px - 2;
        const barY = py - 9;
        ctx.fillStyle = '#0d1424';
        ctx.fillRect(barX, barY, barW, 5);
        const phaseColor =
          g.phase === 'open' ? '#52d69b' : g.phase === 'warning' ? '#f6c453' : '#f06e6e';
        ctx.fillStyle = phaseColor;
        ctx.fillRect(barX, barY, barW * frac, 5);

        const phaseLabel =
          g.phase === 'open' ? 'OPEN' : g.phase === 'warning' ? 'SOON' : 'SHUT';
        ctx.fillStyle = '#0d1424';
        ctx.fillRect(px - 2, py - 22, TILE_SIZE + 4, 12);
        ctx.fillStyle = phaseColor;
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(phaseLabel, px + TILE_SIZE / 2, py - 16);
      }

      // 6b. Subtle town signage on rooftop margins (safe street vs shortcut alleys)
      ctx.save();
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(246, 196, 83, 0.72)';
      ctx.fillText('NORTH LANTERN BLVD · SAFE STREET', 6.5 * TILE_SIZE, 2.35 * TILE_SIZE);
      ctx.fillText('NORTH LANTERN BLVD · SAFE STREET', 18.5 * TILE_SIZE, 2.35 * TILE_SIZE);
      ctx.fillText('SOUTH LANTERN BLVD · SAFE STREET', 6.5 * TILE_SIZE, 12.65 * TILE_SIZE);
      ctx.fillText('SOUTH LANTERN BLVD · SAFE STREET', 18.5 * TILE_SIZE, 12.65 * TILE_SIZE);
      ctx.fillStyle = 'rgba(87, 196, 212, 0.72)';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.fillText('WEST SHORTCUT', 3.5 * TILE_SIZE, 8.35 * TILE_SIZE);
      ctx.fillText('EAST SHORTCUT', 21.3 * TILE_SIZE, 8.35 * TILE_SIZE);
      ctx.fillStyle = 'rgba(201, 166, 107, 0.78)';
      ctx.fillText('BRIDGE', 12.5 * TILE_SIZE, 6.25 * TILE_SIZE);
      ctx.restore();

      // 7. Night Sweepers (with directional headlight cone)
      for (let i = 0; i < raw.sweepers.length; i++) {
        const s = raw.sweepers[i];
        const sx = s.x * TILE_SIZE;
        const sy = s.y * TILE_SIZE;

        // Headlight cone showing direction of travel
        ctx.save();
        ctx.translate(sx, sy);
        if (s.dir < 0) ctx.rotate(Math.PI);
        const coneGrad = ctx.createLinearGradient(0, 10, 0, 44);
        coneGrad.addColorStop(0, 'rgba(255, 224, 140, 0.38)');
        coneGrad.addColorStop(1, 'rgba(255, 224, 140, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(-7, 10);
        ctx.lineTo(7, 10);
        ctx.lineTo(17, 44);
        ctx.lineTo(-17, 44);
        ctx.closePath();
        ctx.fill();

        // Sweeper body
        ctx.fillStyle = '#e58e3c';
        ctx.beginPath();
        ctx.roundRect(-10, -12, 20, 24, 5);
        ctx.fill();
        ctx.strokeStyle = '#ffd59e';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Front brush bar
        ctx.fillStyle = '#57c4d4';
        ctx.fillRect(-11, 10, 22, 4);

        // Amber beacon roof dot
        ctx.fillStyle = Math.floor(t * 6) % 2 === 0 ? '#fff3b0' : '#f06e6e';
        ctx.beginPath();
        ctx.arc(0, -2, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Courier player character
      {
        const p = raw.player;
        const px = p.x * TILE_SIZE;
        const py = p.y * TILE_SIZE;
        const isInvulnBlink = p.invulnTimer > 0 && Math.floor(t * 14) % 2 === 0;

        ctx.save();
        ctx.translate(px, py);

        // Headlamp beam in facing direction
        let angle = 0;
        if (p.facing === 'right') angle = 0;
        else if (p.facing === 'down') angle = Math.PI / 2;
        else if (p.facing === 'left') angle = Math.PI;
        else if (p.facing === 'up') angle = -Math.PI / 2;

        ctx.save();
        ctx.rotate(angle);
        const beam = ctx.createLinearGradient(4, 0, 38, 0);
        beam.addColorStop(0, 'rgba(255, 234, 170, 0.32)');
        beam.addColorStop(1, 'rgba(255, 234, 170, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(4, -5);
        ctx.lineTo(38, -15);
        ctx.lineTo(38, 15);
        ctx.lineTo(4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Stumble warning ring
        if (p.stumbleTimer > 0) {
          ctx.strokeStyle = '#f06e6e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.stroke();
        }

        const bob = Math.sin(p.stride) * 1.4;
        ctx.globalAlpha = isInvulnBlink ? 0.55 : 1;

        // Courier body / cloak
        ctx.fillStyle = '#38a7c7';
        ctx.beginPath();
        ctx.arc(0, bob, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e7f8ff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Parcel satchel indicator
        ctx.fillStyle = '#f6c453';
        ctx.fillRect(-5, -3 + bob, 10, 6);

        ctx.restore();
      }

      // 9. Transient sparks & floating callouts
      for (let i = 0; i < raw.effects.length; i++) {
        const e = raw.effects[i];
        const alpha = Math.max(0, 1 - e.age / e.ttl);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (e.kind === 'spark') {
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(e.x * TILE_SIZE, e.y * TILE_SIZE, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.kind === 'callout') {
          ctx.font = '700 12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090f1d';
          ctx.fillText(e.text, e.x * TILE_SIZE + 1, e.y * TILE_SIZE + 1);
          ctx.fillStyle = e.color;
          ctx.fillText(e.text, e.x * TILE_SIZE, e.y * TILE_SIZE);
        }
        ctx.restore();
      }
    }

    // Expose deterministic read-only API for automated testing
    window.__NIGHT_COURIER__ = Object.freeze({
      getState: () => engine.getState(),
      reset: (seed) => {
        restartRound(seed !== undefined ? seed : 1);
        return engine.getState();
      },
      step: (dt, inputOverride) => {
        const st = engine.step(dt, inputOverride);
        updateHud();
        render();
        return st;
      },
      setInput: (partial) => engine.setInput(partial),
      getMapMeta: () => engine.getMapMeta(),
    });

    let lastTime = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      engine.step(dt);
      updateHud();
      render();
      requestAnimationFrame(loop);
    }

    updateHud();
    render();
    requestAnimationFrame(loop);
  }

  // Export engine factory for headless Node testing
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createEngine };
  } else {
    root.__NIGHT_COURIER_ENGINE__ = { createEngine };
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initBrowserApp);
      } else {
        initBrowserApp();
      }
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
