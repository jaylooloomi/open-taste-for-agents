import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const { createGameEngine, MAP_CONFIG } = require('./game.js');

const STEP_DT = 1 / 60;

/**
 * Helper to walk the courier sequentially through an ordered list of grid waypoints.
 */
function followWaypoints(engine, waypoints, maxSeconds = 85) {
  let simTime = 0;
  for (const [tx, ty] of waypoints) {
    while (simTime < maxSeconds) {
      const snap = engine.getReadOnlyState();
      if (snap.phase !== 'playing') return snap;

      const dx = tx - snap.player.x;
      const dy = ty - snap.player.y;
      if (Math.hypot(dx, dy) < 0.08) {
        break;
      }

      let dir;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dir = dx > 0 ? 'right' : 'left';
      } else {
        dir = dy > 0 ? 'down' : 'up';
      }

      engine.step(STEP_DT, [dir]);
      simTime += STEP_DT;
    }
  }
  return engine.getReadOnlyState();
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('Read-only state snapshot and deterministic reset(seed)', () => {
  const engine = createGameEngine(101);
  const readyState = engine.getReadOnlyState();
  assert.equal(readyState.phase, 'ready');
  assert.equal(readyState.timeRemaining, 90);
  assert.equal(readyState.parcelsDelivered, 0);
  assert.equal(readyState.carryingParcel, 1);
  assert.equal(Object.isFrozen(readyState), true);
  assert.equal(Object.isFrozen(readyState.player), true);
  assert.equal(Object.isFrozen(readyState.obstacles), true);
  assert.throws(() => {
    readyState.parcelsDelivered = 3;
  }, TypeError);

  const a1 = engine.reset(4242);
  const a2 = engine.reset(4242);
  assert.equal(a1.phase, 'playing');
  assert.deepEqual(a1.obstacles, a2.obstacles, 'Same seed must produce identical obstacle phases');

  const b1 = engine.reset(987654);
  const diffPhases = a1.obstacles.some(
    (o, idx) => Math.abs(o.timeToNext - b1.obstacles[idx].timeToNext) > 0.01 || o.phase !== b1.obstacles[idx].phase
  );
  assert.equal(diffPhases, true, 'Different seeds should shift obstacle timings');
});

test('Obstacles cycle through clear, warning, and active states over time', () => {
  const engine = createGameEngine(777);
  engine.reset(777);

  const seenPhases = new Map();
  for (const o of engine.getReadOnlyState().obstacles) {
    seenPhases.set(o.id, new Set([o.phase]));
  }
  const seenAlleySignals = { west: new Set(), east: new Set() };

  for (let i = 0; i < 650; i++) {
    engine.step(0.05, []);
    const snap = engine.getReadOnlyState();
    for (const o of snap.obstacles) {
      seenPhases.get(o.id).add(o.phase);
    }
    seenAlleySignals.west.add(snap.alleySignals.west);
    seenAlleySignals.east.add(snap.alleySignals.east);
  }

  for (const [id, phases] of seenPhases.entries()) {
    assert.equal(phases.has('clear'), true, `Obstacle ${id} must enter clear phase`);
    assert.equal(phases.has('warning'), true, `Obstacle ${id} must enter warning phase`);
    assert.equal(phases.has('active'), true, `Obstacle ${id} must enter active phase`);
  }
  assert.equal(seenAlleySignals.west.has('active'), true, 'West alley signal reflects active obstacles');
  assert.equal(seenAlleySignals.east.has('active'), true, 'East alley signal reflects active obstacles');
});

test('Both routes work: safe street is longer & hazard-free, shortcut is shorter', () => {
  // Route A: Safe Boulevard (West North Loop -> Bridge -> East North Loop -> Bakery)
  const safeEngine = createGameEngine(2026);
  safeEngine.reset(2026);
  const safeWaypoints = [
    [2, 7],
    [2, 2],
    [10, 2],
    [10, 7],
    [12, 7],
    [12, 2],
    [20, 2],
    [20, 5],
    [21, 5],
  ];
  const safeAfter = followWaypoints(safeEngine, safeWaypoints);
  assert.equal(safeAfter.parcelsDelivered, 1, 'Safe street delivers Parcel 1');
  assert.equal(safeAfter.obstacleHits, 0, 'Safe street has zero obstacle hits');
  assert.equal(safeAfter.shortcutTilesTraversed, 0, 'Safe street avoids shortcut tiles');
  assert.ok(safeAfter.safeTilesTraversed >= 30, 'Safe street traverses longer outer route');

  // Route B: Shortcut Alley (West Shortcut -> Bridge -> East Shortcut -> Bakery)
  const shortEngine = createGameEngine(2026);
  shortEngine.reset(2026);
  const shortWaypoints = [
    [2, 7],
    [10, 7],
    [12, 7],
    [20, 7],
    [20, 5],
    [21, 5],
  ];
  const shortAfter = followWaypoints(shortEngine, shortWaypoints);
  assert.equal(shortAfter.parcelsDelivered, 1, 'Shortcut delivers Parcel 1');
  assert.ok(shortAfter.shortcutTilesTraversed >= 12, 'Shortcut traverses shortcut alley tiles');
  assert.ok(
    shortAfter.safeTilesTraversed + shortAfter.shortcutTilesTraversed <
      safeAfter.safeTilesTraversed + safeAfter.shortcutTilesTraversed,
    'Shortcut traverses fewer total tiles than Safe Boulevard'
  );
  assert.ok(
    shortAfter.elapsedTime < safeAfter.elapsedTime,
    `Shortcut (${shortAfter.elapsedTime.toFixed(2)}s) should beat Safe Blvd (${safeAfter.elapsedTime.toFixed(2)}s)`
  );
});

test('Active obstacle triggers slowdown delay without dead-locking player', () => {
  const engine = createGameEngine(55);
  engine.reset(55);

  // Move to decision point (2, 7) first
  followWaypoints(engine, [[2, 7]]);

  // Advance until first obstacle (obs-w1 at 4,7) enters active phase
  let waited = 0;
  while (waited < 15) {
    const o1 = engine.getReadOnlyState().obstacles.find((o) => o.id === 'obs-w1');
    if (o1.phase === 'active' && o1.timeToNext > 1.2) break;
    engine.step(0.05, []);
    waited += 0.05;
  }

  // Ride straight through obs-w1 at (4, 7)
  let sawDelay = false;
  let positionAtHit = null;
  for (let i = 0; i < 200; i++) {
    engine.step(STEP_DT, ['right']);
    const snap = engine.getReadOnlyState();
    if (snap.player.delayed && !sawDelay) {
      sawDelay = true;
      positionAtHit = snap.player.x;
      assert.ok(snap.player.speedRatio < 0.5, 'Speed drops during obstacle delay');
      assert.equal(snap.obstacleHits, 1, 'Obstacle hit counter increments');
    }
    if (sawDelay && snap.player.x > positionAtHit + 0.8) {
      break;
    }
  }

  assert.equal(sawDelay, true, 'Colliding with active obstacle must trigger delay');
  const afterPush = engine.getReadOnlyState();
  assert.ok(
    afterPush.player.x > positionAtHit + 0.5,
    'Courier keeps moving through active obstacle rather than dead-locking'
  );

  // Step through remaining delay duration to verify clean recovery
  for (let i = 0; i < 160; i++) {
    engine.step(STEP_DT, []);
  }
  const recovered = engine.getReadOnlyState();
  assert.equal(recovered.player.delayed, false, 'Delay clears after recovery period');
  assert.equal(recovered.player.speedRatio, 1, 'Speed recovers to full 1.0x');
});

test('Full 3-parcel delivery cycle wins via Safe Street within 90 seconds', () => {
  const engine = createGameEngine(12345);
  engine.reset(12345);

  // Leg 1: Depot -> Lantern Bakery (21,5) via North Safe Blvd
  let s = followWaypoints(engine, [
    [2, 7], [2, 2], [10, 2], [10, 7], [12, 7], [12, 2], [20, 2], [20, 5], [21, 5],
  ]);
  assert.equal(s.parcelsDelivered, 1);
  assert.equal(s.carryingParcel, null);
  assert.equal(s.activeTargetId, 'depot');

  // Leg 2: Bakery -> Post Depot (1,7) via North Safe Blvd (pickup Parcel 2)
  s = followWaypoints(engine, [
    [20, 5], [20, 2], [12, 2], [12, 7], [10, 7], [10, 2], [2, 2], [2, 7], [1, 7],
  ]);
  assert.equal(s.carryingParcel, 2, 'Returning to depot loads Parcel 2');
  assert.equal(s.activeTargetId, 'clocktower');

  // Leg 3: Depot -> Clocktower Inn (21,9) via South Safe Blvd
  s = followWaypoints(engine, [
    [2, 7], [2, 12], [10, 12], [10, 7], [12, 7], [12, 12], [20, 12], [20, 9], [21, 9],
  ]);
  assert.equal(s.parcelsDelivered, 2);
  assert.equal(s.activeTargetId, 'depot');

  // Leg 4: Clocktower -> Post Depot (1,7) via South Safe Blvd (pickup Parcel 3)
  s = followWaypoints(engine, [
    [20, 9], [20, 12], [12, 12], [12, 7], [10, 7], [10, 12], [2, 12], [2, 7], [1, 7],
  ]);
  assert.equal(s.carryingParcel, 3, 'Returning to depot loads Parcel 3');
  assert.equal(s.activeTargetId, 'harbor');

  // Leg 5: Depot -> Harbor Books (21,7) via North Safe Blvd
  s = followWaypoints(engine, [
    [2, 7], [2, 2], [10, 2], [10, 7], [12, 7], [12, 2], [20, 2], [20, 7], [21, 7],
  ]);
  assert.equal(s.parcelsDelivered, 3);
  assert.equal(s.phase, 'won', 'Delivering 3rd parcel wins the round');
  assert.ok(s.timeRemaining > 10, `Safe street full run should finish cleanly with margin (left: ${s.timeRemaining.toFixed(1)}s)`);
  assert.equal(s.obstacleHits, 0);
});

test('Full 3-parcel delivery cycle wins faster via Shortcut route', () => {
  const engine = createGameEngine(20261225);
  engine.reset(20261225);

  // Leg 1 -> Bakery
  followWaypoints(engine, [[20, 7], [20, 5], [21, 5]]);
  // Leg 2 -> Depot
  followWaypoints(engine, [[20, 5], [20, 7], [1, 7]]);
  // Leg 3 -> Clocktower
  followWaypoints(engine, [[20, 7], [20, 9], [21, 9]]);
  // Leg 4 -> Depot
  followWaypoints(engine, [[20, 9], [20, 7], [1, 7]]);
  // Leg 5 -> Harbor Books
  const s = followWaypoints(engine, [[21, 7]]);

  assert.equal(s.parcelsDelivered, 3);
  assert.equal(s.phase, 'won');
  assert.ok(s.shortcutSharePercent >= 50, 'Shortcut route records majority shortcut tiles');
  assert.ok(s.timeRemaining > 35, `Shortcut run should finish much faster (left: ${s.timeRemaining.toFixed(1)}s)`);
});

test('Timer expiration at 90s triggers loss state and halts gameplay', () => {
  const engine = createGameEngine(99);
  engine.reset(99);

  // Advance 90.5 seconds without delivering all 3 parcels
  for (let i = 0; i < 1810; i++) {
    engine.step(0.05, []);
  }

  const lost = engine.getReadOnlyState();
  assert.equal(lost.phase, 'lost');
  assert.equal(lost.timeRemaining, 0);
  assert.equal(lost.parcelsDelivered, 0);

  // Further movement input after loss should not move player
  const posX = lost.player.x;
  engine.step(0.5, ['right']);
  assert.equal(engine.getReadOnlyState().player.x, posX);
});

test('Restart reset cleanly restores timer, parcels, position, and counters', () => {
  const engine = createGameEngine(314);
  engine.reset(314);

  // Deliver Parcel 1 and run down clock
  followWaypoints(engine, [[20, 7], [20, 5], [21, 5]]);
  assert.equal(engine.getReadOnlyState().parcelsDelivered, 1);
  assert.ok(engine.getReadOnlyState().elapsedTime > 5);

  const afterReset = engine.reset(314);
  assert.equal(afterReset.phase, 'playing');
  assert.equal(afterReset.timeRemaining, 90);
  assert.equal(afterReset.elapsedTime, 0);
  assert.equal(afterReset.parcelsDelivered, 0);
  assert.equal(afterReset.carryingParcel, 1);
  assert.equal(afterReset.activeTargetId, 'bakery');
  assert.equal(afterReset.obstacleHits, 0);
  assert.equal(afterReset.safeTilesTraversed, 0);
  assert.equal(afterReset.shortcutTilesTraversed, 0);
  assert.equal(afterReset.player.x, MAP_CONFIG.depot.x);
  assert.equal(afterReset.player.y, MAP_CONFIG.depot.y);
  assert.equal(afterReset.deliveries.every((d) => !d.delivered), true);
});

test('Browser bootstrap exposes read-only window.__NIGHT_COURIER__ and renders cleanly', async () => {
  const vm = await import('node:vm');
  const code = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');

  const noop = () => {};
  const mockCtx = {
    setTransform: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    arcTo: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    fillText: noop,
    strokeText: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };

  function makeEl(id, extra = {}) {
    const classes = new Set();
    return {
      id,
      hidden: false,
      textContent: '',
      dataset: extra.dataset || {},
      style: {},
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : force ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c),
      },
      attributes: {},
      setAttribute(k, v) {
        this.attributes[k] = v;
      },
      addEventListener: noop,
      focus: noop,
      getContext: () => mockCtx,
      width: 805,
      height: 525,
      ...extra,
    };
  }

  const elements = new Map([
    ['game-canvas', makeEl('game-canvas')],
    ['parcel-count', makeEl('parcel-count')],
    ['objective-pill', makeEl('objective-pill')],
    ['objective-dot', makeEl('objective-dot')],
    ['objective-text', makeEl('objective-text')],
    ['delay-badge', makeEl('delay-badge')],
    ['timer-display', makeEl('timer-display')],
    ['hud-restart-btn', makeEl('hud-restart-btn')],
    ['start-overlay', makeEl('start-overlay')],
    ['start-btn', makeEl('start-btn')],
    ['result-overlay', makeEl('result-overlay')],
    ['result-kicker', makeEl('result-kicker')],
    ['result-title', makeEl('result-title')],
    ['result-summary', makeEl('result-summary')],
    ['stat-parcels', makeEl('stat-parcels')],
    ['stat-time', makeEl('stat-time')],
    ['stat-delays', makeEl('stat-delays')],
    ['stat-route', makeEl('stat-route')],
    ['result-restart-btn', makeEl('result-restart-btn')],
    ['live-announcer', makeEl('live-announcer')],
  ]);

  const pips = [1, 2, 3].map((n) => makeEl(`pip-${n}`, { dataset: { parcel: String(n) } }));
  const dpads = ['up', 'down', 'left', 'right'].map((d) => makeEl(`dpad-${d}`, { dataset: { dir: d } }));

  const mockWindow = {
    devicePixelRatio: 1,
    addEventListener: noop,
    matchMedia: () => ({ matches: false }),
  };

  const sandbox = {
    window: mockWindow,
    document: {
      readyState: 'complete',
      activeElement: null,
      getElementById: (id) => elements.get(id) || null,
      querySelectorAll: (sel) => (sel === '.parcel-pip' ? pips : sel === '.dpad-btn' ? dpads : []),
      addEventListener: noop,
    },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
    setTimeout: noop,
    console,
    Math,
    Number,
    Object,
    Array,
    Set,
    Map,
    Boolean,
    String,
  };
  sandbox.globalThis = sandbox;

  vm.runInNewContext(code, sandbox);

  const api = mockWindow.__NIGHT_COURIER__;
  assert.ok(api, 'window.__NIGHT_COURIER__ must be exposed');
  assert.equal(Object.isFrozen(api), true, 'API object must be frozen');
  assert.equal(api.state.phase, 'ready');
  assert.equal(Object.isFrozen(api.state), true, 'state getter must return frozen snapshot');

  const s1 = api.reset(2026);
  assert.equal(s1.phase, 'playing');
  assert.equal(s1.seed, 2026);
  assert.equal(s1.timeRemaining, 90);

  const s2 = api.step(0.5, ['right']);
  assert.ok(s2.player.x > 1.5, 'step() advances courier and renders without errors');
  assert.equal(elements.get('timer-display').textContent, '01:29.5');
});

test('Self-contained asset check: no external URLs, fonts, or audio tags', () => {
  const files = ['index.html', 'style.css', 'game.js'];
  for (const file of files) {
    const content = fs.readFileSync(path.join(__dirname, file), 'utf8');
    assert.equal(/https?:\/\//i.test(content), false, `${file} must not reference external URLs`);
    assert.equal(/<audio|AudioContext|new Audio/i.test(content), false, `${file} must not include sound/audio`);
  }
});

let passed = 0;
let failed = 0;

for (const t of tests) {
  try {
    await t.fn();
    console.log(`PASS: ${t.name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${t.name}`);
    console.error(err);
    failed += 1;
  }
}

console.log(`\nSummary: ${passed}/${tests.length} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
